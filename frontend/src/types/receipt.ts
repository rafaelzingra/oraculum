import type { Product } from './product'

export type MatchSource = 'description' | 'gtin' | 'similarity'

export type ReceiptDraftItem = {
  description: string
  quantity: string
  unit: string
  unitPrice: string
  suggestedProduct: Product | null
  /** GTIN válido em 14 dígitos, ou nulo (Feature 036). */
  gtin: string | null
  matchSource: MatchSource | null
}

export type ReceiptDraft = {
  accessKey: string
  issueDate: string
  issuerName: string
  alreadyImported: boolean
  items: ReceiptDraftItem[]
}

export type ReceiptDraftResult =
  | { ok: true; draft: ReceiptDraft }
  | { ok: false; kind: 'unsupported' | 'lookup' | 'error'; message: string; authExpired?: boolean }
