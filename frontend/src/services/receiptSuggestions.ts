import type { ProductCategory } from '../types/product'

/**
 * Sugestões da revisão do cupom (Feature 034): nome, palavras que contam, produtos parecidos e categoria.
 * Funções puras: importam só tipos, para os testes unitários rodarem sem navegador.
 */

const MAX_NAME = 50
const MAX_SIMILAR = 3
const SPACES = /[\s\u00a0\u2007\u202f\ufeff]+/gu
const DIGIT = /\p{N}/u

/** Grill Q2 e Q3: só a primeira letra maiúscula, palavras com número como no cupom, corte na última palavra inteira. */
export function suggestProductName(description: string): string {
  const words = description.replace(SPACES, ' ').trim().split(' ').filter((word) => word !== '')
    .map((word) => DIGIT.test(word) ? word : word.toLocaleLowerCase('pt-BR'))
  let name = ''
  for (const word of words) {
    const next = name === '' ? word : `${name} ${word}`
    if ([...next].length > MAX_NAME) break
    name = next
  }
  if (name === '' && words.length > 0) name = [...words[0]].slice(0, MAX_NAME).join('')
  const [first = '', ...rest] = [...name]
  return first.toLocaleUpperCase('pt-BR') + rest.join('')
}

/** Feature 036, Q6: mesma chave do backend (sem acentos, minúsculas, espaços unidos e aparados). */
export function nameKey(name: string): string {
  return name.normalize('NFD').replace(/\p{M}/gu, '').replace(SPACES, ' ').trim().toLowerCase()
}

/** Grill Q4: palavras sem acento, em maiúsculas, sem as que têm dígito ou menos de 3 caracteres. */
export function significantWords(text: string): Set<string> {
  const words = text.normalize('NFD').replace(/\p{M}/gu, '').toUpperCase().split(/[^\p{L}\p{N}]+/u)
  return new Set(words.filter((word) => [...word].length >= 3 && !DIGIT.test(word)))
}

export type SimilarCandidate = { ref: string; name: string; category: string; unit: string; kind: 'existing' | 'new' }

/** Grill Q4 e Q5: até 3 candidatos com palavras em comum, por pontuação, nome e existentes antes dos novos. */
export function similarProducts(description: string, candidates: SimilarCandidate[]): SimilarCandidate[] {
  const words = significantWords(description)
  return candidates
    .map((candidate) => ({
      candidate,
      score: [...significantWords(candidate.name)].filter((word) => words.has(word)).length,
    }))
    .filter((entry) => entry.score > 0)
    .sort((a, b) => b.score - a.score
      || a.candidate.name.localeCompare(b.candidate.name, 'pt-BR', { sensitivity: 'base' })
      || (a.candidate.kind === b.candidate.kind ? 0 : a.candidate.kind === 'existing' ? -1 : 1))
    .slice(0, MAX_SIMILAR)
    .map((entry) => entry.candidate)
}

type SuggestedCategory = Exclude<ProductCategory, 'other'>

/** Dicionário de categorias (Solutions): entradas com `*` casam por prefixo; as outras, só com a palavra inteira. */
export const categoryWords: Record<SuggestedCategory, readonly string[]> = {
  produce: ['BANANA', 'MACA', 'LARANJA', 'LIMAO', 'TOMATE', 'BATATA', 'CEBOLA', 'ALHO', 'ALFACE', 'CENOURA', 'MAMAO',
    'ABACAXI', 'UVA', 'MORANGO', 'MELANCIA', 'MELAO', 'ABOBRINHA', 'BROCOLIS', 'PIMENTAO', 'PEPINO', 'HORTIFRUTI'],
  meat_seafood: ['CARNE', 'FRANGO', 'BOVIN*', 'SUIN*', 'PATINHO', 'ACEM', 'ALCATRA', 'PICANHA', 'FRALDINHA', 'COXA',
    'SOBRECOXA', 'LINGUICA', 'BACON', 'PEIXE', 'TILAPIA', 'SALMAO', 'CAMARAO'],
  dairy_eggs_deli: ['LEITE', 'IOG*', 'QUEIJO', 'QJO', 'MUSSARELA', 'MUCARELA', 'REQUEIJAO', 'REQ', 'MANTEIGA',
    'MARGARINA', 'OVO', 'OVOS', 'PRESUNTO', 'APRESUNTADO', 'MORTADELA', 'SALAME', 'PERU'],
  bakery: ['PAO', 'PAES', 'BISNAGUINHA', 'BAGUETE', 'BOLO', 'TORRADA', 'CROISSANT'],
  pantry_staples: ['ARROZ', 'FEIJAO', 'MACARRAO', 'ESPAGUETE', 'FARINHA', 'FUBA', 'ACUCAR', 'OLEO', 'AZEITE', 'CAFE',
    'MOLHO', 'EXTRATO', 'MILHO', 'ERVILHA', 'ATUM', 'SARDINHA', 'AVEIA', 'VINAGRE'],
  beverages: ['AGUA', 'REFRIG*', 'REFRI', 'SUCO', 'CERV*', 'VINHO', 'ENERGETICO', 'ISOTONICO', 'CHA'],
  frozen: ['CONGEL*', 'CONG', 'SORVETE', 'PIZZA', 'LASANHA', 'NUGGETS', 'HAMBURGUER', 'POLPA'],
  snacks_sweets: ['BISC*', 'BOLACHA', 'CHOC*', 'SALGADINHO', 'CHIPS', 'BALA', 'PIRULITO', 'WAFER', 'AMENDOIM', 'PIPOCA'],
  cleaning: ['DETERG*', 'SABAO', 'AMAC*', 'DESINF*', 'SANITARIA', 'ALVEJANTE', 'ESPONJA', 'LIMPADOR', 'MULTIUSO', 'LIXO'],
  personal_care: ['SABONETE', 'SHAMPOO', 'XAMPU', 'CONDICIONADOR', 'DENTAL', 'ESCOVA', 'DESOD*', 'HIGIENICO',
    'ABSORVENTE', 'BARBEADOR'],
  baby: ['FRALDA', 'UMEDECIDO', 'PAPINHA', 'MAMADEIRA', 'CHUPETA'],
  pet: ['RACAO', 'PETISCO', 'CAES', 'GATOS'],
}

function matches(word: string, entry: string): boolean {
  return entry.endsWith('*') ? word.startsWith(entry.slice(0, -1)) : word === entry
}

/**
 * Grill Q1: a categoria do primeiro parecido existente que não é `other`; senão, a categoria com mais palavras
 * casadas no dicionário; empate ou nenhum acerto, `null`.
 */
export function suggestCategory(description: string, similar: SimilarCandidate[]): ProductCategory | null {
  const fromSimilar = similar.find((candidate) => candidate.kind === 'existing' && candidate.category !== 'other')
  if (fromSimilar) return fromSimilar.category as ProductCategory
  const words = [...significantWords(description)]
  let best: SuggestedCategory | null = null
  let bestScore = 0
  let tied = false
  for (const [category, entries] of Object.entries(categoryWords) as [SuggestedCategory, readonly string[]][]) {
    const score = words.filter((word) => entries.some((entry) => matches(word, entry))).length
    if (score > bestScore) {
      best = category
      bestScore = score
      tied = false
    } else if (score > 0 && score === bestScore) {
      tied = true
    }
  }
  return tied ? null : best
}
