#!/usr/bin/env node
// Leva ao repositório modelo a mudança que você fez em metodo/ neste projeto, por pull request.
//
//   node metodo/scripts/propor.mjs "<o que muda e por quê>" [--menor | --maior] [--acao "<o que o projeto precisa fazer>"]
//
// Regras em metodo/atualizacao.md. A sua pasta não é alterada.
import { cpSync, readFileSync, realpathSync, rmSync, writeFileSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { parseArgs } from 'node:util'
import { api, clonar, comparar, git, lerConfig, pastaTemporaria, versao } from './comum.mjs'

/** Trechos do projeto que não podem ir para o modelo, que serve a todos. */
export function vazamentos(diff, config) {
  const novas = diff.split('\n').filter((linha) => linha.startsWith('+') && !linha.startsWith('+++')).map((linha) => linha.slice(1))
  const proibidos = [config.projeto, config.dono, config.repositorio, config.repositorio.split('/')[1]].filter((t) => t && t.length > 2)
  const contem = (linha, termo) => new RegExp(`(?<![\\p{L}\\p{N}])${termo.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}(?![\\p{L}\\p{N}])`, 'iu').test(linha)
  return novas.filter((linha) => proibidos.some((termo) => contem(linha, termo))
    || /[\w.+-]+@(?!users\.noreply\.github\.com)[\w-]+\.[\w.]+/.test(linha))
}

export function proxima(numero, tamanho) {
  const [maior, menor, correcao] = numero.split('.').map(Number)
  if (tamanho === 'maior') return `${maior + 1}.0.0`
  return tamanho === 'menor' ? `${maior}.${menor + 1}.0` : `${maior}.${menor}.${correcao + 1}`
}

function propor() {
  const { values, positionals } = parseArgs({
    allowPositionals: true,
    options: { menor: { type: 'boolean' }, maior: { type: 'boolean' }, acao: { type: 'string' } },
  })
  const resumo = positionals.join(' ').trim()
  if (!resumo) throw new Error('Diga o que muda e por quê: node metodo/scripts/propor.mjs "<resumo>"')
  const raiz = resolve(dirname(fileURLToPath(import.meta.url)), '..', '..')
  const config = lerConfig(raiz)
  const temporaria = pastaTemporaria('metodo')
  try {
    const modelo = clonar(config.modelo, join(temporaria, 'modelo'))
    const atual = versao(modelo)
    if (comparar(versao(raiz), atual) !== 0) {
      throw new Error(`O projeto está na versão ${versao(raiz)} e o modelo na ${atual}. Atualize o projeto antes de propor, para não desfazer mudança de outro.`)
    }
    const base = git(modelo, 'branch', '--show-current')
    rmSync(join(modelo, 'metodo'), { recursive: true, force: true })
    cpSync(join(raiz, 'metodo'), join(modelo, 'metodo'), { recursive: true })
    git(modelo, 'add', '--all', 'metodo')
    const diff = git(modelo, 'diff', '--cached')
    if (!diff) throw new Error('A pasta metodo/ está igual à do modelo: não há o que propor.')
    const achados = vazamentos(`${diff}\n+${resumo}\n+${values.acao ?? ''}`, config)
    if (achados.length > 0) {
      throw new Error(`A proposta cita dados deste projeto. Reescreva de forma geral:\n${achados.map((l) => `  ${l.trim()}`).join('\n')}`)
    }
    const nova = proxima(atual, values.maior ? 'maior' : values.menor ? 'menor' : 'correcao')
    writeFileSync(join(modelo, 'metodo', 'VERSAO'), `${nova}\n`)
    const arquivo = join(modelo, 'metodo', 'MUDANCAS.md')
    const entrada = `## ${nova}\n\n${resumo}\n${values.acao ? `\nAção no projeto: ${values.acao}\n` : ''}\n`
    writeFileSync(arquivo, readFileSync(arquivo, 'utf8').replace(/\r\n/g, '\n').replace(/^(?=## )/m, () => entrada))
    git(modelo, 'add', '--all', 'metodo')
    const branch = `proposta/${nova}-${Date.now().toString(36)}`
    const titulo = `feat: método ${nova}`
    git(modelo, 'checkout', '--quiet', '-b', branch)
    for (const campo of ['user.name', 'user.email']) git(modelo, 'config', campo, git(raiz, 'config', campo))
    git(modelo, 'commit', '--quiet', '-m', titulo)
    git(modelo, 'push', '--quiet', 'origin', branch)
    const corpo = `${resumo}\n${values.acao ? `\n**Ação no projeto:** ${values.acao}\n` : ''}\nO merge atualiza, por pull request, os projetos com a chave ligada.`
    try {
      console.log(`PR no modelo: ${api(`repos/${config.modelo}/pulls`, { title: titulo, body: corpo, head: branch, base }).html_url}`)
    } catch (erro) {
      console.log(`A branch foi enviada, mas o PR não abriu (${erro.message}).\nAbra por aqui: https://github.com/${config.modelo}/compare/${base}...${branch}?expand=1`)
    }
  } finally {
    rmSync(temporaria, { recursive: true, force: true })
  }
}

if (process.argv[1] && realpathSync(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try {
    propor()
  } catch (erro) {
    console.error(erro.message)
    process.exitCode = 1
  }
}
