import type { Pagination as PaginationState } from '../pagination'
import { Button } from './Visual'
import { useI18n } from '../i18n/I18nContext'

type Props = {
  pagination: Pick<PaginationState<unknown>, 'page' | 'pageCount' | 'total' | 'setPage'>
  /** Com uma página só, o total aparece apenas quando há busca ou filtro ativos. */
  showTotal?: boolean
}

/** Controle único de páginas das listas longas (Feature 039, Q1). */
export function Pagination({ pagination, showTotal = false }: Props) {
  const { t } = useI18n()
  const { page, pageCount, total, setPage } = pagination
  const totalText = t(total === 1 ? 'pagination.item_one' : 'pagination.item_other', { count: total })
  if (pageCount <= 1) return showTotal ? <p className="pagination-total">{totalText}</p> : null
  return (
    <nav className="pagination" aria-label={t('pagination.label')}>
      <Button type="button" variant="secondary" disabled={page <= 1} onClick={() => setPage(page - 1)}>{t('pagination.previous')}</Button>
      <span role="status">{t('pagination.page', { page, count: pageCount })}</span>
      <Button type="button" variant="secondary" disabled={page >= pageCount} onClick={() => setPage(page + 1)}>{t('pagination.next')}</Button>
      <span className="pagination-total">{totalText}</span>
    </nav>
  )
}
