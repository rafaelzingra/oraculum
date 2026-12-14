import { useState } from 'react'
import { formatPurchaseTotal } from '../services/purchase'
import type { Product } from '../types/product'
import type { Purchase, PurchaseInput } from '../types/purchase'
import type { Store } from '../types/store'
import { draftToInput, invalidPurchaseMessage, PurchaseFormFields, type PurchaseDraft } from './PurchaseFormFields'
import { Button, EmptyState, List, ListItem, Message, Panel, type MessageTone } from './Visual'
import { PagedList } from './PagedList'
import { Pagination } from './Pagination'
import { usePagination } from '../pagination'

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
}

type Props = { purchases: Purchase[]; loading: boolean; error: string | null; actions?: PurchaseActions }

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

export function PurchaseList({ purchases, loading, error, actions }: Props) {
  const [editing, setEditing] = useState<{ id: string; draft: PurchaseDraft } | null>(null)
  const [confirming, setConfirming] = useState<string | null>(null)
  const busy = actions?.busy ?? false
  const pagination = usePagination<Purchase, HTMLHeadingElement>(purchases)

  async function save() {
    if (!actions || !editing || busy) return
    const input = draftToInput(editing.draft, actions.stores, actions.products)
    if (!input) {
      actions.onItemNotice({ id: editing.id, text: invalidPurchaseMessage, tone: 'error' })
      return
    }
    if (await actions.onSave(editing.id, input)) setEditing(null)
  }

  async function remove(id: string) {
    if (!actions || busy) return
    await actions.onDelete(id)
    setConfirming(null)
  }

  return (
    <Panel id="purchases">
      <div className="panel-heading"><h2 tabIndex={-1} ref={pagination.headingRef}>Purchases</h2></div>
      {actions?.notice && <Message tone={actions.notice.tone}>{actions.notice.text}</Message>}
      {loading ? <Message>Loading purchases...</Message> : (
        <>
          {error && <Message tone="error">{error}</Message>}
          {purchases.length === 0 ? !error && <EmptyState>No purchases yet.</EmptyState> : (
          <List>
            {pagination.pageItems.map((purchase) => (
              <ListItem key={purchase.id} className="catalog-item purchase-item">
                {actions && editing?.id === purchase.id ? (
                  <form className="form" aria-label={`Edit purchase ${purchase.id}`}
                    onSubmit={(event) => { event.preventDefault(); void save() }}>
                    <PurchaseFormFields editing draft={editing.draft} stores={actions.stores} products={actions.products}
                      busy={busy} onChange={(draft) => setEditing({ id: purchase.id, draft })} />
                    <div className="form-actions">
                      <Button type="submit" disabled={busy} aria-label="Save purchase changes">Save</Button>
                      <Button type="button" variant="secondary" disabled={busy} aria-label="Cancel purchase changes"
                        onClick={() => { setEditing(null); actions.onItemNotice(null) }}>Cancel</Button>
                    </div>
                  </form>
                ) : (
                  <>
                    <div className="purchase-summary">
                      <strong>{purchase.date}</strong>
                      <span>{purchase.store.name}</span>
                      <span>{purchase.itemCount === 1 ? '1 item' : `${purchase.itemCount} items`}</span>
                      <strong>{formatPurchaseTotal(purchase.total)}</strong>
                    </div>
                    <span>{purchase.id}</span>
                    <span>{purchase.store.name} — {purchase.store.id}</span>
                    <PagedList items={purchase.items} className="" render={(item) => (
                      <li key={`${purchase.id}-${purchase.items.indexOf(item)}`}>
                        {item.product.name} — {item.quantity.replace('.', ',')} {item.product.unit}
                        {' — R$ '}{item.unitPrice.replace('.', ',')} / {item.product.unit}
                      </li>
                    )} />
                    {actions && (confirming === purchase.id ? (
                      <div className="delete-confirmation">
                        <span>Delete this purchase?</span>
                        <div className="item-actions">
                          <Button type="button" variant="danger" disabled={busy} aria-label={`Confirm delete purchase ${purchase.id}`}
                            onClick={() => void remove(purchase.id)}>Delete</Button>
                          <Button type="button" variant="secondary" disabled={busy} aria-label={`Keep purchase ${purchase.id}`}
                            onClick={() => setConfirming(null)}>Keep</Button>
                        </div>
                      </div>
                    ) : (
                      <div className="item-actions">
                        <Button type="button" variant="secondary" disabled={busy} aria-label={`Edit purchase ${purchase.id}`}
                          onClick={() => {
                            setEditing({ id: purchase.id, draft: editDraft(purchase, actions.products) })
                            setConfirming(null)
                            actions.onItemNotice(null)
                          }}>Edit</Button>
                        <Button type="button" variant="danger" disabled={busy} aria-label={`Delete purchase ${purchase.id}`}
                          onClick={() => { setConfirming(purchase.id); setEditing(null); actions.onItemNotice(null) }}>Delete</Button>
                      </div>
                    ))}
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
