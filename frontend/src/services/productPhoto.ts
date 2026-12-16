/** Feature 041: fotos de produto (Open Food Facts). Falhas nunca derrubam a tela: viram "sem foto" ou erro de diálogo. */

export type PhotoOption = {
  sourceId: string
  url: string
  photographer: string
  photographerUrl: string
  sourceUrl: string
}

export type PhotoSync = { processed: number; pending: number }

function isPhotoOption(value: unknown): value is PhotoOption {
  return typeof value === 'object' && value !== null
    && 'sourceId' in value && typeof value.sourceId === 'string'
    && 'url' in value && typeof value.url === 'string'
    && 'photographer' in value && typeof value.photographer === 'string'
    && 'photographerUrl' in value && typeof value.photographerUrl === 'string'
    && 'sourceUrl' in value && typeof value.sourceUrl === 'string'
}

/** Uma chamada do lote; nulo quando falhou (a tela só segue sem fotos novas). */
export async function syncPhotos(): Promise<PhotoSync | null> {
  try {
    const response = await fetch('/families/me/product-photos/sync', { method: 'POST' })
    if (!response.ok) return null
    const body: unknown = await response.json()
    if (typeof body === 'object' && body !== null && 'processed' in body && typeof body.processed === 'number'
      && 'pending' in body && typeof body.pending === 'number') {
      return { processed: body.processed, pending: body.pending }
    }
    return null
  } catch {
    return null
  }
}

export const SYNC_INTERVAL_MS = 5000

/**
 * Laço de sincronização: repete a cada 5 s enquanto o retorno trouxer pending > 0 e processed > 0; para ao zerar,
 * ao chegar ao teto (processed 0), em falha ou quando {@code cancelled} passa a valer.
 */
export async function runPhotoSync(refresh: () => Promise<void>, cancelled: () => boolean,
  wait: (ms: number) => Promise<void> = (ms) => new Promise((resolve) => { setTimeout(resolve, ms) })) {
  while (!cancelled()) {
    const result = await syncPhotos()
    if (cancelled() || result === null) return
    if (result.processed > 0) await refresh()
    if (result.pending <= 0 || result.processed <= 0) return
    await wait(SYNC_INTERVAL_MS)
  }
}

export async function loadPhotoOptions(productId: string): Promise<{ ok: true; options: PhotoOption[] } | { ok: false }> {
  try {
    const response = await fetch(`/families/me/products/${productId}/photo-options`)
    if (!response.ok) return { ok: false }
    const body: unknown = await response.json()
    if (Array.isArray(body) && body.every(isPhotoOption)) return { ok: true, options: body }
    return { ok: false }
  } catch {
    return { ok: false }
  }
}

export async function choosePhoto(productId: string, option: PhotoOption):
  Promise<{ ok: true; photoUrl: string; photographer: string; photographerUrl: string } | { ok: false }> {
  try {
    const response = await fetch(`/families/me/products/${productId}/photo`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        url: option.url, photographer: option.photographer,
        photographerUrl: option.photographerUrl, sourceUrl: option.sourceUrl,
      }),
    })
    if (!response.ok) return { ok: false }
    const body: unknown = await response.json()
    if (typeof body === 'object' && body !== null && 'photoUrl' in body && typeof body.photoUrl === 'string'
      && 'photographer' in body && typeof body.photographer === 'string'
      && 'photographerUrl' in body && typeof body.photographerUrl === 'string') {
      return { ok: true, photoUrl: body.photoUrl, photographer: body.photographer, photographerUrl: body.photographerUrl }
    }
    return { ok: false }
  } catch {
    return { ok: false }
  }
}

export async function removePhoto(productId: string): Promise<boolean> {
  try {
    const response = await fetch(`/families/me/products/${productId}/photo`, { method: 'DELETE' })
    return response.status === 204
  } catch {
    return false
  }
}
