import { useEffect, useRef, useState } from 'react'
import { ProductCatalog } from './ProductCatalog'
import { listProducts } from '../services/product'
import { useLanguageChange } from '../i18n/useLanguageChange'
import { translate } from '../i18n/translate'
import type { Product } from '../types/product'

type ProductsTabProps = {
  products: Product[]
  onProductsChange: (products: Product[]) => void
}

/** Feature 069: catálogo de produtos como aba de Configurações; carrega ao montar e relê na troca de idioma com erro. */
export function ProductsTab({ products, onProductsChange }: ProductsTabProps) {
  const [state, setState] = useState<{ loading: boolean; error: string | null; expired?: boolean }>({ loading: true, error: null })
  const initialRequest = useRef<ReturnType<typeof listProducts> | null>(null)

  useEffect(() => {
    let active = true
    if (!initialRequest.current) initialRequest.current = listProducts()
    void initialRequest.current.then((result) => {
      if (!active) return
      if (result.ok) onProductsChange(result.products)
      setState({ loading: false, error: result.ok ? null : result.message, expired: !result.ok && result.authExpired === true })
    })
    return () => { active = false }
  }, [onProductsChange])

  useLanguageChange(() => {
    if (state.error) void reload()
  })

  async function reload() {
    const result = await listProducts()
    if (result.ok) {
      onProductsChange(result.products)
      setState({ loading: false, error: null })
    } else {
      setState({ loading: false, error: translate(result.authExpired ? 'app.state_unknown_sign_in' : 'app.state_unknown'), expired: result.authExpired === true })
    }
  }

  return (
    <ProductCatalog products={products} loading={state.loading} loadError={state.error} loadExpired={state.expired}
      onProductsChange={onProductsChange}
      onLoadStateChange={(next) => setState({ loading: next.loading, error: next.error, expired: next.expired })} />
  )
}
