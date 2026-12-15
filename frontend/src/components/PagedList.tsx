import type { ReactNode } from 'react'
import { usePagination } from '../pagination'
import { Pagination } from './Pagination'

type Props<T> = {
  items: readonly T[]
  /** Muda quando busca, filtro ou aba mudam; a lista volta à página 1. */
  resetKey?: string
  heading?: ReactNode
  /** Cada resultado é um elemento de lista (`li`). */
  render: (item: T) => ReactNode
  className?: string
  showTotal?: boolean
}

/** Lista com {@code Pagination} embutida, para blocos repetidos que não podem chamar o hook em laço. */
export function PagedList<T>({ items, resetKey = '', heading, render, className = 'list', showTotal = false }: Props<T>) {
  const pagination = usePagination<T, HTMLDivElement>(items, resetKey)
  return (
    <div className="paged-list" ref={pagination.headingRef} tabIndex={-1}>
      {heading}
      <ul className={className}>{pagination.pageItems.map(render)}</ul>
      <Pagination pagination={pagination} showTotal={showTotal} />
    </div>
  )
}
