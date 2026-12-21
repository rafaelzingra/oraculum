import assert from 'node:assert/strict'
import http from 'node:http'
import { after, before, test } from 'node:test'
import { allowedUrl, fetchPage, handler, limits } from '../index.mjs'

let server
let base
before(async () => {
  server = http.createServer((req, res) => {
    if (req.url === '/reset') return req.socket.destroy()
    if (req.url === '/cut') {
      res.writeHead(200, { 'content-type': 'text/html', 'content-length': '100' })
      res.write('x')
      return setTimeout(() => req.socket.destroy(), 20)
    }
    if (req.url === '/slow') return undefined
    if (req.url === '/redirect') return res.writeHead(302, { location: 'https://example.com/' }).end()
    if (req.url === '/big') return res.writeHead(200, { 'content-type': 'text/html' }).end('x'.repeat(5000))
    return res.writeHead(200, { 'content-type': 'text/html; charset=utf-8' }).end('olá')
  })
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve))
  base = `http://127.0.0.1:${server.address().port}`
})
after(() => {
  server.closeAllConnections()
  server.close()
})
const get = (path, options = {}) =>
  fetchPage(new URL(base + path), { timeoutMs: 2000, maxBytes: 1000, request: http.request, ...options })

test('only the public NFC-e hosts over https are allowed', async () => {
  assert.ok(allowedUrl('https://www.nfce.fazenda.sp.gov.br/qrcode?p=1%7C2'))
  assert.ok(allowedUrl('https://nfce.fazenda.sp.gov.br/x'))
  for (const url of ['http://www.nfce.fazenda.sp.gov.br/', 'https://www.nfce.fazenda.sp.gov.br:8443/', 'https://example.com/',
    'https://www.nfce.fazenda.sp.gov.br@example.com/', 'https://a:b@www.nfce.fazenda.sp.gov.br/',
    'https://www.nfce.fazenda.sp.gov.br.example.com/', 'http://169.254.169.254/', 'x', undefined]) {
    assert.equal(allowedUrl(url), null, String(url))
  }
  assert.deepEqual(await handler({ url: 'https://example.com/' }), { error: 'NOT_ALLOWED' })
  assert.deepEqual(await handler(), { error: 'NOT_ALLOWED' })
})

test('returns status, content type and body', async () => {
  const page = await get('/ok')
  assert.equal(page.status, 200)
  assert.equal(page.contentType, 'text/html; charset=utf-8')
  assert.equal(Buffer.from(page.body, 'base64').toString(), 'olá')
})

test('does not follow redirects', async () => {
  const page = await get('/redirect')
  assert.equal(page.status, 302)
  assert.equal(page.location, 'https://example.com/')
})

test('stops one byte past the limit', async () => {
  assert.equal(Buffer.from((await get('/big')).body, 'base64').length, 1001)
})

test('reports a dropped connection and a timeout apart', async () => {
  assert.deepEqual(await get('/reset'), { error: 'NETWORK' })
  assert.deepEqual(await get('/cut'), { error: 'NETWORK' })
  assert.deepEqual(await get('/slow', { timeoutMs: 100 }), { error: 'TIMEOUT' })
})

test('never goes past its own limits', () => {
  const max = { timeoutMs: 10_000, maxBytes: 2 * 1024 * 1024 }
  assert.deepEqual(limits({ timeoutMs: 500, maxBytes: 10 }), { timeoutMs: 500, maxBytes: 10 })
  assert.deepEqual(limits({ timeoutMs: 1e9, maxBytes: 1e12 }), max)
  for (const bad of [undefined, 0, -1, 1.5, '5']) assert.deepEqual(limits({ timeoutMs: bad, maxBytes: bad }), max)
})
