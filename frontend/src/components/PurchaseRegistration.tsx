import { useEffect, useRef, useState } from 'react'
import { createPurchase, deletePurchase, listPurchases, sortPurchases, updatePurchase } from '../services/purchase'
import { listStores } from '../services/store'
import type { Product } from '../types/product'
import type { Purchase, PurchaseInput } from '../types/purchase'
import type { Store } from '../types/store'
import { Button, LoadError, Message, Panel } from './Visual'
import { blankItem, PurchaseFormFields, useDraftValidation, type PurchaseDraft } from './PurchaseFormFields'
import { PurchaseList, type ItemNotice, type Notice } from './PurchaseList'
import { ReceiptImport } from './ReceiptImport'
import { dayKey } from '../services/calendarDates'
import { navigateHash } from '../shoppingRoute'
import { useI18n } from '../i18n/I18nContext'
import { useLanguageChange } from '../i18n/useLanguageChange'
import { translate } from '../i18n/translate'

const blankDraft = (): PurchaseDraft => ({ date: dayKey(new Date()), storeId: '', items: [blankItem()] })

export function PurchaseRegistration({ section, catalogProducts: products, catalogState, onCatalogChanged, onCatalogRetry, onListChanged, onProductCreated }: {
  /** Feature 038: cada seção do menu mostra só o seu bloco. */
  section: 'receipt' | 'manual' | 'history'
  catalogProducts: Product[]
  catalogState: { loading: boolean; error: string | null; expired?: boolean }
  onCatalogChanged?: () => void
  /** "Tentar de novo" do catálogo: limpa o erro e mostra a carga em andamento enquanto relê. */
  onCatalogRetry?: () => void
  /** Criar compra encerra o ciclo da lista de compras (Feature 025): quem exibe a lista deve recarregá-la. */
  onListChanged?: () => void
  /** Feature 088: produto criado pelo nome no formulário; o catálogo da tela passa a tê-lo. */
  onProductCreated?: (product: Product) => void
}) {
  const { t } = useI18n()
  const [stores, setStores] = useState<Store[]>([])
  const [purchases, setPurchases] = useState<Purchase[]>([])
  const [draft, setDraft] = useState<PurchaseDraft>(blankDraft)
  const validation = useDraftValidation(stores, products)
  const [notice, setNotice] = useState<Notice | null>(null)
  const [listNotice, setListNotice] = useState<Notice | null>(null)
  const [itemNotice, setItemNotice] = useState<ItemNotice | null>(null)
  const [dependencyError, setDependencyError] = useState<string | null>(null)
  const [purchaseError, setPurchaseError] = useState<string | null>(null)
  const [dependencyExpired, setDependencyExpired] = useState(false)
  const [purchaseExpired, setPurchaseExpired] = useState(false)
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
      else { setDependencyError(storeResult.message); setDependencyExpired(storeResult.authExpired === true) }
      if (purchaseResult.ok) setPurchases(purchaseResult.purchases)
      else { setPurchaseError(purchaseResult.message); setPurchaseExpired(purchaseResult.authExpired === true) }
      pending.current = false
      setLoading(false)
      setBusy(false)
    })
    return () => { active.current = false }
  }, [])

  // Feature 075, Q8: o atalho "Cadastrar em Produtos" abre outra aba; ao voltar, recarrega o catálogo (o rascunho fica).
  useEffect(() => {
    // No cupom uma recarga que falhe desmontaria as linhas em revisão (catalogState.error); só registro e edição escutam.
    if (!onCatalogChanged || section === 'receipt') return undefined
    const onVisible = () => { if (document.visibilityState === 'visible') onCatalogChanged() }
    document.addEventListener('visibilitychange', onVisible)
    return () => document.removeEventListener('visibilitychange', onVisible)
  }, [onCatalogChanged, section])

  // Troca de idioma: avisos em estado voltam no idioma antigo; limpa e relê só o que falhou.
  useLanguageChange(() => {
    setNotice(null)
    setListNotice(null)
    setItemNotice(null)
    if (dependencyError) void reloadStores()
    if (purchaseError) void reloadPurchases()
  })

  /** "Tentar de novo" das lojas: repete só a leitura das lojas. */
  async function reloadStores() {
    setDependencyError(null)
    setDependencyExpired(false)
    const result = await listStores()
    if (!active.current) return
    if (result.ok) setStores(result.stores)
    else { setDependencyError(result.message); setDependencyExpired(result.authExpired === true) }
  }

  /** "Tentar de novo" das compras: repete só a leitura das compras. */
  async function reloadPurchases() {
    setPurchaseError(null)
    setPurchaseExpired(false)
    const result = await listPurchases()
    if (!active.current) return
    if (result.ok) setPurchases(result.purchases)
    else { setPurchaseError(result.message); setPurchaseExpired(result.authExpired === true) }
  }

  function resetForm() {
    setDraft(blankDraft())
    validation.reset()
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
      setPurchaseError(translate(current.authExpired ? 'app.state_unknown_sign_in' : 'app.state_unknown'))
      setPurchaseExpired(current.authExpired === true)
    }
  }

  async function submit() {
    if (pending.current) return
    const input = validation.check(draft)
    if (!input) {
      setNotice(null)
      return
    }
    await exclusive(async () => {
      setNotice(null)
      const result = await createPurchase(input, products, stores)
      if (!active.current) return
      setNotice({
        text: result.outcome === 'rejected' ? translate('purchase.not_created', { message: result.message }) : result.message,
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
      setItemNotice({ id, text: translate('purchase.updated'), tone: 'success' })
      return true
    }
    if (result.outcome === 'rejected') {
      setItemNotice({ id, text: translate('purchase.not_changed', { message: result.message }), tone: 'error' })
      return false
    }
    setItemNotice(null)
    setListNotice(result.outcome === 'missing'
      ? { text: translate('purchase.gone'), tone: 'error' }
      : { text: translate(result.authExpired ? 'mutation.unknown_sign_in' : 'mutation.unknown'), tone: 'error' })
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
      setListNotice({ text: translate('purchase.deleted'), tone: 'success' })
    } else if (result.outcome === 'rejected') {
      setItemNotice({ id, text: translate('purchase.not_deleted', { message: result.message }), tone: 'error' })
    } else {
      setListNotice(result.outcome === 'missing'
        ? { text: translate('purchase.gone'), tone: 'error' }
        : { text: translate(result.authExpired ? 'mutation.unknown_sign_in' : 'mutation.unknown'), tone: 'error' })
      await reload()
    }
  }, undefined)

  const ready = !loading && !catalogState.loading && !dependencyError && !catalogState.error

  if (section === 'receipt') {
    if (!ready) {
      return (
        <Panel>
          <div className="panel-heading"><h2>{t('purchase.import_title')}</h2></div>
          {(loading || catalogState.loading) && !dependencyError && !catalogState.error && <Message>{t('purchase.loading_short')}</Message>}
          {dependencyError && <LoadError message={dependencyError} busy={busy} canRetry={!dependencyExpired} onRetry={() => void exclusive(reloadStores, undefined)} />}
          {catalogState.error && <LoadError message={t('purchase.selection_unavailable')} canRetry={!catalogState.expired} onRetry={() => (onCatalogRetry ?? onCatalogChanged)?.()} />}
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
      <PurchaseList purchases={purchases} loading={loading} error={purchaseError} errorExpired={purchaseExpired} retryBusy={busy}
        onRetry={() => void exclusive(reloadPurchases, undefined)}
        actions={ready ? { products, stores, busy, notice: listNotice, itemNotice, onSave: save, onDelete: remove,
          onItemNotice: setItemNotice, onProductCreated } : undefined} />
    )
  }

  return (
    <Panel id="register-purchase">
      <div className="panel-heading"><h2>{t('purchase.register_title')}</h2></div>
      {dependencyError && <LoadError message={dependencyError} busy={busy} canRetry={!dependencyExpired} onRetry={() => void exclusive(reloadStores, undefined)} />}
      {catalogState.error && <LoadError message={t('purchase.selection_unavailable')} canRetry={!catalogState.expired} onRetry={() => (onCatalogRetry ?? onCatalogChanged)?.()} />}
      {ready && products.length === 0 && <Message>{t('purchase.need_product')}</Message>}
      {!loading && !dependencyError && stores.length === 0 && <Message>{t('purchase.need_store')}</Message>}
      <form className="form" ref={validation.form} noValidate onSubmit={(event) => { event.preventDefault(); void submit() }}>
        <PurchaseFormFields draft={draft} onChange={(next) => { validation.change(draft, next); setDraft(next) }} stores={stores} products={products}
          busy={busy} errors={validation.errors} onProductCreated={onProductCreated} />
        {uncertain && <Message tone="warning">{t('purchase.uncertain')}</Message>}
        <div className="form-actions">
          <Button type="submit" disabled={busy || catalogState.loading || !!catalogState.error || !!dependencyError || products.length === 0 || stores.length === 0}>{t('purchase.register_title')}</Button>
          <Button type="button" variant="secondary" disabled={busy} onClick={resetForm}>{t('purchase.cancel_form')}</Button>
        </div>
      </form>
      {notice && <Message tone={notice.tone}>{notice.text}</Message>}
    </Panel>
  )
}
