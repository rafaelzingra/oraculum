// Feature 017: um GET na consulta pública da NFC-e, a partir de São Paulo, porque a SEFAZ-SP derruba conexões de
// fora do Brasil. Sem redirecionamento nem repetição: isso é do backend (SefazClient).
// Nunca registrar a URL nem o corpo: levam a chave do cupom e dados do consumidor.
import https from 'node:https'

const HOSTS = new Set(['www.nfce.fazenda.sp.gov.br', 'nfce.fazenda.sp.gov.br'])
const MAX_TIMEOUT_MS = 10_000
const MAX_BYTES = 2 * 1024 * 1024

export function allowedUrl(text) {
  let url
  try {
    url = new URL(text)
  } catch {
    return null
  }
  const allowed = url.protocol === 'https:' && url.port === '' && !url.username && !url.password && HOSTS.has(url.hostname)
  return allowed ? url : null
}

const within = (value, max) => (Number.isInteger(value) && value > 0 ? Math.min(value, max) : max)

/** Limites da própria função, quaisquer que sejam os pedidos. */
export const limits = (event) => ({
  timeoutMs: within(event.timeoutMs, MAX_TIMEOUT_MS),
  maxBytes: within(event.maxBytes, MAX_BYTES),
})

/** `body` traz até maxBytes + 1 bytes: o byte a mais avisa o backend que a página passou do limite. */
export function fetchPage(url, { timeoutMs, maxBytes, request = https.request }) {
  return new Promise((resolve) => {
    const finish = (result) => {
      clearTimeout(timer)
      resolve(result)
      req.destroy()
    }
    const timer = setTimeout(() => finish({ error: 'TIMEOUT' }), timeoutMs)
    const req = request(url, {
      agent: false,
      headers: { Accept: 'text/html', 'User-Agent': 'Mozilla/5.0 (compatible; Oraculum)' },
    }, (response) => {
      const chunks = []
      let size = 0
      const done = () => finish({
        status: response.statusCode,
        location: response.headers.location ?? null,
        contentType: response.headers['content-type'] ?? '',
        body: Buffer.concat(chunks).subarray(0, maxBytes + 1).toString('base64'),
      })
      response.on('data', (chunk) => {
        chunks.push(chunk)
        size += chunk.length
        if (size > maxBytes) done()
      })
      response.on('end', done)
      response.on('error', () => finish({ error: 'NETWORK' }))
    })
    req.on('error', () => finish({ error: 'NETWORK' }))
    req.end()
  })
}

export async function handler(event) {
  const url = allowedUrl(event?.url)
  if (!url) return { error: 'NOT_ALLOWED' }
  return fetchPage(url, limits(event))
}
