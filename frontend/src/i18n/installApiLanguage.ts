import { getLanguage } from './currentLanguage'

let installed = false

/** Um único ponto: acrescenta `Accept-Language` nas chamadas de mesma origem (Feature 044). */
export function installApiLanguage() {
  if (installed) return
  installed = true
  const original = window.fetch.bind(window)
  window.fetch = (input: RequestInfo | URL, init?: RequestInit) => {
    const url = input instanceof Request ? input.url : String(input)
    const sameOrigin = url.startsWith('/') || url.startsWith(window.location.origin)
    if (!sameOrigin) return original(input, init)
    const headers = new Headers(init?.headers ?? (input instanceof Request ? input.headers : undefined))
    headers.set('Accept-Language', getLanguage())
    return original(input, { ...init, headers })
  }
}
