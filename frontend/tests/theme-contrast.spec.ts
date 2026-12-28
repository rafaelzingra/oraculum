import { readFileSync } from 'node:fs'
import { expect, test } from '@playwright/test'

// Feature 046: contraste dos tokens de tokens.css nos dois temas (sem dependência nova).
const css = readFileSync(new URL('../src/styles/tokens.css', import.meta.url), 'utf8')

function block(selector: string): Record<string, string> {
  const start = css.indexOf(`${selector} {`)
  const body = css.slice(start, css.indexOf('}', start))
  const tokens: Record<string, string> = {}
  for (const [, name, value] of body.matchAll(/(--[\w-]+):\s*([^;]+);/g)) tokens[name] = value.trim()
  return tokens
}

const light = block(':root')
const dark = { ...light, ...block(':root[data-theme="dark"]') }

function resolve(tokens: Record<string, string>, name: string): string {
  const value = tokens[name]
  const ref = value.match(/^var\((--[\w-]+)\)$/)
  return ref ? resolve(tokens, ref[1]) : value
}

function rgb(hex: string): [number, number, number] {
  let h = hex.replace('#', '')
  if (h.length === 3) h = [...h].map((c) => c + c).join('')
  return [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16)) as [number, number, number]
}

function luminance(hex: string): number {
  const [r, g, b] = rgb(hex).map((v) => {
    const c = v / 255
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4
  })
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}

function ratio(tokens: Record<string, string>, a: string, b: string): number {
  const [x, y] = [luminance(resolve(tokens, a)), luminance(resolve(tokens, b))]
  return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05)
}

const textPairs: [string, string][] = [
  ['--color-text', '--color-background'],
  ['--color-text', '--color-surface'],
  ['--color-muted', '--color-surface'],
  ['--color-muted', '--color-background'],
  ['--color-success-ink', '--color-success-bg'],
  ['--color-warning-ink', '--color-warning-bg'],
  ['--color-error-ink', '--color-error-bg'],
  ['--color-primary-ink', '--color-surface'],
  ['--color-primary-ink', '--color-primary-soft'],
  ['--color-on-primary', '--color-primary-dark'],
  ['--color-neutral', '--color-neutral-bg'],
  ['--color-success-ink', '--color-surface'],
  ['--color-error-ink', '--color-surface'],
  // Feature 053: fundo aconchegante e pastéis com o texto de cada um.
  ['--color-text', '--bg-cozy'],
  ['--color-muted', '--bg-cozy'],
  ['--color-primary-ink', '--bg-cozy'],
  ...['lilac', 'mint', 'peach', 'yellow', 'pink', 'blue'].map((tone): [string, string] => [`--pastel-${tone}-ink`, `--pastel-${tone}`]),
  ['--color-text', '--pastel-lilac'],
  // Feature 083: texto de exemplo dos campos e tinta sobre o lilás (hora, vencimento).
  ['--color-placeholder', '--color-surface'],
  ['--color-placeholder', '--color-background'],
  ['--color-primary-ink', '--pastel-lilac'],
]
const graphicPairs: [string, string][] = [
  ['--color-primary', '--color-surface'],
  ['--color-accent', '--color-surface'],
  ['--color-focus', '--color-surface'],
]
// Exceção registrada na Spec e no Solutions: no claro, `secondary` e `input-border` mantêm as cores atuais
// (sem mudança visual), então só entram no teste do escuro.
const darkOnlyGraphicPairs: [string, string][] = [
  ['--color-secondary', '--color-surface'],
  ['--color-input-border', '--color-surface'],
]

for (const [name, tokens] of [['light', light], ['dark', dark]] as const) {
  test.describe(`contrast of the ${name} theme`, () => {
    for (const [fg, bg] of textPairs) {
      test(`${fg} on ${bg} is at least 4.5:1`, () => {
        expect(ratio(tokens, fg, bg)).toBeGreaterThanOrEqual(4.5)
      })
    }
    for (const [fg, bg] of name === 'dark' ? [...graphicPairs, ...darkOnlyGraphicPairs] : graphicPairs) {
      test(`${fg} on ${bg} is at least 3:1`, () => {
        expect(ratio(tokens, fg, bg)).toBeGreaterThanOrEqual(3)
      })
    }
  })
}
