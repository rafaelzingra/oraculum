import { useEffect, useRef, useState } from 'react'
import { createPurchase, deletePurchase, listPurchases, sortPurchases, updatePurchase } from '../services/purchase'
import { listStores } from '../services/store'
import type { Product } from '../types/product'
import type { Purchase, PurchaseInput } from '../types/purchase'
import type { Store } from '../types/store'
import { Button, Message, Panel } from './Visual'
import { blankItem, draftToInput, invalidPurchaseMessage, PurchaseFormFields, type PurchaseDraft } from './PurchaseFormFields'
import { PurchaseList, type ItemNotice, type Notice } from './PurchaseList'
import { ReceiptImport } from './ReceiptImport'
import { navigateHash } from '../shoppingRoute'

const blankDraft = (): PurchaseDraft => ({ date: '', storeId: '', items: [blankItem()] })

export function PurchaseRegistration({ section, catalogProducts: products, catalogState, onCatalogChanged, onListChanged }: {
  /** Feature 038: cada seção do menu mostra só o seu bloco. */
  section: 'receipt' | 'manual' | 'history'
  catalogProducts: Product[]
  catalogState: { loading: boolean; error: string | null }
  onCatalogChanged?: () => void
  /** Criar compra encerra o ciclo da lista de compras (Feature 025): quem exibe a lista deve recarregá-la. */
  onListChanged?: () => void
}) {
  const [stores, setStores] = useState<Store[]>([])
  const [purchases, setPurchases] = useState<Purchase[]>([])
  const [draft, setDraft] = useState<PurchaseDraft>(blankDraft)
  const [notice, setNotice] = useState<Notice | null>(null)
  const [listNotice, setListNotice] = useState<Notice | null>(null)
  const [itemNotice, setItemNotice] = useState<ItemNotice | null>(null)
  const [dependencyError, setDependencyError] = useState<string | null>(null)
  const [purchaseError, setPurchaseError] = useState<string | null>(null)
  const [loading, setLoading] = useState(true)
  const [busy, setBusy] = useState(true)
  const [uncertain, setUncertain] = useState(false)
  const pending = useRef(true)
  const active = useRef(false)
  const initial = useRef<Promise<[Awaited<ReturnType<typeof listStores>>, Awaited<ReturnType<typeof listPurchases>>]> | null>(null)

  useEffect(() => {
    active.current = true
    if (!initial.current) initial.current = Promise.all([listStores(), listPurchases()])
    void initial.current.then(([storeResult, purchaseResult]) => {
      if (!active.current) return
      if (storeResult.ok) setStores(storeResult.stores)
      else setDependencyError(storeResult.message)
      if (purchaseResult.ok) setPurchases(purchaseResult.purchases)
      else setPurchaseError(purchaseResult.message)
      pending.current = false
      setLoading(false)
      setBusy(false)
    })
    return () => { active.current = false }
  }, [])

  function resetForm() {
    setDraft(blankDraft())
  }

  /** Uma ação por vez na tela, contra clique duplo (Spec, Interface). */
  async function exclusive<T>(action: () => Promise<T>, fallback: T): Promise<T> {
    if (pending.current) return fallback
    pending.current = true
    setBusy(true)
    try {
      return await action()
    } finally {
      pending.current = false
      if (active.current) setBusy(false)
    }
  }

  async function reload() {
    const current = await listPurchases()
    if (!active.current) return
    if (current.ok) {
      setPurchases(current.purchases)
      setPurchaseError(null)
    } else {
      setPurchaseError(current.authExpired ? 'Current state is unknown. Please sign in again.' : 'Current state is unknown.')
    }
  }

  async function submit() {
    if (pending.current) return
    const input = draftToInput(draft, stores, products)
    if (!input) {
      setNotice({ text: invalidPurchaseMessage, tone: 'error' })
      return
    }
    await exclusive(async () => {
      setNotice(null)
      const result = await createPurchase(input, products, stores)
      if (!active.current) return
      setNotice({
        text: result.outcome === 'rejected' ? `Purchase was not created. ${result.message}` : result.message,
        tone: result.outcome === 'success' ? 'success' : 'error',
      })
      if (result.outcome === 'success') {
        setPurchases((current) => sortPurchases([...current, result.value]))
        resetForm()
        onListChanged?.()
      } else if (result.outcome === 'unknown') {
        setUncertain(true)
        await reload()
        onListChanged?.()
      }
    }, undefined)
  }

  /** US2: resultado conforme o "Resultado do Registro" da 014 (Solutions, Frontend). */
  const save = (id: string, input: PurchaseInput) => exclusive(async () => {
    setListNotice(null)
    const result = await updatePurchase(id, input, products, stores)
    if (!active.current) return true
    if (result.outcome === 'success') {
      setPurchases((current) => sortPurchases(current.map((purchase) => purchase.id === id ? result.value : purchase)))
      setItemNotice({ id, text: 'Purchase updated.', tone: 'success' })
      return true
    }
    if (result.outcome === 'rejected') {
      setItemNotice({ id, text: `Purchase was not changed. ${result.message}`, tone: 'error' })
      return false
    }
    setItemNotice(null)
    setListNotice(result.outcome === 'missing'
      ? { text: 'This purchase no longer exists.', tone: 'error' }
      : { text: result.authExpired ? 'Outcome unknown. Please sign in again.' : 'Outcome unknown.', tone: 'error' })
    await reload()
    return true
  }, false)

  /** US3: exclusão confirmada no item; sem comprovação, recarrega em vez de afirmar o resultado. */
  const remove = (id: string) => exclusive(async () => {
    setListNotice(null)
    const result = await deletePurchase(id)
    if (!active.current) return
    setItemNotice(null)
    if (result.outcome === 'success') {
      setPurchases((current) => current.filter((purchase) => purchase.id !== id))
      setListNotice({ text: 'Purchase deleted.', tone: 'success' })
    } else if (result.outcome === 'rejected') {
      setItemNotice({ id, text: `Purchase was not deleted. ${result.message}`, tone: 'error' })
    } else {
      setListNotice(result.outcome === 'missing'
        ? { text: 'This purchase no longer exists.', tone: 'error' }
        : { text: result.authExpired ? 'Outcome unknown. Please sign in again.' : 'Outcome unknown.', tone: 'error' })
      await reload()
    }
  }, undefined)

  const ready = !loading && !catalogState.loading && !dependencyError && !catalogState.error

  if (section === 'receipt') {
    if (!ready) {
      return (
        <Panel>
          <div className="panel-heading"><h2>Import receipt</h2></div>
          {(loading || catalogState.loading) && !dependencyError && !catalogState.error && <Message>Loading...</Message>}
          {dependencyError && <Message tone="error">{dependencyError}</Message>}
          {catalogState.error && <Message tone="error">Purchase product selection unavailable. See Products for details.</Message>}
        </Panel>
      )
    }
    return (
      <ReceiptImport products={products} stores={stores} onManual={() => navigateHash('#shopping-list/manual')}
          onUncertain={() => void reload().then(() => onListChanged?.())}
          onImported={(purchase, created) => {
            setPurchases((current) => sortPurchases([...current, purchase]))
            if (created.store) setStores((current) => [...current, purchase.store])
            if (created.products) onCatalogChanged?.()
            onListChanged?.()
          }} />
    )
  }

  if (section === 'history') {
    return (
      <PurchaseList purchases={purchases} loading={loading} error={purchaseError}
        actions={ready ? { products, stores, busy, notice: listNotice, itemNotice, onSave: save, onDelete: remove,
          onItemNotice: setItemNotice } : undefined} />
    )
  }

  return (
    <Panel id="register-purchase">
      <div className="panel-heading"><h2>Register purchase</h2></div>
      {dependencyError && <Message tone="error">{dependencyError}</Message>}
      {catalogState.error && <Message tone="error">Purchase product selection unavailable. See Products for details.</Message>}
      {ready && products.length === 0 && <Message>Add a product before registering a purchase.</Message>}
      {!loading && !dependencyError && stores.length === 0 && <Message>Add a store before registering a purchase.</Message>}
      <form className="form" onSubmit={(event) => { event.preventDefault(); void submit() }}>
        <PurchaseFormFields draft={draft} onChange={setDraft} stores={stores} products={products} busy={busy} />
        {uncertain && <Message tone="warning">Another submission may create an additional purchase; the previous outcome remains unknown.</Message>}
        <div className="form-actions">
          <Button type="submit" disabled={busy || catalogState.loading || !!catalogState.error || !!dependencyError || products.length === 0 || stores.length === 0}>Register purchase</Button>
          <Button type="button" variant="secondary" disabled={busy} onClick={resetForm}>Cancel purchase</Button>
        </div>
      </form>
      {notice && <Message tone={notice.tone}>{notice.text}</Message>}
    </Panel>
  )
}
