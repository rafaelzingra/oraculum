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
      <Button type="button" variant="secondary" disabled={page <= 1} aria-label={t('pagination.previous')} onClick={() => setPage(page - 1)}>
        <span aria-hidden="true" className="pagination-arrow">‹</span>
        <span className="pagination-text">{t('pagination.previous')}</span>
      </Button>
      <div className="pagination-center">
        <span role="status">
          <span className="pagination-page-long">{t('pagination.page', { page, count: pageCount })}</span>
          <span aria-hidden="true" className="pagination-page-short">{t('pagination.page_short', { page, count: pageCount })}</span>
        </span>
        <span className="pagination-total">{totalText}</span>
      </div>
      <Button type="button" variant="secondary" disabled={page >= pageCount} aria-label={t('pagination.next')} onClick={() => setPage(page + 1)}>
        <span aria-hidden="true" className="pagination-arrow">›</span>
        <span className="pagination-text">{t('pagination.next')}</span>
      </Button>
    </nav>
  )
}
