/** Busca local de produtos (Feature 075): normalizada, por qualquer palavra, no máximo `limit` resultados. */
export type SearchOption = {
  value: string
  name: string
  category?: string
  unit?: string
  tag?: 'new' | 'in_list' | 'in_list_done'
}

export type IndexedOption = { option: SearchOption; key: string; words: string[] }

export function normalize(text: string): string {
  return text.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().replace(/\s+/g, ' ').trim()
}

export function buildIndex(options: SearchOption[]): IndexedOption[] {
  return options.map((option) => {
    const key = normalize(option.name)
    return { option, key, words: key.split(' ') }
  })
}

const indexes = new WeakMap<SearchOption[], IndexedOption[]>()

/** Índice por lista de opções, criado só na primeira busca (o cupom tem uma caixa por linha e uma única lista). */
export function indexFor(options: SearchOption[]): IndexedOption[] {
  let index = indexes.get(options)
  if (!index) {
    index = buildIndex(options)
    indexes.set(options, index)
  }
  return index
}

export function searchProducts(index: IndexedOption[], query: string, limit = 8): { results: SearchOption[]; hasMore: boolean } {
  const text = normalize(query)
  if (text === '') return { results: [], hasMore: false }
  const terms = text.split(' ')
  const starts: IndexedOption[] = []
  const rest: IndexedOption[] = []
  for (const entry of index) {
    const matches = terms.every((term) => entry.words.some((word) => word.startsWith(term)) || entry.key.includes(term))
    if (!matches) continue
    if (entry.key.startsWith(text)) starts.push(entry)
    else rest.push(entry)
  }
  const byName = (a: IndexedOption, b: IndexedOption) => a.option.name.localeCompare(b.option.name, 'pt-BR', { sensitivity: 'base' })
  const ordered = [...starts.sort(byName), ...rest.sort(byName)]
  return { results: ordered.slice(0, limit).map((entry) => entry.option), hasMore: ordered.length > limit }
}
