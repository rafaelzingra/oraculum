import type { Product } from './product'

export type MatchSource = 'description' | 'gtin' | 'similarity' | 'ai'

/** Nome genérico e categoria sugeridos pela IA para item sem produto (Feature 037). */
export type AiSuggestion = { name: string; category: string | null }

export type ReceiptDraftItem = {
  description: string
  quantity: string
  unit: string
  unitPrice: string
  suggestedProduct: Product | null
  /** GTIN válido em 14 dígitos, ou nulo (Feature 036). */
  gtin: string | null
  matchSource: MatchSource | null
  /** Só vem preenchida quando não há produto sugerido (Feature 037). */
  aiSuggestion: AiSuggestion | null
}

export type ReceiptDraft = {
  accessKey: string
  issueDate: string
  issuerName: string
  alreadyImported: boolean
  items: ReceiptDraftItem[]
  /** Total da nota: o valor a pagar lido ou a soma de todos os itens lidos (Feature 089). */
  receiptTotal: string
  totalSource: 'receipt' | 'items'
  /** Há compra já importada desta nota sem o total, que o botão pode completar. */
  completable: boolean
}

export type ReceiptDraftResult =
  | { ok: true; draft: ReceiptDraft }
  | { ok: false; kind: 'unsupported' | 'lookup' | 'error'; message: string; authExpired?: boolean }
