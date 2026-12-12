import type { Product } from './product'

export type ReceiptDraftItem = {
  description: string
  quantity: string
  unit: string
  unitPrice: string
  suggestedProduct: Product | null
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
