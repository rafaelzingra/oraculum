import { translate } from '../i18n/translate'

/** Por que a chamada não deu certo (Feature 077): decide o que o envio da fila faz com a entrada. */
export type MutationCause = 'network' | 'timeout' | 'auth' | 'rejected' | 'server'

export type MutationResult<T> =
  | { outcome: 'success'; message: string; value: T; status: number }
  | { outcome: 'rejected'; message: string; status: number; cause: 'rejected' }
  | { outcome: 'unknown'; message: string; authExpired: boolean; status?: number | null; cause?: MutationCause }

function causeOf(status: number): MutationCause {
  if (status === 401 || status === 403) return 'auth'
  if (status >= 400 && status < 500) return 'rejected'
  return 'server'
}

function unknown(status: number | null, cause: MutationCause): MutationResult<never> {
  return { outcome: 'unknown', message: translate('mutation.unknown'), authExpired: false, status, cause }
}

export async function mutate<T>(
  url: string,
  init: RequestInit,
  isValue: (value: unknown) => value is T,
  message: string,
  expectedStatus?: number,
  timeoutMs?: number,
): Promise<MutationResult<T>> {
  let response: Response
  try {
    response = await fetch(url, timeoutMs === undefined ? init : { ...init, signal: AbortSignal.timeout(timeoutMs) })
  } catch (error) {
    // Falha de transporte ou limite estourado: não dá para saber se a mudança chegou ao servidor.
    return unknown(null, error instanceof Error && error.name === 'TimeoutError' ? 'timeout' : 'network')
  }
  const status = response.status
  try {
    if (status === 401 || status === 403) {
      return { outcome: 'unknown', message: translate('mutation.unknown_sign_in'), authExpired: true, status, cause: 'auth' }
    }
    if (!response.ok) {
      if (status === 400 || status === 409) {
        const body: unknown = await response.json()
        if (typeof body === 'object' && body !== null && 'code' in body && (body.code === 'MUTATION_REJECTED' || body.code === 'INVALID_BIRTH_DATE' || body.code === 'INVALID_GENDER')
          && 'error' in body && typeof body.error === 'string') {
          return { outcome: 'rejected', message: body.error, status, cause: 'rejected' }
        }
      }
      return unknown(status, causeOf(status))
    }
    if (expectedStatus !== undefined && status !== expectedStatus) return unknown(status, 'server')
    const value: unknown = status === 204 ? undefined : await response.json()
    if (isValue(value)) return { outcome: 'success', message, value, status }
  } catch (error) {
    // Corpo inválido ou cortado: o resultado continua desconhecido.
    if (!response.ok) return unknown(status, causeOf(status))
    return unknown(status, error instanceof Error && error.name === 'TimeoutError' ? 'timeout' : 'server')
  }
  return unknown(status, response.ok ? 'server' : causeOf(status))
}
