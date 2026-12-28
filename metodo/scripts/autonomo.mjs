#!/usr/bin/env node
// Modo autônomo dos agentes (PM, Arquiteto, Dev, Revisor). Desligado é o padrão.
//
//   node metodo/scripts/autonomo.mjs liga               começa a trabalhar sozinho, a partir da próxima feature do roadmap
//   node metodo/scripts/autonomo.mjs desliga            para depois do passo atual e gera o relatório
//   node metodo/scripts/autonomo.mjs desliga --agora    interrompe na hora e gera o relatório
//   node metodo/scripts/autonomo.mjs status             mostra se está ligado e em qual feature
//   node metodo/scripts/autonomo.mjs retomar 022        faz o próximo liga retomar a 022 da branch que ela deixou no GitHub
//
// No Claude Code, os comandos /autonomo-liga e /autonomo-desliga (ou "liga/desliga o modo autônomo") rodam este script.
// Os agentes trabalham num worktree separado (../<pasta>-autonomo), nunca na sua cópia do repo.
// Antes de cada feature nova, o modo tenta deixar mergeável um PR aberto dele que esteja em conflito ou com CI vermelho
// (label "pausado" no GitHub faz o PR ser ignorado). Com "merge_na_integracao": "sim", o script faz o merge do PR pronto
// na branch de integração e a fila segue para as features que dependem dele. Com "features_em_paralelo" maior que 1, cada
// feature simultânea tem uma vaga: worktree, .agents, portas e projeto do Docker próprios. Regras do modo: metodo/modo-autonomo.md.
import { spawn, spawnSync } from 'node:child_process'
import { existsSync, mkdirSync, readFileSync, realpathSync, readdirSync, rmSync, writeFileSync, appendFileSync, openSync } from 'node:fs'
import { basename, dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { lerConfig, ligado } from './comum.mjs'

const here = dirname(fileURLToPath(import.meta.url))
const metodo = resolve(here, '..')
const root = resolve(metodo, '..')
const windows = process.platform === 'win32'
const stateDir = join(root, '.agents')
const stateFile = join(stateDir, 'modo.json')
const resumeFile = join(stateDir, 'retomar.json')
const visao = 'docs/visao-do-produto.md'
const concluidas = 'docs/visao-concluidas.md'
// Preenchidos por carregarConfig() antes de qualquer comando.
let config = {}
let integracao = 'main'
const featureTimeoutMs = 12 * 60 * 60 * 1000
const maxSlots = 4

/** Lugar de trabalho de uma feature. A primeira vaga usa os nomes de sempre; as outras levam o número. */
function slotAt(n) {
  const suffix = n === 1 ? '' : `-${n}`
  const worktree = resolve(root, '..', `${basename(root)}-autonomo${suffix}`)
  return { n, worktree, work: join(worktree, '.agents'), docker: `autonomo-teste${suffix}` }
}
const slotsUpTo = (count) => Array.from({ length: count }, (_, i) => slotAt(i + 1))

/** Quantas features o modo faz ao mesmo tempo. */
export function parallelFeatures(cfg) {
  const count = Number(cfg.features_em_paralelo ?? 1)
  if (!Number.isInteger(count) || count < 1 || count > maxSlots) {
    throw new Error(`metodo.config.json: "features_em_paralelo" deve ser um número de 1 a ${maxSlots} (está "${cfg.features_em_paralelo}").`)
  }
  return count
}

/** Variáveis de porta da vaga: a porta normal do projeto + 100 por vaga. A do dono (sem soma) fica livre para ele. */
export function slotPorts(cfg, n) {
  return Object.fromEntries(Object.entries(cfg.portas ?? {}).map(([name, port]) => {
    if (!Number.isInteger(port) || port < 1 || port + 100 * maxSlots > 65535) throw new Error(`metodo.config.json: porta inválida em "portas": ${name}.`)
    return [name, String(port + 100 * n)]
  }))
}

const readJson = (file, fallback) => (existsSync(file) ? JSON.parse(readFileSync(file, 'utf8')) : fallback)
const writeJson = (file, value) => writeFileSync(file, JSON.stringify(value, null, 2))
const now = () => new Date().toISOString()
const localTime = (iso) => (iso ? new Date(iso).toLocaleString('pt-BR') : '-')
// Hora local do PC, para o modo.log e o nome do relatório baterem com o corpo do relatório: "2026-12-13 08:10:05".
const localStamp = (date = new Date()) => {
  const pad = (n) => String(n).padStart(2, '0')
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())} ${pad(date.getHours())}:${pad(date.getMinutes())}:${pad(date.getSeconds())}`
}

// O fetch às vezes falha sem mensagem logo depois de outro fetch (rede ou trava passageira do repositório):
// tenta de novo até 3 vezes, com 5 s e 15 s de espera. O erro final traz código de saída, sinal e erro do spawn.
function git(args, cwd = root) {
  const attempts = args[0] === 'fetch' ? 3 : 1
  for (let attempt = 1; ; attempt += 1) {
    const result = spawnSync('git', args, { cwd, encoding: 'utf8' })
    if (result.status === 0) return result.stdout.trim()
    if (attempt < attempts) {
      Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, attempt === 1 ? 5000 : 15000)
      continue
    }
    const detail = [
      `código ${result.status ?? '-'}`,
      result.signal ? `sinal ${result.signal}` : '',
      result.error ? `erro ${result.error.message}` : '',
      attempts > 1 ? `${attempts} tentativas` : '',
    ].filter(Boolean).join(', ')
    throw new Error(`git ${args.join(' ')}: ${(result.stderr ?? '').trim() || 'sem mensagem'} (${detail})`)
  }
}

// No Windows o "claude" pode ser um .cmd (instalação via npm), que só roda pelo shell. Com shell, o Node quer a linha
// inteira numa string (DEP0190); os argumentos daqui não têm espaço nem aspas, então juntar com espaço basta.
function claude(args, options, run = spawn) {
  return windows ? run(['claude', ...args].join(' '), { ...options, shell: true }) : run('claude', args, options)
}

function alive(pid) {
  if (!pid) return false
  try {
    process.kill(pid, 0)
    return true
  } catch {
    return false
  }
}

function log(message) {
  mkdirSync(stateDir, { recursive: true })
  appendFileSync(join(stateDir, 'modo.log'), `${localStamp()} ${message}\n`)
}

// ---------- escolha da próxima feature ----------

// Lê a ordem do roadmap (cabeçalhos "### Feature NNN - Nome"), o status da tabela e o "Depende de" de cada uma.
export function roadmap(text) {
  const status = new Map()
  for (const match of text.matchAll(/^\|\s*(\d{3})\s*\|[^|]*\|\s*([^|]*?)\s*\|/gm)) status.set(match[1], match[2])
  const features = []
  const blocks = text.split(/^### Feature /m).slice(1)
  for (const block of blocks) {
    const head = block.match(/^(\d{3}) - (.+)$/m)
    if (!head) continue
    const dependsLine = block.match(/\*\*Depende de:\*\*(.*)/)
    const depends = dependsLine ? [...dependsLine[1].matchAll(/\b(\d{3})\b/g)].map((m) => m[1]) : []
    const name = head[2].trim()
    const slug = `${head[1]}-${name.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')}`
    features.push({ id: head[1], name, slug, status: status.get(head[1]) ?? '⬜ Planejada', depends })
  }
  features.done = new Set([...status].filter(([, value]) => value.startsWith('✅')).map(([id]) => id))
  return features
}

// Branches com PR aberto no GitHub, pelo gh. null se o gh não estiver disponível ou falhar.
function openPrBranches({ worktree }) {
  const result = spawnSync('gh', ['pr', 'list', '--state', 'open', '--limit', '500', '--json', 'headRefName', '--jq', '.[].headRefName'], { cwd: worktree, encoding: 'utf8' })
  if (result.error || result.status !== 0) return null
  return new Set(result.stdout.split('\n').map((line) => line.trim()).filter(Boolean))
}

