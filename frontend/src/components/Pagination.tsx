import type { Pagination as PaginationState } from '../pagination'
import { Button } from './Visual'

type Props = {
  pagination: Pick<PaginationState<unknown>, 'page' | 'pageCount' | 'total' | 'setPage'>
  /** Com uma página só, o total aparece apenas quando há busca ou filtro ativos. */
  showTotal?: boolean
}

/** Controle único de páginas das listas longas (Feature 039, Q1). */
export function Pagination({ pagination, showTotal = false }: Props) {
  const { page, pageCount, total, setPage } = pagination
  const totalText = `${total} ${total === 1 ? 'item' : 'items'}`
  if (pageCount <= 1) return showTotal ? <p className="pagination-total">{totalText}</p> : null
  return (
    <nav className="pagination" aria-label="Pagination">
      <Button type="button" variant="secondary" disabled={page <= 1} onClick={() => setPage(page - 1)}>Previous page</Button>
      <span role="status">Page {page} of {pageCount}</span>
      <Button type="button" variant="secondary" disabled={page >= pageCount} onClick={() => setPage(page + 1)}>Next page</Button>
      <span className="pagination-total">{totalText}</span>
    </nav>
  )
}
