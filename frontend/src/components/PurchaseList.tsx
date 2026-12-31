import { useState } from 'react'
import { formatPurchaseTotal } from '../services/purchase'
import { unitLabel, type Product } from '../types/product'
import type { Purchase, PurchaseInput } from '../types/purchase'
import type { Store } from '../types/store'
import { PurchaseFormFields, useDraftValidation, type PurchaseDraft } from './PurchaseFormFields'
import { Button, EmptyState, List, ListItem, LoadError, Message, Panel, type MessageTone } from './Visual'
import { PagedList } from './PagedList'
import { Pagination } from './Pagination'
import { purchaseLabel } from '../labels'
import { usePagination } from '../pagination'
import { navigateHash } from '../shoppingRoute'
import { useI18n } from '../i18n/I18nContext'
import { formatDate, formatDecimalText, formatMoney } from '../i18n/format'

export type Notice = { text: string; tone: MessageTone }
export type ItemNotice = Notice & { id: string }

/** Ações de edição e exclusão (Feature 020); a lista também é exibida sem elas. */
export type PurchaseActions = {
  products: Product[]
  stores: Store[]
  busy: boolean
  notice: Notice | null
  itemNotice: ItemNotice | null
  /** Devolve {@code true} quando o formulário deve fechar. */
  onSave: (id: string, input: PurchaseInput) => Promise<boolean>
  onDelete: (id: string) => Promise<void>
  onItemNotice: (notice: ItemNotice | null) => void
  onProductCreated?: (product: Product) => void
}

type Props = {
  purchases: Purchase[]; loading: boolean; error: string | null; actions?: PurchaseActions
  /** "Tentar de novo" do erro de carga; sessão vencida (`errorExpired`) mostra só a mensagem. */
  onRetry?: () => void; errorExpired?: boolean; retryBusy?: boolean
}

/**
 * Abre a edição com os itens da compra. Item cujo produto mudou de unidade desde o registro volta sem quantidade
 * e preço, que eram de outra unidade (Grill Q4).
 */
function editDraft(purchase: Purchase, products: Product[]): PurchaseDraft {
  return {
    date: purchase.date,
    storeId: purchase.store.id,
    items: purchase.items.map((item) => {
      const current = products.find((product) => product.id === item.product.id)
      if (current && current.unit !== item.product.unit) {
        return { productId: item.product.id, quantity: '', unitPrice: '', unitChangedTo: current.unit }
      }
      return { productId: item.product.id, quantity: item.quantity.replace('.', ','), unitPrice: item.unitPrice.replace('.', ',') }
    }),
  }
}

