import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { expect, test } from '@playwright/test'

// Feature 044: todo texto visível sai de um dicionário (src/i18n). Este teste procura literais soltos.
const src = join(process.cwd(), 'src')

// Literais aceitos fora dos dicionários: marca, créditos de terceiros e valores que não são tradução.
const allowed = new Set(['Oraculum', 'Open Food Facts', 'CC BY-SA', 'PT', 'EN', 'R$', '×', '—', '·', '/'])

function files(dir: string, filter: (name: string) => boolean): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const path = join(dir, entry.name)
    if (entry.isDirectory()) return entry.name === 'i18n' ? [] : files(path, filter)
    return filter(entry.name) ? [path] : []
  })
}

// Genéricos, comparações e comentários de TypeScript também casam com ">texto<"; não são texto de tela.
function isCode(text: string): boolean {
  return /[():;&|]|=>|\w\.\w|^[,=?]|^Promise$/.test(text)
}

function hasWords(text: string): boolean {
  return /[A-Za-zÀ-ÿ]{2,}/.test(text) && !allowed.has(text.trim())
}

test('no visible text literal outside the dictionaries', () => {
  const found: string[] = []
  for (const path of files(src, (name) => name.endsWith('.tsx'))) {
    const code = readFileSync(path, 'utf8')
    // Texto solto entre tags, como <p>Salvar</p>.
    for (const match of code.matchAll(/>([^<>{}=]*)</g)) {
      const text = match[1].replace(/\s+/g, ' ').trim()
      if (text && hasWords(text) && !isCode(text)) found.push(`${path}: "${text}"`)
    }
    // Atributos lidos por leitor de tela ou mostrados ao usuário.
    for (const match of code.matchAll(/\b(aria-label|aria-description|placeholder|title|alt)="([^"]+)"/g)) {
      if (hasWords(match[2])) found.push(`${path}: ${match[1]}="${match[2]}"`)
    }
  }
  // Serviços montam mensagens para a tela: texto em propriedade de mensagem ou retorno direto.
  for (const path of files(join(src, 'services'), (name) => name.endsWith('.ts'))) {
    const code = readFileSync(path, 'utf8')
    for (const match of code.matchAll(/\b(text|message|error|label|title|description):\s*(['"`])([^'"`$]*[A-Za-zÀ-ÿ]{2,}[^'"`]*)\2/g)) {
      if (!allowed.has(match[3])) found.push(`${path}: ${match[1]}: "${match[3]}"`)
    }
  }
  expect(found, 'literais visíveis fora de src/i18n').toEqual([])
})
