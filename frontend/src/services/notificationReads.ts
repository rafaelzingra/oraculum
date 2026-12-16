
export const READ_BATCH_SIZE = 200

export type ReadsResult = { ok: true; keys: string[] } | { ok: false }

/** Chaves de avisos lidas pela pessoa (Feature 047). */
export async function fetchNotificationReads(): Promise<ReadsResult> {
  try {
    const response = await fetch('/users/me/notification-reads')
    if (!response.ok) return { ok: false }
    const value: unknown = await response.json()
    if (typeof value === 'object' && value !== null && 'keys' in value && Array.isArray(value.keys)
      && value.keys.every((key) => typeof key === 'string')) {
      return { ok: true, keys: value.keys as string[] }
    }
  } catch {
    // Cai na falha abaixo.
  }
  return { ok: false }
}

/** Grava até 200 chaves; devolve true só no 204. */
export async function putNotificationReads(keys: string[]): Promise<boolean> {
  try {
    const response = await fetch('/users/me/notification-reads', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ keys }),
    })
    return response.status === 204
  } catch {
    return false
  }
}

export function chunk<T>(values: T[], size: number): T[][] {
  const batches: T[][] = []
  for (let index = 0; index < values.length; index += size) batches.push(values.slice(index, index + size))
  return batches
}

/** Envia as chaves em lotes, em sequência; devolve as chaves dos lotes que falharam. */
export async function markReadInBatches(
  keys: string[],
  send: (batch: string[]) => Promise<boolean> = putNotificationReads,
  size: number = READ_BATCH_SIZE,
): Promise<string[]> {
  const failed: string[] = []
  for (const batch of chunk(keys, size)) {
    if (!await send(batch)) failed.push(...batch)
  }
  return failed
}
