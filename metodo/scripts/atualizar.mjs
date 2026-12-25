#!/usr/bin/env node
// Traz a versão mais nova do método para este projeto, por pull request. Troca só a pasta metodo/.
//
//   node metodo/scripts/atualizar.mjs             abre o PR, se houver versão nova
//   node metodo/scripts/atualizar.mjs --conferir  só diz se há versão nova
//
// Trabalha numa cópia temporária: a sua pasta e as suas branches não mudam.
import { rmSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { clonar, git, lerConfig, pastaTemporaria, publicarAtualizacao, sincronizar } from './comum.mjs'

const raiz = resolve(dirname(fileURLToPath(import.meta.url)), '..', '..')
const temporaria = pastaTemporaria('metodo')
try {
  const config = lerConfig(raiz)
  const modelo = clonar(config.modelo, join(temporaria, 'modelo'))
  const projeto = clonar(config.repositorio, join(temporaria, 'projeto'))
  git(projeto, 'checkout', '--quiet', config.branch_integracao)
  const conferir = process.argv.includes('--conferir')
  const r = conferir ? sincronizar(modelo, projeto, { aplicar: false }) : publicarAtualizacao(modelo, projeto, config)
  console.log({
    'em-dia': `O método já está na versão mais nova (${r.para}).`,
    'ha-versao-nova': `Há versão nova: ${r.de} → ${r.para}.\n\n${r.mudancas}`,
    atualizado: `PR de atualização ${r.de} → ${r.para}: ${r.pr}`,
    recusado: `O PR da versão ${r.para} já foi fechado sem merge. Reabra-o no GitHub se mudou de ideia.`,
    alterado: 'A pasta metodo/ foi alterada dentro do projeto, e atualizar apagaria a mudança. Proponha a mudança ao modelo (metodo/atualizacao.md) ou desfaça-a.',
    'mais-novo': `O projeto está na versão ${r.de}, mais nova que a do modelo (${r.para}). Nada a fazer.`,
  }[r.situacao])
  if (r.situacao === 'alterado') process.exitCode = 1
} catch (erro) {
  console.error(erro.message)
  process.exitCode = 1
} finally {
  rmSync(temporaria, { recursive: true, force: true })
}
