#!/usr/bin/env node
// Modo autônomo dos agentes (PM, Arquiteto, Dev, Revisor). Desligado é o padrão.
//
//   node scripts/agents/modo.mjs liga               começa a trabalhar sozinho, a partir da próxima feature do roadmap
//   node scripts/agents/modo.mjs desliga            para depois do passo atual e gera o relatório
//   node scripts/agents/modo.mjs desliga --agora    interrompe na hora e gera o relatório
//   node scripts/agents/modo.mjs status             mostra se está ligado e em qual feature
//
// No Claude Code, os comandos /autonomo-liga e /autonomo-desliga (ou "liga/desliga o modo autônomo") rodam este script.
// Os agentes trabalham num worktree separado (../oraculum-autonomo), nunca na sua cópia do repo.
// Regras do modo: docs/workflow.md, seção "Modo autônomo (opcional)".
import { spawn, spawnSync } from 'node:child_process'
import { existsSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync, appendFileSync, openSync } from 'node:fs'
import { basename, dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const here = dirname(fileURLToPath(import.meta.url))
const root = resolve(here, '..', '..')
const worktree = resolve(root, '..', `${basename(root)}-autonomo`)
const windows = process.platform === 'win32'
const stateDir = join(root, '.agents')
const stateFile = join(stateDir, 'modo.json')
const work = join(worktree, '.agents')
const featureTimeoutMs = 12 * 60 * 60 * 1000

const readJson = (file, fallback) => (existsSync(file) ? JSON.parse(readFileSync(file, 'utf8')) : fallback)
const writeJson = (file, value) => writeFileSync(file, JSON.stringify(value, null, 2))
const now = () => new Date().toISOString()
const localTime = (iso) => (iso ? new Date(iso).toLocaleString('pt-BR') : '-')

function git(args, cwd = root) {
  const result = spawnSync('git', args, { cwd, encoding: 'utf8' })
  if (result.status !== 0) throw new Error(`git ${args.join(' ')}: ${result.stderr.trim()}`)
  return result.stdout.trim()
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
  appendFileSync(join(stateDir, 'modo.log'), `${now()} ${message}\n`)
}

// ---------- escolha da próxima feature ----------

// Lê a ordem do roadmap (cabeçalhos "### Feature NNN - Nome"), o status da tabela e o "Depende de" de cada uma.
export function roadmap(text) {
  const status = new Map()
  for (const match of text.matchAll(/^\|\s*(\d{3})\s*\|[^|]*\|\s*([^|]*?)\s*\|/gm)) status.set(match[1], match[2])
  const roadmapStart = text.indexOf('# Product Roadmap')
  const features = []
  const blocks = text.slice(roadmapStart).split(/^### Feature /m).slice(1)
  for (const block of blocks) {
    const head = block.match(/^(\d{3}) - (.+)$/m)
    if (!head) continue
    const dependsLine = block.match(/\*\*Depende de:\*\*(.*)/)
    const depends = dependsLine ? [...dependsLine[1].matchAll(/\b(\d{3})\b/g)].map((m) => m[1]) : []
    const name = head[2].trim()
    const slug = `${head[1]}-${name.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')}`
    features.push({ id: head[1], name, slug, status: status.get(head[1]) ?? '⬜ Planejada', depends })
  }
  features.done = new Set([...status].filter(([, value]) => value.startsWith('✅')).map(([id]) => id))
  return features
}

function nextFeature(attempted) {
  const text = readFileSync(join(worktree, 'docs', 'product-vision.md'), 'utf8')
  const features = roadmap(text)
  const { done } = features
  const heads = git(['ls-remote', '--heads', 'origin'], worktree)
  const skipped = []
  for (const feature of features) {
    if (!feature.status.startsWith('⬜') || attempted.includes(feature.id)) continue
    if (new RegExp(`refs/heads/(spec|feat)/${feature.id}-`).test(heads)) {
      skipped.push({ id: feature.id, motivo: `já existe branch spec/feat da ${feature.id} no GitHub` })
      continue
    }
    const missing = feature.depends.filter((id) => !done.has(id))
    if (missing.length > 0) {
      skipped.push({ id: feature.id, motivo: `aguarda merge de ${missing.join(', ')}` })
      continue
    }
    return { feature, skipped }
  }
  return { feature: null, skipped }
}

// ---------- status no Product Vision ----------

// Grava a feature como "✅ Concluída" na tabela de status, na ordem do número. A linha vai no PR da feature, então só
// chega à develop com o merge do Rafael; sem ela, a feature voltaria à fila quando a branch fosse apagada.
export function markDone(text, id, name, note) {
  const eol = text.includes('\r\n') ? '\r\n' : '\n'
  const row = `| ${id} | ${name} | ✅ Concluída | ${note} |`
  const lines = text.split(/\r?\n/)
  const existing = lines.findIndex((line) => new RegExp(`^\\|\\s*${id}\\s*\\|`).test(line))
  if (existing >= 0) lines[existing] = row
  else {
    const header = lines.findIndex((line) => /^\|\s*Feature\s*\|/.test(line))
    if (header < 0) throw new Error('tabela de status não encontrada no Product Vision')
    let at = header + 2
    while (at < lines.length && (lines[at].match(/^\|\s*(\d{3})\s*\|/)?.[1] ?? '999') < id) at++
    lines.splice(at, 0, row)
  }
  return lines.join(eol)
}

// Feature entregue (PR normal, não draft): o script, e não os agentes, acrescenta o ✅ na branch do PR.
function markDelivered(feature) {
  const resultFile = join(work, 'resultados', `${feature.id}.md`)
  const result = sections(readFileSync(resultFile, 'utf8'))
  if (!/^entregue/i.test(result.status ?? '')) return
  const branch = `feat/${feature.slug}`
  let wrote = false
  let committed = false
  try {
    git(['fetch', '--quiet', 'origin', branch], worktree)
    git(['checkout', '--quiet', '-B', branch, `origin/${branch}`], worktree)
    const file = join(worktree, 'docs', 'product-vision.md')
    const pr = (result.pr ?? '').match(/\/pull\/(\d+)/)
    writeFileSync(file, markDone(readFileSync(file, 'utf8'), feature.id, feature.name, pr ? `PR #${pr[1]}.` : 'Modo autônomo.'))
    wrote = true
    git(['add', 'docs/product-vision.md'], worktree)
    git(['commit', '--quiet', '-m', `docs: feature ${feature.id} concluída no Product Vision`], worktree)
    committed = true
    git(['push', '--quiet', 'origin', branch], worktree)
    log(`${feature.id} marcada como concluída no Product Vision, na ${branch}`)
  } catch (error) {
    log(`não consegui marcar a ${feature.id} como concluída: ${error.message}`)
    // Desfaz só o que esta função fez (o aviso vai para o resultado), senão a próxima volta pararia por trabalho
    // não enviado. Nada de reset --hard: se a falha foi no fetch ou no checkout, o worktree pode ter trabalho dos agentes.
    const undo = (args) => spawnSync('git', args, { cwd: worktree })
    if (committed) undo(['reset', '--quiet', '--soft', 'HEAD~1'])
    if (wrote) undo(['restore', '--staged', '--worktree', 'docs/product-vision.md'])
    appendFileSync(resultFile, `\n- Antes do merge, marcar a ${feature.id} como ✅ Concluída na tabela de status do Product Vision (o script não conseguiu: ${error.message}).\n`)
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

function prepareWorktree() {
  git(['fetch', '--quiet', 'origin', 'develop'])
  if (!existsSync(worktree)) git(['worktree', 'add', '--detach', worktree, 'origin/develop'])
  mkdirSync(join(work, 'resultados'), { recursive: true })
  // Agentes e travas só existem nesta execução: nada vai para .claude/ da sua cópia.
  const agents = {}
  for (const file of readdirSync(join(here, 'agentes'))) {
    const { meta, body } = frontmatter(readFileSync(join(here, 'agentes', file), 'utf8').replace(/\r\n/g, '\n'))
    const { name, tools, disallowedTools, ...rest } = meta
    agents[name] = { ...rest, prompt: body }
    if (tools) agents[name].tools = tools.split(',').map((t) => t.trim())
    if (disallowedTools) agents[name].disallowedTools = disallowedTools.split(',').map((t) => t.trim())
  }
  writeJson(join(work, 'agentes.json'), agents)
  // Regras "/caminho" de um arquivo passado com --settings ancoram na pasta do arquivo (.agents/), não no worktree.
  // Por isso viram caminhos absolutos ("//c/Users/..." no Windows) do worktree.
  const posix = worktree.replace(/\\/g, '/').replace(/^([A-Za-z]):/, (_, drive) => `/${drive.toLowerCase()}`)
  const settings = readJson(join(here, 'settings.json'), {})
  settings.permissions.deny = settings.permissions.deny.map((rule) => rule.replace(/^((?:Edit|Write|Read)\()\//, `$1/${posix}/`))
  writeJson(join(work, 'settings.json'), settings)
}

/**
 * Trabalho que o reset do worktree apagaria: arquivos sem commit e commits sem push na branch atual.
 * Devolve a descrição para o relatório, ou null se não há nada a perder.
 */
function unsavedWork() {
  if (!existsSync(worktree)) return null
  const dirty = git(['status', '--porcelain'], worktree).split('\n').filter(Boolean).length
  const branch = git(['branch', '--show-current'], worktree)
  let ahead = 0
  if (branch) {
    git(['fetch', '--quiet', 'origin'], worktree)
    const upstream = spawnSync('git', ['rev-parse', '--verify', '--quiet', `origin/${branch}`], { cwd: worktree }).status === 0
    ahead = Number(git(['rev-list', '--count', `${upstream ? `origin/${branch}` : 'origin/develop'}..HEAD`], worktree))
  }
  if (dirty === 0 && ahead === 0) return null
  const parts = [ahead ? `${ahead} commit(s) sem push` : '', dirty ? `${dirty} arquivo(s) sem commit` : ''].filter(Boolean).join(' e ')
  return `Trabalho não enviado no worktree \`${worktree}\`${branch ? `, branch \`${branch}\`` : ''}: ${parts}. `
    + 'O modo parou sem apagar nada; retome a feature a partir dali (ou descarte o trabalho) antes de ligar de novo.'
}

function resetWorktree() {
  git(['fetch', '--quiet', 'origin'], worktree)
  git(['checkout', '--quiet', '--detach', 'origin/develop'], worktree)
  git(['reset', '--quiet', '--hard', 'origin/develop'], worktree)
  git(['clean', '-fdq', '-e', '.agents', '-e', 'node_modules'], worktree)
}

// ---------- execução de uma feature ----------

function runFeature(feature, state) {
  const today = new Date().toISOString().slice(0, 10)
  const prompt = readFileSync(join(here, 'orquestrador.md'), 'utf8')
    .replaceAll('{{ID}}', feature.id)
    .replaceAll('{{NOME}}', feature.name)
    .replaceAll('{{SLUG}}', feature.slug)
    .replaceAll('{{DATA}}', today)
  mkdirSync(join(work, 'logs'), { recursive: true })
  // stream-json grava cada passo enquanto a sessão roda (json só gravaria no fim).
  const out = openSync(join(work, 'logs', `${today}-${feature.id}.jsonl`), 'a')
  const args = ['-p', '--model', 'sonnet', '--permission-mode', 'auto', '--max-turns', '200', '--output-format', 'stream-json', '--verbose',
    '--settings', '.agents/settings.json', '--agents', '.agents/agentes.json']
  const env = {
    ...process.env,
    CLAUDE_CODE_RETRY_WATCHDOG: '1',
    // Com -p, a sessão termina quando o orquestrador encerra o turno, e mata o que estiver em segundo plano
    // (foi assim que a 035 perdeu o dev no meio dos gates). Agentes e comandos rodam sempre em primeiro plano.
    CLAUDE_CODE_DISABLE_BACKGROUND_TASKS: '1',
    // Em primeiro plano, a suíte completa no Windows pode passar dos 10 min padrão do Bash.
    BASH_MAX_TIMEOUT_MS: String(30 * 60 * 1000),
    CLAUDE_CODE_RETRY_WATCHDOG_USAGE_LIMIT_RECHECK_MS: '900000',
    // Espera a janela de 5 horas liberar; o limite semanal passa disso e encerra a feature.
    CLAUDE_CODE_RETRY_WATCHDOG_MAX_WAIT_MS: String(6 * 60 * 60 * 1000),
  }
  return new Promise((resolvePromise) => {
    const child = claude(args, { cwd: worktree, env, stdio: ['pipe', out, out], windowsHide: true })
    state.claudePid = child.pid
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
      resolvePromise(code ?? 1)
    })
  })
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
  let failures = 0
  try {
    while (!existsSync(join(work, 'PARAR'))) {
      const unsaved = unsavedWork()
      if (unsaved) {
        state.pendente = unsaved
        state.fim = 'Parado para não apagar trabalho não enviado.'
        break
      }
      resetWorktree()
      const { feature, skipped } = nextFeature(state.tentadas)
      for (const item of skipped) {
        if (!state.puladas.some((p) => p.id === item.id)) state.puladas.push(item)
      }
      if (!feature) {
        state.fim = 'Fila vazia: nenhuma feature planejada com dependências já mergeadas.'
        break
      }
      state.atual = { id: feature.id, nome: feature.name, inicio: now() }
      state.tentadas.push(feature.id)
      writeJson(stateFile, state)
      log(`início da ${feature.id}`)
      const code = await runFeature(feature, state)
      const hasResult = existsSync(join(work, 'resultados', `${feature.id}.md`))
      log(`fim da ${feature.id} (saída ${code}, resultado ${hasResult ? 'gravado' : 'ausente'})`)
      if (hasResult) markDelivered(feature)
      if (!hasResult) {
        writeFileSync(join(work, 'resultados', `${feature.id}.md`), `# ${feature.id} ${feature.name}\n\n## Status\n\ntravada\n\n## Precisa do Rafael\n\n- A execução terminou sem resultado (código ${code}). Pode ter sido limite de uso, erro de ambiente ou interrupção. Log em \`${join(work, 'logs')}\`.\n`)
        failures += 1
      } else failures = 0
      state.atual = null
      writeJson(stateFile, state)
      if (failures >= 2) {
        state.fim = 'Parado depois de 2 features seguidas sem resultado (provável limite de uso ou ambiente).'
        break
      }
    }
    if (!state.fim) state.fim = 'Parado pelo desliga.'
  } catch (error) {
    state.fim = `Parado por erro: ${error.message}`
  }
  state.ativo = false
  state.atual = null
  state.parado = now()
  writeJson(stateFile, state)
  log(state.fim)
  writeReport(state)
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
  const dir = join(work, 'resultados')
  const results = (state.tentadas ?? [])
    .filter((id) => existsSync(join(dir, `${id}.md`)))
    .map((id) => ({ id, ...sections(readFileSync(join(dir, `${id}.md`), 'utf8')) }))
  const pick = (key) => results.filter((r) => r[key] && !/^-?\s*nenhum[a]?\.?$/i.test(r[key])).map((r) => `### ${r.id}\n\n${r[key]}`).join('\n\n')
  const lines = [
    `# Relatório do modo autônomo`,
    '',
    `Ligado em ${localTime(state.inicio)}, ${state.ativo ? 'ainda rodando' : `parado em ${localTime(state.parado)}`}. ${state.fim ?? ''}`,
    state.atual ? `\nEm andamento: ${state.atual.id} ${state.atual.nome}, desde ${localTime(state.atual.inicio)}. O relatório é refeito quando ela terminar.` : '',
    '',
    '## Precisa de você',
    '',
    [state.pendente ? `- ${state.pendente}` : '', pick('precisa do rafael')].filter(Boolean).join('\n\n')
      || 'Nada além de revisar e mergear os PRs abaixo.',
    '',
    '## Entregue',
    '',
    results.length ? results.map((r) => `- **${r.id}**: ${(r.status ?? '?').split('\n')[0].replace(/\.$/, '')}. ${(r.pr ?? 'sem PR').split('\n').join(' ')}`).join('\n') : 'Nenhuma feature terminou.',
    '',
    '## Decisões tomadas pelos agentes',
    '',
    pick('decisões') || 'Nenhuma.',
    '',
    '## Features puladas',
    '',
    (state.puladas ?? []).map((p) => `- ${p.id}: ${p.motivo}`).join('\n') || 'Nenhuma.',
    '',
    `Detalhes por feature em \`${dir}\`. Logs em \`${join(work, 'logs')}\`.`,
    '',
  ]
  const reports = join(stateDir, 'relatorios')
  mkdirSync(reports, { recursive: true })
  const file = join(reports, `${new Date().toISOString().slice(0, 16).replace(/[:T]/g, '-')}.md`)
  writeFileSync(file, lines.join('\n'))
  state.relatorio = file
  writeJson(stateFile, state)
  return file
}

// ---------- comandos ----------

function liga() {
  const state = readJson(stateFile, {})
  if (state.ativo && alive(state.pid)) {
    console.log(`O modo autônomo já está ligado${state.atual ? `, trabalhando na ${state.atual.id}` : ''}.`)
    return
  }
  const check = claude(['--version'], { encoding: 'utf8' }, spawnSync)
  if (check.status !== 0) {
    console.error('Não achei o comando "claude" no PATH. Instale o Claude Code CLI e tente de novo.')
    process.exit(1)
  }
  if (spawnSync('docker', ['info'], { stdio: 'ignore' }).status !== 0) {
    console.log('Aviso: o Docker não respondeu. Os testes do Dev vão falhar até o Docker Desktop estar aberto.')
  }
  prepareWorktree()
  rmSync(join(work, 'PARAR'), { force: true })
  rmSync(join(work, 'resultados'), { recursive: true, force: true })
  mkdirSync(join(work, 'resultados'), { recursive: true })
  mkdirSync(stateDir, { recursive: true })
  const fresh = { ativo: true, inicio: now(), worktree, tentadas: [], puladas: [], atual: null }
  writeJson(stateFile, fresh)
  const out = openSync(join(stateDir, 'modo.log'), 'a')
  const child = spawn(process.execPath, [fileURLToPath(import.meta.url), '_loop'], {
    cwd: root, detached: true, stdio: ['ignore', out, out], windowsHide: true,
  })
  child.unref()
  fresh.pid = child.pid
  writeJson(stateFile, fresh)
  console.log(`Modo autônomo LIGADO. Os agentes trabalham em ${worktree}, a partir da próxima feature planejada do roadmap.`)
  console.log('Deixe o PC ligado, sem suspender, e o Docker aberto. Para desligar: /autonomo-desliga.')
}

function desliga(immediately) {
  const state = readJson(stateFile, null)
  if (!state) {
    console.log('O modo autônomo nunca foi ligado nesta cópia. Está desligado.')
    return
  }
  if (state.ativo && alive(state.pid)) {
    mkdirSync(work, { recursive: true })
    writeFileSync(join(work, 'PARAR'), immediately ? 'agora' : 'depois do passo atual')
    if (immediately) {
      kill(state.claudePid)
      kill(state.pid)
      state.ativo = false
      state.parado = new Date().toISOString()
      state.fim = 'Interrompido na hora pelo desliga --agora.'
      if (state.atual) state.puladas.push({ id: state.atual.id, motivo: 'interrompida no meio; a branch pode ter trabalho parcial' })
      state.atual = null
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
  console.log(state.atual ? `Trabalhando na ${state.atual.id} ${state.atual.nome} desde ${localTime(state.atual.inicio)}.` : 'Escolhendo a próxima feature.')
  console.log(`Já tentadas: ${state.tentadas.join(', ') || 'nenhuma'}.`)
}

const command = process.argv[2]
if (command === 'liga') liga()
else if (command === 'desliga') desliga(process.argv.includes('--agora'))
else if (command === 'status' || command === undefined) status()
else if (command === '_loop') await loop()
else if (command === '_fila') {
  // Diagnóstico: mostra a fila que o modo autônomo seguiria, lendo o Product Vision desta cópia.
  for (const f of roadmap(readFileSync(join(root, 'docs', 'product-vision.md'), 'utf8'))) console.log(`${f.id} | ${f.status} | depende de ${f.depends.join(', ') || '-'} | ${f.slug}`)
} else {
  console.error('Use: node scripts/agents/modo.mjs liga | desliga [--agora] | status')
  process.exit(2)
}
