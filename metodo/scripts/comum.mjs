// Funções usadas pelos scripts do método e pelos do repositório modelo.
import { spawnSync } from 'node:child_process'
import { cpSync, existsSync, mkdtempSync, readFileSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

export const BRANCH_ATUALIZACAO = 'metodo/atualizacao'

const padrao = {
  projeto: '', dono: '', repositorio: '', modelo: '', atualizar_metodo: 'sim',
  branch_principal: 'main', branch_integracao: 'main', merge_na_integracao: 'não', limite_de_dados: '',
  features_em_paralelo: 1, portas: {},
  usa_docker: 'não', modelo_ia: 'sonnet', travas_extras: [], comandos: {},
}

/** "sim"/"não" (ou true/false) da configuração. Qualquer outro valor é erro, para um engano não ligar nada sozinho. */
export function ligado(valor, campo) {
  const texto = String(valor).trim().toLowerCase()
  if (['sim', 'true'].includes(texto)) return true
  if (['não', 'nao', 'false'].includes(texto)) return false
  throw new Error(`metodo.config.json: "${campo}" deve ser "sim" ou "não" (está "${valor}").`)
}

export function lerConfig(dir) {
  const arquivo = join(dir, 'metodo.config.json')
  if (!existsSync(arquivo)) throw new Error(`Não achei ${arquivo}. O projeto ainda não foi iniciado (metodo/guia-de-inicio.md).`)
  let lido
  try {
    lido = JSON.parse(readFileSync(arquivo, 'utf8').replace(/^\uFEFF/, ''))
  } catch (erro) {
    throw new Error(`metodo.config.json não é um JSON válido: ${erro.message}`)
  }
  return { ...padrao, ...lido, comandos: { ...lido.comandos } }
}

export function executar(comando, args, { cwd, env } = {}) {
  const r = spawnSync(comando, args, { cwd, env: { ...process.env, ...env }, encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 })
  if (r.error || r.status !== 0) {
    throw new Error(`${comando} ${args.slice(0, 3).join(' ')}: ${(r.stderr || r.error?.message || 'sem mensagem').trim()}`)
  }
  return r.stdout.trim()
}
export const git = (cwd, ...args) => executar('git', args, { cwd })
const tentaGit = (cwd, ...args) => {
  try {
    return git(cwd, ...args)
  } catch {
    return null
  }
}

/** Endereço para clonar. METODO_GIT_BASE troca o GitHub por uma pasta, nos testes. */
export const urlDoRepo = (repo) => `${process.env.METODO_GIT_BASE ?? 'https://github.com'}/${repo}.git`

export const pastaTemporaria = (nome) => mkdtempSync(join(tmpdir(), `${nome}-`))

/** Clona com o histórico inteiro: a comparação de versões precisa dele. */
export function clonar(repo, destino) {
  executar('git', ['clone', '--quiet', '-c', 'core.autocrlf=false', urlDoRepo(repo), destino])
  return destino
}

export function versao(dir) {
  const arquivo = join(dir, 'metodo', 'VERSAO')
  if (!existsSync(arquivo)) throw new Error(`Não achei ${arquivo}.`)
  return validar(readFileSync(arquivo, 'utf8').trim())
}
function validar(texto) {
  if (!/^\d+\.\d+\.\d+$/.test(texto)) throw new Error(`Versão inválida do método: "${texto}".`)
  return texto
}
export function comparar(a, b) {
  const [x, y] = [a, b].map((v) => validar(v).split('.').map(Number))
  for (let i = 0; i < 3; i += 1) if (x[i] !== y[i]) return Math.sign(x[i] - y[i])
  return 0
}

/** Entradas do MUDANCAS.md mais novas que a versão do projeto. */
export function mudancasDesde(texto, de) {
  return texto.replace(/\r\n/g, '\n').split(/^(?=## )/m).slice(1)
    .filter((bloco) => comparar(bloco.match(/^## (\S+)/)[1], de) > 0)
    .map((bloco) => bloco.trim()).join('\n\n')
}

/** Identificador do conteúdo de metodo/ num commit do modelo, na versão pedida. null se a versão não existe lá. */
function arvoreDaVersao(dirModelo, numero) {
  const commits = tentaGit(dirModelo, 'log', '--first-parent', '--format=%H', '--', 'metodo')?.split('\n').filter(Boolean) ?? []
  for (const commit of commits) {
    if (tentaGit(dirModelo, 'show', `${commit}:metodo/VERSAO`) === numero) return git(dirModelo, 'rev-parse', `${commit}:metodo`)
  }
  return null
}

/**
 * Compara o método do projeto com o do modelo (ambos no HEAD) e, se `aplicar`, troca a pasta metodo/ do projeto.
 * situacao: em-dia | atualizado (ou "ha-versao-nova" sem aplicar) | alterado (mexeram em metodo/ no projeto) | mais-novo.
 */
export function sincronizar(dirModelo, dirProjeto, { aplicar = true } = {}) {
  const de = versao(dirProjeto)
  const para = versao(dirModelo)
  const ordem = comparar(de, para)
  if (ordem > 0) return { situacao: 'mais-novo', de, para }
  const atual = git(dirProjeto, 'rev-parse', 'HEAD:metodo')
  if (atual === git(dirModelo, 'rev-parse', 'HEAD:metodo')) return { situacao: 'em-dia', de, para }
  if (ordem === 0 || atual !== arvoreDaVersao(dirModelo, de)) return { situacao: 'alterado', de, para }
  const mudancas = mudancasDesde(readFileSync(join(dirModelo, 'metodo', 'MUDANCAS.md'), 'utf8'), de)
  if (!aplicar) return { situacao: 'ha-versao-nova', de, para, mudancas }
  const destino = join(dirProjeto, 'metodo')
  rmSync(destino, { recursive: true, force: true })
  cpSync(join(dirModelo, 'metodo'), destino, { recursive: true })
  return { situacao: 'atualizado', de, para, mudancas }
}

// ---------- pull request de atualização ----------

export function api(caminho, campos = {}, metodo = 'POST') {
  const args = ['api', '-X', metodo, caminho]
  for (const [nome, valor] of Object.entries(campos)) args.push('-f', `${nome}=${valor}`)
  const saida = executar('gh', args)
  return saida ? JSON.parse(saida) : null
}

const autor = ['-c', 'user.name=Atualização do método', '-c', 'user.email=metodo@users.noreply.github.com']

/**
 * Atualiza um projeto a partir de uma cópia limpa dele em `dir`, já na branch de integração, e abre (ou refaz) o PR.
 * Há no máximo um PR de atualização aberto por projeto: versão mais nova entra no mesmo PR.
 */
export function publicarAtualizacao(dirModelo, dir, config) {
  const r = sincronizar(dirModelo, dir)
  if (r.situacao !== 'atualizado') return r
  const repo = config.repositorio
  const titulo = `chore: atualizar o método para ${r.para}`
  const dono = repo.split('/')[0]
  const prs = api(`repos/${repo}/pulls`, { state: 'all', head: `${dono}:${BRANCH_ATUALIZACAO}`, per_page: '100' }, 'GET')
  if (prs.some((pr) => pr.state === 'closed' && !pr.merged_at && pr.title === titulo)) return { ...r, situacao: 'recusado' }

  git(dir, 'checkout', '--quiet', '-B', BRANCH_ATUALIZACAO)
  git(dir, 'add', '--all', 'metodo')
  git(dir, ...autor, 'commit', '--quiet', '-m', titulo)
  // A branch é só deste script e nasce sempre da integração, por isso pode ser reescrita.
  git(dir, 'push', '--quiet', '--force', 'origin', `HEAD:refs/heads/${BRANCH_ATUALIZACAO}`)

  const body = [
    `Atualiza a pasta \`metodo/\` da versão ${r.de} para a ${r.para}. Nada fora dela muda.`, '',
    r.mudancas.replace(/^## /gm, '### '), '',
    'Para deixar de receber estes PRs, use `"atualizar_metodo": "não"` no `metodo.config.json`. Fechar sem merge recusa só esta versão.', '',
    `Origem: ${config.modelo}`,
  ].join('\n')
  const aberto = prs.find((pr) => pr.state === 'open')
  const pr = aberto
    ? api(`repos/${repo}/pulls/${aberto.number}`, { title: titulo, body }, 'PATCH')
    : api(`repos/${repo}/pulls`, { title: titulo, body, head: BRANCH_ATUALIZACAO, base: config.branch_integracao })
  return { ...r, pr: pr.html_url }
}