// ---------- manutenção dos PRs abertos do modo ----------

const pauseLabel = 'pausado'
// Commit mais novo que isto na branch: alguém (o dono ou o dev dele) pode estar trabalhando nela agora.
const busyMs = 2 * 60 * 60 * 1000
const failed = new Set(['FAILURE', 'ERROR', 'TIMED_OUT', 'CANCELLED', 'ACTION_REQUIRED', 'STARTUP_FAILURE'])

/**
 * PRs abertos pelo modo autônomo (corpo com "## Modo autônomo", branch feat/* ou spec/*) que precisam de manutenção:
 * conflito com a integração ou CI vermelho. Ignora o label "pausado", os já tentados neste liga e branch com commit recente.
 * prs: saída de `gh pr list --json number,headRefName,labels,mergeable,body,statusCheckRollup`.
 */
export function maintenanceTargets(prs, { tried = [], lastCommitMs = () => 0, nowMs = Date.now() } = {}) {
  const targets = []
  for (const pr of prs) {
    if (!/^(feat|spec)\//.test(pr.headRefName ?? '') || !(pr.body ?? '').includes('## Modo autônomo')) continue
    if ((pr.labels ?? []).some((label) => label.name === pauseLabel) || tried.includes(pr.number)) continue
    const conflict = pr.mergeable === 'CONFLICTING'
    const red = (pr.statusCheckRollup ?? []).some((check) => failed.has(check.conclusion) || failed.has(check.state))
    if (!conflict && !red) continue
    if (nowMs - lastCommitMs(pr.headRefName) < busyMs) continue
    targets.push({ number: pr.number, branch: pr.headRefName, motivo: [conflict && 'conflito com a branch de integração', red && 'CI vermelho'].filter(Boolean).join(' e ') })
  }
  return targets
}

function nextMaintenance({ worktree }, tried, busyBranches) {
  const result = spawnSync('gh', ['pr', 'list', '--state', 'open', '--limit', '200', '--json', 'number,headRefName,labels,mergeable,body,statusCheckRollup'], { cwd: worktree, encoding: 'utf8' })
  if (result.error || result.status !== 0) return null
  const lastCommitMs = (branch) => {
    const out = spawnSync('git', ['log', '-1', '--format=%ct', `origin/${branch}`], { cwd: worktree, encoding: 'utf8' })
    return out.status === 0 ? Number(out.stdout.trim()) * 1000 : Date.now()
  }
  const prs = JSON.parse(result.stdout || '[]').filter((pr) => !busyBranches.includes(pr.headRefName))
  return maintenanceTargets(prs, { tried, lastCommitMs })[0] ?? null
}

function nextFeature(slot, attempted) {
  const { worktree } = slot
  const features = roadmap(readFileSync(join(worktree, visao), 'utf8'))
  const { done } = features
  // "<sha>\trefs/heads/<branch>" e "<sha>\trefs/pull/<n>/head", de uma vez só.
  const remote = new Map(git(['ls-remote', 'origin', 'refs/heads/*', 'refs/pull/*/head'], worktree).split('\n').filter(Boolean).map((line) => line.split('\t').reverse()))
  const prHeads = new Set([...remote].filter(([ref]) => ref.startsWith('refs/pull/')).map(([, sha]) => sha))
  const openPrs = openPrBranches(slot)
  // Só PR aberto conta: um PR fechado pelo dono para retomar a feature não trava a branch. Sem o gh, compara pelo commit.
  const hasPr = (branch) => (openPrs ? openPrs.has(branch) : prHeads.has(remote.get(`refs/heads/${branch}`)))
  const toResume = readJson(resumeFile, {})
  deleteMergedSpecBranches(slot, done, remote, openPrs)
  deleteMergedBranches(slot, remote, openPrs)
  const skipped = []
  for (const feature of features) {
    if (!feature.status.startsWith('⬜') || attempted.includes(feature.id)) continue
    const missing = feature.depends.filter((id) => !done.has(id))
    if (missing.length > 0) {
      skipped.push({ id: feature.id, motivo: `aguarda merge de ${missing.join(', ')}` })
      continue
    }
    // Branch no GitHub: ou é de uma execução que caiu ou foi interrompida (retoma), ou já tem PR/está com o dono (pula).
    const branches = ['feat', 'spec'].map((kind) => `${kind}/${feature.slug}`).filter((b) => remote.has(`refs/heads/${b}`))
    if (branches.length > 0) {
      const withPr = branches.find(hasPr)
      if (toResume[feature.id] && !withPr) return { feature: { ...feature, resume: branches[0] }, skipped }
      if (withPr) markResume(feature.id, false)
      skipped.push({ id: feature.id, motivo: withPr ? `a ${withPr} já tem PR` : `já existe a branch ${branches[0]} no GitHub, sem marca de retomada` })
      continue
    }
    return { feature, skipped }
  }
  return { feature: null, skipped }
}

// No modo autônomo a spec/* nunca tem PR própria: ela entra na integração pelo PR único da feat/*. Depois que a feature
// chega a ✅ na integração (merge do dono), a spec/* que sobrou no GitHub é apagada.
function deleteMergedSpecBranches({ worktree }, done, remote, openPrs) {
  const file = join(worktree, concluidas)
  const delivered = existsSync(file) ? roadmap(readFileSync(file, 'utf8')) : []
  for (const feature of delivered) {
    const branch = `spec/${feature.slug}`
    if (!done.has(feature.id) || !remote.has(`refs/heads/${branch}`) || openPrs?.has(branch)) continue
    const result = spawnSync('git', ['push', '--quiet', 'origin', '--delete', branch], { cwd: worktree, encoding: 'utf8' })
    log(result.status === 0 ? `apaguei a ${branch}, já entregue na ${integracao}` : `não consegui apagar a ${branch}: ${result.stderr.trim()}`)
  }
}

/**
 * Branches do modo (feat/*, spec/*) que já entraram na integração e podem ser apagadas: [{ branch, sha }].
 * Branch com PR aberto ou com commit depois do PR mergeado foi reaproveitada, e fica. Sem o gh (openPrs null), nada é apagado.
 * merged: saída de `gh pr list --state merged --json headRefName,headRefOid`. remote: ref -> commit no GitHub.
 */
export function branchesToDelete(merged, remote, openPrs) {
  if (!openPrs) return []
  const found = new Map()
  for (const { headRefName: branch, headRefOid: sha } of merged) {
    if (/^(feat|spec)\//.test(branch) && !openPrs.has(branch) && remote.get(`refs/heads/${branch}`) === sha) found.set(branch, sha)
  }
  return [...found].map(([branch, sha]) => ({ branch, sha }))
}

function deleteMergedBranches({ worktree }, remote, openPrs) {
  const list = spawnSync('gh', ['pr', 'list', '--state', 'merged', '--base', integracao, '--limit', '50', '--json', 'headRefName,headRefOid'], { cwd: worktree, encoding: 'utf8' })
  if (list.error || list.status !== 0) return
  for (const { branch, sha } of branchesToDelete(JSON.parse(list.stdout || '[]'), remote, openPrs)) {
    // --force-with-lease: se alguém enviou um commit depois da leitura, o GitHub recusa e a branch fica.
    const result = spawnSync('git', ['push', '--quiet', `--force-with-lease=refs/heads/${branch}:${sha}`, 'origin', `:refs/heads/${branch}`], { cwd: worktree, encoding: 'utf8' })
    log(result.status === 0 ? `apaguei a ${branch}, já mergeada na ${integracao}` : `não consegui apagar a ${branch}: ${result.stderr.trim()}`)
  }
}

// Features que pararam no meio (PARAR, desliga --agora, queda sem resultado) e devem ser retomadas da branch no próximo liga.
function markResume(id, resume) {
  mkdirSync(stateDir, { recursive: true })
  const list = readJson(resumeFile, {})
  if (resume) list[id] = localStamp()
  else delete list[id]
  writeJson(resumeFile, list)
}

// ---------- status na visão do produto ----------

// Grava a feature como "✅ Concluída" na tabela de status, na ordem do número. A linha vai no PR da feature, então só
// chega à integração com o merge do PR; sem ela, a feature voltaria à fila quando a branch fosse apagada.
export function markDone(text, id, name, note) {
  const eol = text.includes('\r\n') ? '\r\n' : '\n'
  const row = `| ${id} | ${name} | ✅ Concluída | ${note} |`
  const lines = text.split(/\r?\n/)
  const existing = lines.findIndex((line) => new RegExp(`^\\|\\s*${id}\\s*\\|`).test(line))
  if (existing >= 0) lines[existing] = row
  else {
    const header = lines.findIndex((line) => /^\|\s*Feature\s*\|/.test(line))
    if (header < 0) throw new Error('tabela de status não encontrada na visão do produto')
    let at = header + 2
    while (at < lines.length && (lines[at].match(/^\|\s*(\d{3})\s*\|/)?.[1] ?? '999') < id) at++
    lines.splice(at, 0, row)
  }
  return lines.join(eol)
}

/** Tira o bloco "### Feature NNN" da visão do produto e o põe no fim do arquivo de concluídas. */
export function moveDelivered(text, doneText, id) {
  const block = text.match(new RegExp(`^### Feature ${id} - [\\s\\S]*?(?=^#{1,3} |^---\\r?$|(?![\\s\\S]))`, 'm'))?.[0]
  if (!block) return { text, doneText }
  return { text: text.replace(block, () => ''), doneText: `${doneText.trimEnd()}\n\n${block.trim()}\n` }
}

/** Acrescenta um item em "Precisa do dono" no resultado da feature, no lugar do "Nenhuma.". */
export function addOwnerItem(text, item) {
  const title = /^(## Precisa do dono[ \t]*\r?\n)\s*(?:-?[ \t]*nenhuma?\.?[ \t]*(?:\r?\n|$))?/im
  return title.test(text) ? text.replace(title, (_, head) => `${head}\n${item}\n`) : `${text.trimEnd()}\n\n## Precisa do dono\n\n${item}\n`
}

// Feature com código (entregue ou draft): o script, e não os agentes, acrescenta o ✅ na branch do PR. A linha só vale
// com o merge do PR, então marcar também o draft não tem risco. PR só de docs (sem feat/*) fica sem ✅.
// Devolve o commit enviado com o ✅, ou null se não marcou.
// pronta: a branch já está no worktree com a integração trazida pelo script, ainda sem push.
function markDelivered({ worktree, work }, feature, pronta = false) {
  const resultFile = join(work, 'resultados', `${feature.id}.md`)
  const result = sections(readFileSync(resultFile, 'utf8'))
  if (!/^(entregue|draft)/i.test(result.status ?? '')) return null
  const branch = `feat/${feature.slug}`
  if (!git(['ls-remote', '--heads', 'origin', branch], worktree)) return null
  let wrote = false
  let committed = false
  try {
    if (!pronta) {
      git(['fetch', '--quiet', 'origin', branch], worktree)
      git(['checkout', '--quiet', '-B', branch, `origin/${branch}`], worktree)
    }
    const file = join(worktree, visao)
    const doneFile = join(worktree, concluidas)
    const pr = (result.pr ?? '').match(/\/pull\/(\d+)/)
    const marked = markDone(readFileSync(file, 'utf8'), feature.id, feature.name, pr ? `PR #${pr[1]}.` : 'Modo autônomo.')
    const moved = moveDelivered(marked, readFileSync(doneFile, 'utf8'), feature.id)
    wrote = true
    writeFileSync(file, moved.text)
    writeFileSync(doneFile, moved.doneText)
    git(['add', visao, concluidas], worktree)
    // Arquivo de trabalho do modo que um agente tenha posto no git sai do PR e continua no disco.
    git(['rm', '-r', '--cached', '--quiet', '--ignore-unmatch', '.agents'], worktree)
    git(['commit', '--quiet', '-m', `docs: feature ${feature.id} concluída na visão do produto`], worktree)
    committed = true
    git(['push', '--quiet', 'origin', branch], worktree)
    log(`${feature.id} marcada como concluída na visão do produto, na ${branch}`)
    return git(['rev-parse', 'HEAD'], worktree)
  } catch (error) {
    log(`não consegui marcar a ${feature.id} como concluída: ${error.message}`)
    // Desfaz só o que esta função fez (o aviso vai para o resultado), senão a próxima volta pararia por trabalho
    // não enviado. Nada de reset --hard: se a falha foi no fetch ou no checkout, o worktree pode ter trabalho dos agentes.
    const undo = (args) => spawnSync('git', args, { cwd: worktree })
    if (committed) undo(['reset', '--quiet', '--soft', 'HEAD~1'])
    if (wrote) undo(['restore', '--staged', '--worktree', visao, concluidas])
    // O merge da integração feito pelo script, e só ele, também não foi enviado.
    if (pronta) undo(['checkout', '--quiet', '-B', branch, `origin/${branch}`])
    const item = `- Antes do merge, marcar a ${feature.id} como ✅ Concluída na tabela de status da visão do produto (o script não conseguiu: ${error.message}).`
    writeFileSync(resultFile, addOwnerItem(readFileSync(resultFile, 'utf8'), item))
    return null
  }
}

// ---------- merge na branch de integração (opcional) ----------

const passed = new Set(['SUCCESS', 'NEUTRAL', 'SKIPPED'])
const isNone = (text) => /^-?\s*nenhuma?\.?$/i.test((text ?? '').trim())
// Só os testes mudam o intervalo entre as consultas ao GitHub.
const mergePollMs = Number(process.env.METODO_INTERVALO_MERGE_MS ?? 30000)
const shortLimitMs = mergePollMs * 10
const mergeLimitMs = mergePollMs * 120

/** Com a chave ligada, a integração tem de ser separada: o merge na principal é sempre do dono. */
export function mergeEnabled(cfg) {
  if (!ligado(cfg.merge_na_integracao, 'merge_na_integracao')) return false
  if (cfg.branch_integracao === cfg.branch_principal) {
    throw new Error('metodo.config.json: "merge_na_integracao" só pode ser "sim" com uma branch de integração separada da principal.')
  }
  return true
}

/** Por que o resultado da feature não permite o merge sem o dono, ou null se permite. */
export function resultHold(result) {
  if (!/^entregue\b/i.test(result.status ?? '')) return 'a feature não terminou como entregue'
  if (!isNone(result['precisa do dono'])) return 'há algo para você decidir ou conferir antes'
  return null
}

/**
 * O que fazer com o PR agora: { acao: 'mergear' | 'esperar' | 'esperar-pouco' | 'parar', motivo }.
 * pr: saída de `gh pr view --json state,isDraft,baseRefName,headRefOid,labels,mergeable,statusCheckRollup`.
 * sha: o commit que o script enviou. Commit de outra pessoa na branch deixa o merge com o dono.
 * isOlder: diz se um commit é anterior ao enviado. Logo depois do push, o GitHub ainda pode mostrar o commit de antes.
 */
export function mergeStep(pr, { base, sha, isOlder = () => false }) {
  const stop = (motivo) => ({ acao: 'parar', motivo })
  if (pr.state !== 'OPEN') return stop('o PR não está aberto')
  if (pr.isDraft) return stop('o PR é um rascunho')
  if (pr.baseRefName !== base) return stop(`o PR não aponta para a ${base}`)
  if ((pr.labels ?? []).some((label) => label.name === pauseLabel)) return stop(`o PR tem o label ${pauseLabel}`)
  if (pr.headRefOid !== sha && isOlder(pr.headRefOid)) return { acao: 'esperar-pouco', motivo: 'o GitHub ainda não mostra o último commit do modo no PR' }
  if (pr.headRefOid !== sha) return stop('a branch tem um commit que não é o último do modo')
  if (pr.mergeable === 'CONFLICTING') return stop(`conflito com a ${base}`)
  const checks = (pr.statusCheckRollup ?? []).map((check) => {
    if (check.state) return check.state // status de serviço externo
    return check.status === 'COMPLETED' ? check.conclusion : 'PENDING'
  })
  if (checks.some((c) => !passed.has(c) && c !== 'PENDING' && c !== 'EXPECTED')) return stop('CI vermelho')
  if (checks.some((c) => !passed.has(c))) return { acao: 'esperar', motivo: 'o CI não terminou' }
  if (!checks.includes('SUCCESS')) return { acao: 'esperar-pouco', motivo: 'o PR não tem CI' }
  if (pr.mergeable !== 'MERGEABLE') return { acao: 'esperar', motivo: 'o GitHub não disse se o PR pode ser mergeado' }
  return { acao: 'mergear', motivo: '' }
}

function viewPr({ worktree }, branch) {
  const fields = 'number,state,isDraft,baseRefName,headRefOid,labels,mergeable,statusCheckRollup'
  const result = spawnSync('gh', ['pr', 'view', branch, '--json', fields], { cwd: worktree, encoding: 'utf8' })
  if (result.error || result.status !== 0) return { error: (result.stderr || result.error?.message || 'sem mensagem').trim() }
  return JSON.parse(result.stdout)
}

/**
 * Faz o merge do PR da feature na integração quando o CI do último commit fica verde. Quem faz é o script: os agentes
 * continuam com o merge travado. Devolve null se mergeou, ou o motivo de ter deixado para o dono.
 */
async function mergeDelivered(slot, feature, sha) {
  const { worktree, work } = slot
  const hold = resultHold(sections(readFileSync(join(work, 'resultados', `${feature.id}.md`), 'utf8')))
  if (hold) return hold
  if (!sha) return 'o script não conseguiu marcar a feature como concluída'
  const branch = `feat/${feature.slug}`
  // Commit que esta cópia não conhece dá erro no git, e conta como de outra pessoa.
  const isOlder = (commit) => spawnSync('git', ['merge-base', '--is-ancestor', commit, sha], { cwd: worktree }).status === 0
  const start = Date.now()
  let green = 0
  for (;;) {
    if (existsSync(join(work, 'PARAR'))) return 'o modo foi desligado antes do merge'
    const pr = viewPr(slot, branch)
    const step = pr.error ? { acao: 'esperar', motivo: `o gh não leu o PR: ${pr.error}` } : mergeStep(pr, { base: integracao, sha, isOlder })
    if (step.acao === 'parar') return step.motivo
    // Duas leituras verdes seguidas: logo depois do push, parte dos checks ainda pode não ter aparecido.
    green = step.acao === 'mergear' ? green + 1 : 0
    if (green >= 2) return mergePr(slot, pr.number, branch, sha)
    const waited = Date.now() - start
    if (waited > mergeLimitMs || (step.acao === 'esperar-pouco' && waited > shortLimitMs)) return step.motivo
    await new Promise((done) => setTimeout(done, mergePollMs))
  }
}

function mergePr(slot, number, branch, sha) {
  let error = ''
  // Há projeto que só aceita squash. Sem --admin: regra de proteção do GitHub que recusar o merge vale.
  for (const method of ['--merge', '--squash']) {
    const result = spawnSync('gh', ['pr', 'merge', String(number), method, '--match-head-commit', sha], { cwd: slot.worktree, encoding: 'utf8' })
    if (result.status === 0) break
    error ||= (result.stderr || result.error?.message || 'sem mensagem').trim()
  }
  // O estado no GitHub é o que vale: o merge pode ter entrado com erro de rede na resposta, ou só ido para uma fila.
  return viewPr(slot, branch).state === 'MERGED' ? null : `o GitHub não concluiu o merge${error ? `: ${error}` : ''}`
}

/** Fila de um só: cada entrega espera a anterior terminar, para nunca testar um PR contra uma integração que vai mudar. */
export function singleFile() {
  let last = Promise.resolve()
  return (task) => {
    const result = last.then(task)
    last = result.catch(() => {})
    return result
  }
}

/**
 * Entrega de uma feature quando há outras em andamento. A integração pode ter mudado desde a última vez que o agente a
 * trouxe: o script a traz de novo, e o CI roda sobre o resultado. Conflito ou CI vermelho vai para uma sessão de
 * manutenção na mesma vaga, até 2 vezes. Devolve null se mergeou, ou o motivo de ter deixado para o dono.
 */
async function deliverInParallel(slot, feature, state) {
  const { worktree, work } = slot
  const branch = `feat/${feature.slug}`
  const hold = resultHold(sections(readFileSync(join(work, 'resultados', `${feature.id}.md`), 'utf8')))
  if (hold || !git(['ls-remote', '--heads', 'origin', branch], worktree)) return mergeDelivered(slot, feature, markDelivered(slot, feature))
  let repairs = 0
  // null se consertou, ou o motivo de não ter consertado.
  const repair = async (motivo) => {
    if (repairs >= 2 || existsSync(join(work, 'PARAR'))) return motivo
    const pr = viewPr(slot, branch)
    if (pr.error || pr.state !== 'OPEN' || (pr.labels ?? []).some((label) => label.name === pauseLabel)) return motivo
    repairs += 1
    log(`${feature.id}: ${motivo}; manutenção do PR #${pr.number} antes do merge`)
    const resultFile = join(work, 'resultados', `manutencao-${pr.number}.md`)
    rmSync(resultFile, { force: true })
    if (!state.mantidos.some((m) => m.pr === pr.number)) state.mantidos.push({ pr: pr.number, branch, motivo })
    await runMaintenance(slot, { number: pr.number, branch, motivo }, state)
    cleanTests(slot, state)
    const result = existsSync(resultFile) ? sections(readFileSync(resultFile, 'utf8')) : {}
    if (!/^mergeável/i.test(result.status ?? '')) return `${motivo}, e a manutenção não resolveu`
    return isNone(result['precisa do dono']) ? null : 'a manutenção deixou algo para você decidir'
  }

  git(['fetch', '--quiet', 'origin'], worktree)
  git(['checkout', '--quiet', '-B', branch, `origin/${branch}`], worktree)
  const pronta = spawnSync('git', ['merge', '--quiet', '--no-edit', `origin/${integracao}`], { cwd: worktree }).status === 0
  if (!pronta) {
    spawnSync('git', ['merge', '--abort'], { cwd: worktree })
    const motivo = await repair(`conflito com a ${integracao}`)
    if (motivo) {
      markDelivered(slot, feature)
      return motivo
    }
  }
  let sha = markDelivered(slot, feature, pronta)
  for (;;) {
    const motivo = await mergeDelivered(slot, feature, sha)
    if (!motivo || !/^(conflito|CI vermelho)/.test(motivo)) return motivo
    const left = await repair(motivo)
    if (left) return left
    // O que a manutenção enviou passa a ser o último commit do modo. Commit de outra pessoa continua segurando o merge.
    git(['fetch', '--quiet', 'origin', branch], worktree)
    sha = git(['rev-parse', 'HEAD'], worktree)
  }
}

// ---------- preparação do worktree ----------

function frontmatter(text) {
  const match = text.match(/^---\n([\s\S]*?)\n---\n([\s\S]*)$/)
  const meta = {}
  for (const line of match[1].split('\n')) {
    const [key, ...rest] = line.split(':')
    const value = rest.join(':').trim()
    meta[key.trim()] = /^\d+$/.test(value) ? Number(value) : value === 'true' ? true : value
  }
  return { meta, body: match[2].trim() }
}

// Texto do método com os dados deste projeto no lugar das {{CHAVES}}. Chave sem valor é erro, não texto solto no prompt.
export function fillPrompt(text, values) {
  return text.replace(/\r\n/g, '\n').replace(/\{\{([A-Z_]+)\}\}/g, (_, key) => {
    if (values[key] === undefined) throw new Error(`o texto do método pede {{${key}}}, que não tem valor`)
    return values[key]
  })
}

const protectedBranches = (cfg) => [...new Set([cfg.branch_principal, cfg.branch_integracao])]

// Passo do orquestrador nos projetos com "usa_docker": "sim". O nome próprio (-p) separa os contêineres e os volumes dos do dono.
const dockerTest = (project, ports) => `7c. Teste com Docker. Se o projeto não tem arquivo do Docker Compose, siga. Se tem, chame o \`dev\`: "Suba o projeto como o dono faria, com \`docker compose -p ${project} up --build -d --wait\`, e passe pelos critérios de aceitação da feature e pelo caminho principal do que já existia, com requisições ou pelo navegador, contra o ambiente que subiu. Variável obrigatória recebe valor inventado só nesse comando, sem ir para o git. Corrija o que falhar e repita. No fim, mesmo com falha, rode \`docker compose -p ${project} down -v\`. Não pare nem apague contêiner ou volume que não seja do \`${project}\`;${ports} se uma porta estiver ocupada, use outra só nesse teste. Diga o que testou e o resultado." Registre o resultado na seção "Testes" do PR. Se houve correção, rode a suíte completa de novo. Se o ambiente impediu o teste, diga isso em "Precisa do dono".`

export function promptValues(cfg, slot = slotAt(1)) {
  const ports = Object.entries(slotPorts(cfg, slot.n)).map(([name, port]) => `${name}=${port}`).join(', ')
  const names = {
    preparar: 'Preparar (só se ainda não estiver preparado)', formatar: 'Formatar', lint: 'Lint', build: 'Build',
    teste_afetado: 'Só os testes afetados', teste_completo: 'Suíte completa',
  }
  return {
    PROJETO: cfg.projeto, REPO: cfg.repositorio, INTEGRACAO: cfg.branch_integracao, VISAO: visao,
    PROTEGIDAS: protectedBranches(cfg).map((b) => `\`${b}\``).join(' ou '),
    LIMITE_DE_DADOS: cfg.limite_de_dados || 'o descrito em `docs/arquitetura.md`.',
    TESTE_COMPLETO: cfg.comandos.teste_completo ?? '',
    TESTE_DOCKER: ligado(cfg.usa_docker ?? 'não', 'usa_docker') ? dockerTest(slot.docker, ports && ` as portas desta cópia já estão nas variáveis de ambiente (${ports});`) : '7c. Este projeto não usa Docker: siga.',
    TESTE_AFETADO: [cfg.comandos.teste_afetado ?? []].flat().filter(Boolean).map((c) => `\`${c}\``).join(' ou ') || 'o do projeto, com um arquivo só',
    // Cada comando é um texto ou uma lista (por exemplo, o teste afetado do servidor e o da tela).
    COMANDOS: Object.entries(names).flatMap(([key, name]) => {
      const list = [cfg.comandos[key] ?? []].flat().filter(Boolean)
      return list.length ? [`- ${name}: ${list.map((c) => `\`${c}\``).join(' ou ')}`] : []
    }).join('\n'),
  }
}

const readPrompt = (slot, file, values = {}) => fillPrompt(readFileSync(join(metodo, file), 'utf8'), { ...promptValues(config, slot), ...values })

export function denyRules(rules, cfg) {
  const deny = [...rules.deny, ...protectedBranches(cfg).flatMap((b) => rules.deny_por_branch.map((rule) => rule.replaceAll('{{BRANCH}}', b)))]
  if (cfg.branch_principal !== cfg.branch_integracao) deny.push(`Bash(git merge *origin/${cfg.branch_principal}*)`)
  return [...deny, ...cfg.travas_extras]
}

function prepareWorktree(slot) {
  const { worktree, work } = slot
  git(['fetch', '--quiet', 'origin', integracao])
  if (!existsSync(worktree)) git(['worktree', 'add', '--detach', worktree, `origin/${integracao}`])
  mkdirSync(join(work, 'resultados'), { recursive: true })
  // Agentes e travas só existem nesta execução: nada vai para .claude/ da sua cópia.
  const agents = {}
  for (const file of readdirSync(join(metodo, 'agentes'))) {
    const { meta, body } = frontmatter(readPrompt(slot, join('agentes', file)))
    const { name, tools, disallowedTools, ...rest } = meta
    agents[name] = { ...rest, model: config.modelo_ia, prompt: body }
    if (tools) agents[name].tools = tools.split(',').map((t) => t.trim())
    if (disallowedTools) agents[name].disallowedTools = disallowedTools.split(',').map((t) => t.trim())
  }
  writeJson(join(work, 'agentes.json'), agents)
  // Regras "/caminho" de um arquivo passado com --settings ancoram na pasta do arquivo (.agents/), não no worktree.
  // Por isso viram caminhos absolutos ("//c/Users/..." no Windows) do worktree.
  const posix = worktree.replace(/\\/g, '/').replace(/^([A-Za-z]):/, (_, drive) => `/${drive.toLowerCase()}`)
  const deny = denyRules(readJson(join(metodo, 'travas.json'), {}), config)
  const settings = { permissions: {} }
  settings.permissions.deny = deny.map((rule) => rule.replace(/^((?:Edit|Write|Read)\()\//, `$1/${posix}/`))
  writeJson(join(work, 'settings.json'), settings)
}

/**
 * Trabalho que o reset do worktree apagaria: arquivos sem commit e commits sem push na branch atual.
 * Devolve a descrição para o relatório, ou null se não há nada a perder.
 */
function unsavedWork({ worktree }) {
  if (!existsSync(worktree)) return null
  // .agents/ é do próprio modo e não conta, mesmo que um agente a tenha posto no git.
  const dirty = git(['status', '--porcelain', '--', '.', ':(exclude).agents'], worktree).split('\n').filter(Boolean).length
  const branch = git(['branch', '--show-current'], worktree)
  // Commits que não estão em nenhuma ref do GitHub. As refs dos PRs entram na conta: depois de um merge squash com a
  // branch apagada, os commits da feature continuam na ref do PR, e não contam como "sem push".
  // As refs dos PRs ficam fora de refs/remotes para não aparecerem como branches na sua cópia (o worktree divide as refs).
  git(['fetch', '--quiet', 'origin', '+refs/heads/*:refs/remotes/origin/*', '+refs/pull/*/head:refs/agentes/pr/*'], worktree)
  const ahead = Number(git(['rev-list', '--count', 'HEAD', '--not', '--remotes=origin', '--glob=refs/agentes/pr/*'], worktree))
  if (dirty === 0 && ahead === 0) return null
  const parts = [ahead ? `${ahead} commit(s) sem push` : '', dirty ? `${dirty} arquivo(s) sem commit` : ''].filter(Boolean).join(' e ')
  return `Trabalho não enviado no worktree \`${worktree}\`${branch ? `, branch \`${branch}\`` : ''}: ${parts}. `
    + 'O modo parou sem apagar nada; retome a feature a partir dali (ou descarte o trabalho) antes de ligar de novo.'
}

// Teste morto no meio (taskkill /F, queda do claude -p) pode deixar banco ou servidor de teste no ar.
// O comando pode alcançar os testes de outra vaga: com outra feature em andamento, a limpeza fica para depois.
function cleanTests({ n, worktree }, state) {
  if (state.atuais.some((item) => item.vaga !== n)) return
  if (!existsSync(worktree) || !config.comandos.limpar_testes) return
  spawnSync(config.comandos.limpar_testes, { cwd: worktree, stdio: 'ignore', windowsHide: true, shell: true })
}

// Docker fora derruba os testes do Dev. Se o projeto usa, tenta abrir o Docker Desktop e espera até 5 min.
function ensureDocker() {
  const up = () => spawnSync('docker', ['info'], { stdio: 'ignore', windowsHide: true }).status === 0
  if (!ligado(config.usa_docker, 'usa_docker') || up()) return true
  log('Docker fora do ar: tentando abrir e esperando até 5 min')
  // Instalação para todos os usuários ou só para o usuário atual. Sem o executável, só espera.
  const desktop = windows && [
    join(process.env.ProgramFiles ?? 'C:\\Program Files', 'Docker', 'Docker', 'Docker Desktop.exe'),
    join(process.env.LOCALAPPDATA ?? '', 'Programs', 'DockerDesktop', 'Docker Desktop.exe'),
  ].find((file) => existsSync(file))
  if (desktop) {
    const child = spawn(desktop, [], { detached: true, stdio: 'ignore' })
    child.on('error', (error) => log(`não consegui abrir o Docker Desktop: ${error.message}`))
    child.unref()
  }
  for (let i = 0; i < 10; i += 1) {
    Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, 30000)
    if (up()) return true
  }
  return false
}

function resetWorktree({ worktree }) {
  git(['fetch', '--quiet', 'origin'], worktree)
  // --force: unsavedWork() já conferiu que só .agents/ pode ter mudança, e ela não pode impedir a troca.
  git(['checkout', '--quiet', '--force', '--detach', `origin/${integracao}`], worktree)
  git(['reset', '--quiet', '--hard', `origin/${integracao}`], worktree)
  git(['clean', '-fdq', '-e', '.agents', '-e', 'node_modules'], worktree)
}

// ---------- execução de uma feature ----------

function runFeature(slot, feature, state) {
  const today = localStamp().slice(0, 10)
  return runSession(slot, featurePrompt(slot, feature, today, state), `${today}-${feature.id}`, state)
}

function runMaintenance(slot, target, state) {
  const today = localStamp().slice(0, 10)
  const prompt = readPrompt(slot, 'manutencao.md', { PR: String(target.number), BRANCH: target.branch, MOTIVO: target.motivo, DATA: today })
  return runSession(slot, prompt, `${today}-pr-${target.number}`, state)
}

function featurePrompt(slot, feature, today, state) {
  const others = state.atuais.filter((item) => item.vaga !== slot.n).map((item) => `${item.id} ${item.nome}`).join(', ')
  return readPrompt(slot, 'orquestrador.md', {
    PARALELO: state.vagas > 1
      ? ` Outras features são feitas ao mesmo tempo, cada uma na sua cópia${others ? ` (agora: ${others})` : ''}. Mexa só no que a sua pede, sem reorganizar arquivo que as duas usam. Numeração em sequência (migration, por exemplo) segue a da \`${integracao}\`, sem pular número por causa da outra: se repetir, a segunda a entrar renumera a dela.`
      : '',
    ID: feature.id,
    NOME: feature.name,
    SLUG: feature.slug,
    DATA: today,
    RETOMADA: feature.resume
      ? `Retomada: uma execução anterior desta feature parou no meio. Você já está na branch \`${feature.resume}\`, com o que ela enviou. `
        + `Antes do passo 1, veja o que já está pronto (\`git log origin/${integracao}..HEAD\`, os arquivos em \`specs/${feature.slug}/\`, o \`review-notes.md\` e as tasks marcadas no \`tasks.md\`) e continue do primeiro passo que falta, sem refazer nem apagar o que já existe. Não crie de novo uma branch que já existe.`
      : `Você está num worktree separado, em \`origin/${integracao}\` limpo.`,
  })
}

function runSession({ n, worktree, work }, prompt, logName, state) {
  mkdirSync(join(work, 'logs'), { recursive: true })
  // stream-json grava cada passo enquanto a sessão roda (json só gravaria no fim).
  const out = openSync(join(work, 'logs', `${logName}.jsonl`), 'a')
  const args = ['-p', '--model', config.modelo_ia, '--permission-mode', 'auto', '--max-turns', '200', '--output-format', 'stream-json', '--verbose',
    // Sem os conectores da conta do dono (nuvem, agenda, documentos): os agentes não precisam deles.
    '--strict-mcp-config', '--settings', '.agents/settings.json', '--agents', '.agents/agentes.json']
  const env = {
    ...process.env,
    ...slotPorts(config, n),
    CLAUDE_CODE_RETRY_WATCHDOG: '1',
    // Com -p, a sessão termina quando o orquestrador encerra o turno, e mata o que estiver em segundo plano
    // Agentes e comandos rodam sempre em primeiro plano.
    CLAUDE_CODE_DISABLE_BACKGROUND_TASKS: '1',
    // Em primeiro plano, a suíte completa no Windows pode passar dos 10 min padrão do Bash.
    BASH_MAX_TIMEOUT_MS: String(30 * 60 * 1000),
    CLAUDE_CODE_RETRY_WATCHDOG_USAGE_LIMIT_RECHECK_MS: '900000',
    // Espera a janela de 5 horas liberar; o limite semanal passa disso e encerra a feature.
    CLAUDE_CODE_RETRY_WATCHDOG_MAX_WAIT_MS: String(6 * 60 * 60 * 1000),
  }
  return new Promise((resolvePromise) => {
    const child = claude(args, { cwd: worktree, env, stdio: ['pipe', out, out], windowsHide: true })
    const current = state.atuais.find((item) => item.vaga === n)
    if (current) current.claudePid = child.pid
    writeJson(stateFile, state)
    const timer = setTimeout(() => kill(child.pid), featureTimeoutMs)
    child.stdin.end(prompt)
    child.on('error', (error) => {
      log(`erro ao iniciar o claude: ${error.message}`)
      clearTimeout(timer)
      resolvePromise(1)
    })
    child.on('exit', (code) => {
      clearTimeout(timer)
      // O número de um processo encerrado pode ser reusado por outro programa: o desliga --agora não pode vê-lo.
      if (current) delete current.claudePid
      resolvePromise(code ?? 1)
    })
  })
}

// Causa do fim da sessão, lida do último evento "result" do log stream-json da feature.
function sessionEnd({ work }, feature) {
  const logs = join(work, 'logs')
  const files = existsSync(logs) ? readdirSync(logs).filter((f) => f.endsWith(`-${feature.id}.jsonl`)).sort() : []
  const lines = files.length ? readFileSync(join(logs, files.at(-1)), 'utf8').trim().split('\n') : []
  const last = lines.reverse().find((line) => line.includes('"type":"result"'))
  if (!last) return 'A sessão do claude não chegou ao fim normal: foi encerrada à força (timeout de 12 h, desliga --agora, queda do processo ou do PC).'
  try {
    const event = JSON.parse(last)
    const detail = String(event.result ?? '').replace(/\s+/g, ' ').slice(0, 300)
    return `A sessão do claude terminou com \`${event.subtype ?? '?'}\`${event.is_error ? ' (erro)' : ''}${detail ? `: "${detail}"` : ''}.`
  } catch {
    return 'Não consegui ler o último evento do log.'
  }
}

function kill(pid) {
  if (!alive(pid)) return
  if (windows) spawnSync('taskkill', ['/pid', String(pid), '/T', '/F'])
  else {
    try {
      process.kill(-pid, 'SIGTERM')
    } catch {
      process.kill(pid, 'SIGTERM')
    }
  }
}

async function loop() {
  const state = readJson(stateFile, {})
  state.pid = process.pid
  state.merges ??= {}
  state.mantidos ??= []
  state.atuais = []
  const slots = slotsUpTo(state.vagas ??= 1)
  // Avisa as vagas paradas que algo mudou: uma entrega pode ter liberado a próxima feature.
  let waiting = []
  const wake = () => {
    for (const resume of waiting) resume()
    waiting = []
  }
  const shared = { failures: 0, wake, nextChange: () => new Promise((done) => waiting.push(done)), inLine: singleFile() }
  try {
    // Antes de escolher, solta a branch que cada cópia deixou aberta (inclusive vaga que não é mais usada): o git não
    // abre a mesma branch em duas cópias, e a retomada pode cair em outra vaga.
    for (const slot of slotsUpTo(maxSlots)) {
      if (!existsSync(slot.worktree)) continue
      if (stopForUnsaved(slot, state)) break
      resetWorktree(slot)
    }
  } catch (error) {
    state.fim = `Parado por erro: ${error.message}`
  }
  await Promise.all(slots.map(async (slot) => {
    try {
      await workSlot(slot, state, shared)
    } catch (error) {
      state.fim ??= `Parado por erro: ${error.message}`
      log(`erro na vaga ${slot.n}: ${error.message}`)
    }
    release(slot, state)
    wake()
  }))
  state.fim ??= 'Parado pelo desliga.'
  state.ativo = false
  state.parado = now()
  writeJson(stateFile, state)
  log(state.fim)
  writeReport(state)
}

function stopForUnsaved(slot, state) {
  const unsaved = unsavedWork(slot)
  if (!unsaved) return false
  state.pendente = [state.pendente, unsaved].filter(Boolean).join('\n- ')
  state.fim ??= 'Parado para não apagar trabalho não enviado.'
  return true
}

function occupy(slot, state, item) {
  state.atuais = [...state.atuais.filter((other) => other.vaga !== slot.n), { vaga: slot.n, inicio: now(), ...item }]
  writeJson(stateFile, state)
}

function release(slot, state) {
  state.atuais = state.atuais.filter((item) => item.vaga !== slot.n)
  writeJson(stateFile, state)
}

// Uma vaga: faz uma feature por vez até a fila acabar. state.fim preenchido por qualquer vaga impede começar outra; a que
// está em andamento termina. Da escolha até occupy() não há await, então duas vagas nunca pegam a mesma feature.
async function workSlot(slot, state, shared) {
  const { worktree, work } = slot
  while (!state.fim && !existsSync(join(work, 'PARAR'))) {
    if (stopForUnsaved(slot, state)) return
    if (!ensureDocker()) {
      state.fim ??= 'Parado porque o Docker não subiu em 5 min (os testes do Dev dependem dele). Abra o Docker Desktop e ligue de novo.'
      return
    }
    resetWorktree(slot)
    const target = nextMaintenance(slot, state.mantidos.map((m) => m.pr), state.atuais.map((item) => item.branch))
    if (target) {
      state.mantidos.push({ pr: target.number, branch: target.branch, motivo: target.motivo })
      occupy(slot, state, { id: `PR #${target.number}`, nome: `manutenção (${target.motivo})`, branch: target.branch, retomada: null })
      log(`manutenção do PR #${target.number} (${target.branch}): ${target.motivo}`)
      git(['checkout', '--quiet', '-B', target.branch, `origin/${target.branch}`], worktree)
      const code = await runMaintenance(slot, target, state)
      cleanTests(slot, state)
      log(`fim da manutenção do PR #${target.number} (saída ${code})`)
      release(slot, state)
      shared.wake()
      continue
    }
    const { feature, skipped } = nextFeature(slot, state.tentadas)
    if (feature?.resume) git(['checkout', '--quiet', '-B', feature.resume, `origin/${feature.resume}`], worktree)
    // Só a leitura mais nova vale: quem esperava um merge pode já ter saído da espera.
    state.puladas = skipped
    if (!feature) {
      // Outra vaga ainda trabalha: a entrega dela pode liberar a próxima.
      if (state.atuais.length > 0) {
        await shared.nextChange()
        continue
      }
      state.fim ??= 'Fila vazia: nenhuma feature planejada com dependências já mergeadas.'
      return
    }
    state.tentadas.push(feature.id)
    occupy(slot, state, { id: feature.id, nome: feature.name, branch: `feat/${feature.slug}`, retomada: feature.resume ?? null })
    log(`início da ${feature.id}${feature.resume ? ` (retomada da ${feature.resume})` : ''}${state.vagas > 1 ? `, na vaga ${slot.n}` : ''}`)
    const resultFile = join(work, 'resultados', `${feature.id}.md`)
    rmSync(resultFile, { force: true })
    const code = await runFeature(slot, feature, state)
    cleanTests(slot, state)
    const hasResult = existsSync(resultFile)
    log(`fim da ${feature.id} (saída ${code}, resultado ${hasResult ? 'gravado' : 'ausente'})`)
    if (hasResult) {
      if (mergeEnabled(config)) {
        const motivo = await shared.inLine(() => (state.vagas > 1
          ? deliverInParallel(slot, feature, state)
          : mergeDelivered(slot, feature, markDelivered(slot, feature))))
        state.merges[feature.id] = motivo
        log(motivo ? `${feature.id} sem merge na ${integracao}: ${motivo}` : `${feature.id} mergeada na ${integracao}`)
      } else markDelivered(slot, feature)
      shared.failures = 0
    } else {
      writeFileSync(resultFile, `# ${feature.id} ${feature.name}\n\n## Status\n\ntravada\n\n## Precisa do dono\n\n- A execução terminou sem resultado (código ${code}). ${sessionEnd(slot, feature)} O que já tinha sido enviado é retomado da branch no próximo liga. Log em \`${join(work, 'logs')}\`.\n`)
      shared.failures += 1
    }
    const status = hasResult ? (sections(readFileSync(resultFile, 'utf8')).status ?? '') : ''
    markResume(feature.id, !hasResult || /^interrompida/i.test(status))
    release(slot, state)
    if (shared.failures >= 2) state.fim ??= 'Parado depois de 2 features seguidas sem resultado (provável limite de uso ou ambiente).'
    shared.wake()
  }
}

// ---------- relatório ----------

function sections(text) {
  const result = {}
  for (const part of text.replace(/\r\n/g, '\n').split(/^## /m).slice(1)) {
    const [title, ...body] = part.split('\n')
    result[title.trim().toLowerCase()] = body.join('\n').trim()
  }
  return result
}

function writeReport(state) {
  const slots = slotsUpTo(state.vagas ?? 1)
  // O resultado está na vaga que fez o trabalho.
  const find = (name) => slots.map(({ work }) => join(work, 'resultados', name)).find((file) => existsSync(file))
  const results = (state.tentadas ?? []).flatMap((id) => {
    const file = find(`${id}.md`)
    return file ? [{ id, ...sections(readFileSync(file, 'utf8')) }] : []
  })
  const maintenance = (state.mantidos ?? []).map((m) => {
    const file = find(`manutencao-${m.pr}.md`)
    return { ...m, ...(file ? sections(readFileSync(file, 'utf8')) : { status: 'sem resultado (a sessão caiu ou foi interrompida)' }) }
  })
  const maintenanceNeeds = maintenance.filter((m) => m['precisa do dono'] && !isNone(m['precisa do dono']))
    .map((m) => `### PR #${m.pr}\n\n${m['precisa do dono']}`).join('\n\n')
  const pick = (key) => results.filter((r) => r[key] && !isNone(r[key])).map((r) => `### ${r.id}\n\n${r[key]}`).join('\n\n')
  // id -> null (mergeado) ou o motivo de não ter entrado. Vazio com a chave desligada.
  const merges = state.merges ?? {}
  const mergeNote = (id) => (id in merges ? (merges[id] ? ` Sem merge: ${merges[id].split('\n')[0]}.` : ` Mergeado na ${integracao}.`) : '')
  const mergeNeeds = results.filter((r) => merges[r.id] && !resultHold(r))
    .map((r) => `### ${r.id}\n\n- O PR não entrou sozinho na ${integracao}: ${merges[r.id]}.`).join('\n\n')
  const allMerged = results.length > 0 && results.every((r) => merges[r.id] === null)
  const lines = [
    `# Relatório do modo autônomo`,
    '',
    `Ligado em ${localTime(state.inicio)}, ${state.ativo ? 'ainda rodando' : `parado em ${localTime(state.parado)}`}. ${state.fim ?? ''}`,
    ...(state.atuais ?? []).map((item) => `\nEm andamento: ${item.id} ${item.nome}, desde ${localTime(item.inicio)}. O relatório é refeito no fim.`),
    '',
    '## Precisa de você',
    '',
    [state.pendente ? `- ${state.pendente}` : '', pick('precisa do dono'), mergeNeeds, maintenanceNeeds].filter(Boolean).join('\n\n')
      || (allMerged ? `Nada. Os PRs abaixo já estão na ${integracao}.` : 'Nada além de revisar e mergear os PRs abaixo.'),
    '',
    '## Para depois',
    '',
    pick('para depois') || 'Nada.',
    '',
    '## Entregue',
    '',
    results.length ? results.map((r) => `- **${r.id}**: ${(r.status ?? '?').split('\n')[0].replace(/\.$/, '')}. ${(r.pr ?? 'sem PR').split('\n').join(' ')}${mergeNote(r.id)}`).join('\n') : 'Nenhuma feature terminou.',
    '',
    '## Manutenção de PRs',
    '',
    maintenance.length ? maintenance.map((m) => `- PR #${m.pr} (${m.motivo}): ${(m.status ?? '?').split('\n')[0]}`).join('\n') : 'Nenhum PR precisou.',
    '',
    '## Decisões tomadas pelos agentes',
    '',
    pick('decisões') || 'Nenhuma.',
    '',
    '## Features puladas',
    '',
    (state.puladas ?? []).map((p) => `- ${p.id}: ${p.motivo}`).join('\n') || 'Nenhuma.',
    '',
    `Detalhes por feature na pasta \`resultados\`, e logs na \`logs\`, em ${slots.map(({ work }) => `\`${work}\``).join(' e ')}.`,
    '',
  ]
  const reports = join(stateDir, 'relatorios')
  mkdirSync(reports, { recursive: true })
  const file = join(reports, `${localStamp().slice(0, 16).replace(/[: ]/g, '-')}.md`)
  writeFileSync(file, lines.join('\n'))
  state.relatorio = file
  writeJson(stateFile, state)
  return file
}

// ---------- comandos ----------

function liga() {
  const state = readJson(stateFile, {})
  if (state.ativo && alive(state.pid)) {
    console.log(`O modo autônomo já está ligado${state.atuais?.length ? `, trabalhando na ${state.atuais.map((item) => item.id).join(' e na ')}` : ''}.`)
    return
  }
  const check = claude(['--version'], { encoding: 'utf8' }, spawnSync)
  if (check.status !== 0) {
    console.error('Não achei o comando "claude" no PATH. Instale o Claude Code CLI e tente de novo.')
    process.exit(1)
  }
  if (ligado(config.usa_docker, 'usa_docker') && spawnSync('docker', ['info'], { stdio: 'ignore' }).status !== 0) {
    console.log('Aviso: o Docker não respondeu. Os testes do Dev vão falhar até o Docker Desktop estar aberto.')
  }
  if (!config.comandos.teste_completo) {
    console.error('Falta "comandos.teste_completo" no metodo.config.json: sem testes, os agentes não sabem quando uma feature está pronta.')
    process.exit(1)
  }
  const merges = mergeEnabled(config)
  const slots = slotsUpTo(parallelFeatures(config))
  for (const slot of slots) {
    slotPorts(config, slot.n)
    prepareWorktree(slot)
    rmSync(join(slot.work, 'PARAR'), { force: true })
    rmSync(join(slot.work, 'resultados'), { recursive: true, force: true })
    mkdirSync(join(slot.work, 'resultados'), { recursive: true })
  }
  mkdirSync(stateDir, { recursive: true })
  const fresh = { ativo: true, inicio: now(), vagas: slots.length, tentadas: [], puladas: [], mantidos: [], merges: {}, atuais: [] }
  writeJson(stateFile, fresh)
  const out = openSync(join(stateDir, 'modo.log'), 'a')
  const child = spawn(process.execPath, [fileURLToPath(import.meta.url), '_loop'], {
    cwd: root, detached: true, stdio: ['ignore', out, out], windowsHide: true,
  })
  child.unref()
  fresh.pid = child.pid
  writeJson(stateFile, fresh)
  console.log(`Modo autônomo LIGADO. Os agentes trabalham em ${slots.map((slot) => slot.worktree).join(' e ')}, a partir da próxima feature planejada do roadmap.`)
  if (slots.length > 1) console.log(`Até ${slots.length} features ao mesmo tempo, quando uma não depende da outra.`)
  if (merges) console.log(`PR pronto, com CI verde e sem nada para você decidir, entra sozinho na ${integracao}. A ${config.branch_principal} continua só com você.`)
  console.log('Deixe o computador ligado, sem suspender. Para desligar: /autonomo-desliga.')
}

function desliga(immediately) {
  const state = readJson(stateFile, null)
  if (!state) {
    console.log('O modo autônomo nunca foi ligado nesta cópia. Está desligado.')
    return
  }
  if (state.ativo && alive(state.pid)) {
    const slots = slotsUpTo(state.vagas ?? 1)
    const current = state.atuais ?? []
    for (const { work } of slots) {
      mkdirSync(work, { recursive: true })
      writeFileSync(join(work, 'PARAR'), immediately ? 'agora' : 'depois do passo atual')
    }
    if (immediately) {
      for (const item of current) kill(item.claudePid)
      kill(state.pid)
      state.atuais = []
      cleanTests(slots[0], state)
      state.ativo = false
      state.parado = now()
      state.fim = 'Interrompido na hora pelo desliga --agora.'
      for (const item of current) {
        if (/^\d{3}$/.test(item.id)) markResume(item.id, true)
        state.puladas.push({ id: item.id, motivo: 'interrompida no meio; o próximo liga retoma da branch' })
      }
    } else {
      state.fim = 'Desligado: os agentes param depois do passo atual.'
    }
    writeJson(stateFile, state)
  }
  const file = writeReport(state)
  console.log(readFileSync(file, 'utf8'))
  console.log(`Relatório salvo em ${file}`)
}

function status() {
  const state = readJson(stateFile, null)
  if (!state || !state.ativo || !alive(state.pid)) {
    console.log(`Modo autônomo DESLIGADO.${state?.relatorio ? ` Último relatório: ${state.relatorio}` : ''}`)
    return
  }
  console.log(`Modo autônomo LIGADO desde ${localTime(state.inicio)}.`)
  for (const item of state.atuais ?? []) console.log(`Trabalhando na ${item.id} ${item.nome} desde ${localTime(item.inicio)}.`)
  if (!state.atuais?.length) console.log('Escolhendo a próxima feature.')
  console.log(`Já tentadas: ${state.tentadas.join(', ') || 'nenhuma'}.`)
}

async function main() {
  config = lerConfig(root)
  integracao = config.branch_integracao
  const [command, option] = process.argv.slice(2)
  if (command === 'liga') liga()
  else if (command === 'desliga') desliga(process.argv.includes('--agora'))
  else if (command === 'status' || command === undefined) status()
  else if (command === '_loop') await loop()
  else if (command === 'retomar' && /^\d{3}$/.test(option ?? '')) {
    // Marca à mão uma feature para o próximo liga retomar da branch.
    markResume(option, true)
    console.log(`A ${option} será retomada da branch spec/feat no próximo liga, se ainda não tiver PR.`)
  } else if (command === 'fila') {
    // Diagnóstico: a fila que o modo seguiria, lendo a visão do produto desta cópia.
    for (const f of roadmap(readFileSync(join(root, visao), 'utf8'))) console.log(`${f.id} | ${f.status} | depende de ${f.depends.join(', ') || '-'} | ${f.slug}`)
  } else {
    console.error('Use: node metodo/scripts/autonomo.mjs liga | desliga [--agora] | status | fila | retomar <id>')
    process.exitCode = 2
  }
}

if (process.argv[1] && realpathSync(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main().catch((error) => {
    console.error(error.message)
    process.exitCode = 1
  })
}
