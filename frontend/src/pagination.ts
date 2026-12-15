import { useEffect, useRef, useState, type RefObject } from 'react'

/** Itens por página em todas as listas longas (Feature 039, Q1). */
export const PAGE_SIZE = 20

/** Número de páginas; nunca menos que 1, para a barra não mostrar "Page 0 of 0". */
export function pageCountOf(total: number): number {
  return Math.max(1, Math.ceil(total / PAGE_SIZE))
}

/** Mantém a página entre 1 e a última; usado quando a lista encolhe (exclusão, filtro). */
export function clampPage(page: number, total: number): number {
  return Math.min(Math.max(1, page), pageCountOf(total))
}

/** Itens da página {@code page} (1 a N). */
export function slicePage<T>(items: readonly T[], page: number): T[] {
  const current = clampPage(page, items.length)
  return items.slice((current - 1) * PAGE_SIZE, current * PAGE_SIZE)
}

function fold(text: string): string {
  return text.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim()
}

/** Busca sem acento nem diferença de maiúscula; consulta vazia casa tudo (Q5). */
export function matchesQuery(text: string, query: string): boolean {
  return fold(text).includes(fold(query))
}

export type Pagination<T, E extends HTMLElement = HTMLElement> = {
  pageItems: T[]
  page: number
  pageCount: number
  total: number
  setPage: (page: number) => void
  headingRef: RefObject<E | null>
}

/**
 * Estado de página de uma lista. Volta à 1 quando {@code resetKey} muda e se ajusta quando a lista encolhe;
 * criar, editar, excluir e marcar não mudam a chave, então a página se mantém.
 */
export function usePagination<T, E extends HTMLElement = HTMLElement>(items: readonly T[], resetKey = ''): Pagination<T, E> {
  const [state, setState] = useState({ page: 1, key: resetKey })
  const headingRef = useRef<E | null>(null)
  const focusPending = useRef(false)
  const total = items.length
  let page = state.page
  if (state.key !== resetKey) {
    page = 1
    setState({ page: 1, key: resetKey })
  } else if (clampPage(page, total) !== page) {
    page = clampPage(page, total)
    setState({ page, key: resetKey })
  }

  useEffect(() => {
    if (!focusPending.current) return
    focusPending.current = false
    headingRef.current?.focus()
    headingRef.current?.scrollIntoView({ block: 'start' })
  }, [page])

  function setPage(next: number) {
    focusPending.current = true
    setState({ page: clampPage(next, total), key: resetKey })
  }

  return { pageItems: slicePage(items, page), page, pageCount: pageCountOf(total), total, setPage, headingRef }
}