export function PurchaseList({ purchases, loading, error, actions, onRetry, errorExpired = false, retryBusy = false }: Props) {
  const { t } = useI18n()
  const [editing, setEditing] = useState<{ id: string; draft: PurchaseDraft } | null>(null)
  const [confirming, setConfirming] = useState<string | null>(null)
  const busy = actions?.busy ?? false
  const validation = useDraftValidation(actions?.stores ?? [], actions?.products ?? [])
  const pagination = usePagination<Purchase, HTMLHeadingElement>(purchases)
  // Compras abertas (US3): zeradas só na troca de página; compra nova tem id novo e entra recolhida.
  const [open, setOpen] = useState<{ page: number; ids: Set<string> }>({ page: pagination.page, ids: new Set() })
  let openIds = open.ids
  if (open.page !== pagination.page) {
    openIds = new Set()
    setOpen({ page: pagination.page, ids: openIds })
  }

  function toggle(id: string) {
    const ids = new Set(openIds)
    if (!ids.delete(id)) ids.add(id)
    setOpen({ page: pagination.page, ids })
  }

  async function save() {
    if (!actions || !editing || busy) return
    const input = validation.check(editing.draft)
    if (!input) {
      actions.onItemNotice(null)
      return
    }
    if (await actions.onSave(editing.id, input)) { setEditing(null); validation.reset() }
  }

  const isOpen = (id: string) => openIds.has(id) || editing?.id === id || confirming === id

  async function remove(id: string) {
    if (!actions || busy) return
    await actions.onDelete(id)
    setConfirming(null)
  }

  return (
    <Panel id="purchases">
      <div className="panel-heading"><h2 tabIndex={-1} ref={pagination.headingRef}>{t('purchase.title')}</h2></div>
      {actions?.notice && <Message tone={actions.notice.tone}>{actions.notice.text}</Message>}
      {loading ? <Message>{t('purchase.loading')}</Message> : (
        <>
          {error && (onRetry
            ? <LoadError message={error} onRetry={onRetry} busy={retryBusy} canRetry={!errorExpired} />
            : <Message tone="error">{error}</Message>)}
          {purchases.length === 0 ? !error && <EmptyState action={<Button type="button" onClick={() => navigateHash('#shopping-list/receipt')}>{t('empty.read_receipt')}</Button>}>{t('purchase.empty')}</EmptyState> : (
          <List>
            {pagination.pageItems.map((purchase) => (
              <ListItem key={purchase.id} className="catalog-item purchase-item">
                {actions && editing?.id === purchase.id ? (
                  <form className="form" ref={validation.form} noValidate aria-label={t('purchase.edit_aria', { label: purchaseLabel(purchase) })}
                    onSubmit={(event) => { event.preventDefault(); void save() }}>
                    <PurchaseFormFields editing draft={editing.draft} stores={actions.stores} products={actions.products}
                      busy={busy} errors={validation.errors} onProductCreated={actions.onProductCreated}
                      onChange={(draft) => { validation.change(editing.draft, draft); setEditing({ id: purchase.id, draft }) }} />
                    {purchase.receiptTotal !== null && (
                      <p className="receipt-total-note">{t('purchase.receipt_total', { value: formatPurchaseTotal(purchase.receiptTotal) })}</p>
                    )}
                    <div className="form-actions">
                      <Button type="submit" disabled={busy} aria-label={t('purchase.save_changes')}>{t('purchase.save')}</Button>
                      <Button type="button" variant="secondary" disabled={busy} aria-label={t('purchase.cancel_changes')}
                        onClick={() => { setEditing(null); validation.reset(); actions.onItemNotice(null) }}>{t('purchase.cancel')}</Button>
                    </div>
                  </form>
                ) : (
                  <>
                    <button type="button" className="purchase-summary" aria-expanded={isOpen(purchase.id)} aria-controls={`purchase-details-${purchase.id}`}
                      aria-label={t(isOpen(purchase.id) ? 'purchase.collapse' : 'purchase.expand', { date: formatDate(purchase.date), store: purchase.store.name })}
                      disabled={confirming === purchase.id}
                      onClick={() => toggle(purchase.id)}>
                      <strong>{formatDate(purchase.date)}</strong>
                      <span>{purchase.store.name}</span>
                      <strong>{formatPurchaseTotal(purchase.total)}</strong>
                    </button>
                    {isOpen(purchase.id) && <div className="purchase-details" id={`purchase-details-${purchase.id}`}>
                    <PagedList items={purchase.items} className="" render={(item) => (
                      <li key={`${purchase.id}-${purchase.items.indexOf(item)}`}>
                        {t('purchase.item_line', { name: item.product.name, quantity: formatDecimalText(item.quantity), unit: unitLabel(item.product.unit), price: formatMoney(Number(item.unitPrice)) })}
                      </li>
                    )} />
                    {actions && (confirming === purchase.id ? (
                      <div className="delete-confirmation">
                        <span>{t('purchase.delete_question')}</span>
                        <div className="item-actions">
                          <Button type="button" variant="danger" disabled={busy} aria-label={t('purchase.confirm_delete', { label: purchaseLabel(purchase) })}
                            onClick={() => void remove(purchase.id)}>{t('purchase.delete')}</Button>
                          <Button type="button" variant="secondary" disabled={busy} aria-label={t('purchase.keep_aria', { label: purchaseLabel(purchase) })}
                            onClick={() => setConfirming(null)}>{t('purchase.keep')}</Button>
                        </div>
                      </div>
                    ) : (
                      <div className="item-actions">
                        <Button type="button" variant="secondary" disabled={busy} aria-label={t('purchase.edit_aria', { label: purchaseLabel(purchase) })}
                          onClick={() => {
                            validation.reset(); setEditing({ id: purchase.id, draft: editDraft(purchase, actions.products) })
                            setConfirming(null)
                            actions.onItemNotice(null)
                          }}>{t('purchase.edit')}</Button>
                        <Button type="button" variant="danger" disabled={busy} aria-label={t('purchase.delete_aria', { label: purchaseLabel(purchase) })}
                          onClick={() => { setConfirming(purchase.id); setEditing(null); actions.onItemNotice(null) }}>{t('purchase.delete')}</Button>
                      </div>
                    ))}
                    </div>}
                  </>
                )}
                {actions?.itemNotice?.id === purchase.id && <Message tone={actions.itemNotice.tone}>{actions.itemNotice.text}</Message>}
              </ListItem>
            ))}
          </List>
          )}
          <Pagination pagination={pagination} />
        </>
      )}
    </Panel>
  )
}
