import { translate } from '../i18n/translate'

export type MutationResult<T> =
  | { outcome: 'success'; message: string; value: T }
  | { outcome: 'rejected'; message: string }
  | { outcome: 'unknown'; message: string; authExpired: boolean }

export async function mutate<T>(
  url: string,
  init: RequestInit,
  isValue: (value: unknown) => value is T,
  message: string,
  expectedStatus?: number,
): Promise<MutationResult<T>> {
  try {
    const response = await fetch(url, init)
    if (response.status === 401 || response.status === 403) {
      return { outcome: 'unknown', message: translate('mutation.unknown_sign_in'), authExpired: true }
    }
    if (!response.ok) {
      if (response.status === 400 || response.status === 409) {
        const body: unknown = await response.json()
        if (typeof body === 'object' && body !== null && 'code' in body && (body.code === 'MUTATION_REJECTED' || body.code === 'INVALID_BIRTH_DATE' || body.code === 'INVALID_GENDER')
          && 'error' in body && typeof body.error === 'string') {
          return { outcome: 'rejected', message: body.error }
        }
      }
      return { outcome: 'unknown', message: translate('mutation.unknown'), authExpired: false }
    }
    if (expectedStatus !== undefined && response.status !== expectedStatus) {
      return { outcome: 'unknown', message: translate('mutation.unknown'), authExpired: false }
    }
    const value: unknown = response.status === 204 ? undefined : await response.json()
    if (isValue(value)) return { outcome: 'success', message, value }
  } catch {
    // Transport failures and invalid response bodies cannot establish whether the mutation committed.
  }
  return { outcome: 'unknown', message: translate('mutation.unknown'), authExpired: false }
}
