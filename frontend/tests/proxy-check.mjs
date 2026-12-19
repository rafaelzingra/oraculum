import assert from 'node:assert/strict'
import { createServer as createHttpServer } from 'node:http'
import { once } from 'node:events'
import { test } from 'node:test'
import { readFileSync } from 'node:fs'
import { createServer, loadConfigFromFile } from 'vite'

test('preserves the default Compose proxy target', async () => {
  const previous = process.env.ORACULUM_BACKEND_URL
  delete process.env.ORACULUM_BACKEND_URL
  try {
    const config = await loadConfigFromFile({ command: 'serve', mode: 'test' })
    for (const path of ['/actuator', '/auth', '/families', '/admin/']) {
      assert.equal(config.config.server.proxy[path].target, 'http://backend:8080')
    }
  } finally {
    if (previous === undefined) delete process.env.ORACULUM_BACKEND_URL
    else process.env.ORACULUM_BACKEND_URL = previous
  }
})

test('forwards API requests to the configured backend', async () => {
  const backend = createHttpServer((request, response) => {
    response.end(request.url)
  })
  backend.listen(0, '127.0.0.1')
  await once(backend, 'listening')

  const previous = process.env.ORACULUM_BACKEND_URL
  process.env.ORACULUM_BACKEND_URL = `http://127.0.0.1:${backend.address().port}`
  let vite
  try {
    vite = await createServer({ server: { host: '127.0.0.1', port: 0 } })
    await vite.listen()
    const origin = `http://127.0.0.1:${vite.httpServer.address().port}`
    for (const path of ['/actuator/health', '/auth/me', '/families/me', '/admin/overview']) {
      const response = await fetch(`${origin}${path}`)
      assert.equal(response.status, 200)
      assert.equal(await response.text(), path)
    }
  } finally {
    if (vite) await vite.close()
    await new Promise((resolve, reject) => backend.close((error) => error ? reject(error) : resolve()))
    if (previous === undefined) delete process.env.ORACULUM_BACKEND_URL
    else process.env.ORACULUM_BACKEND_URL = previous
  }
})

test('sends /admin/* to the API through CloudFront, never to the SPA (Feature 052)', () => {
  const cdn = readFileSync(new URL('../../infra/cdn.tf', import.meta.url), 'utf8')
  const patterns = cdn.match(/api_path_patterns\s*=\s*\[([^\]]*)\]/)?.[1] ?? ''
  assert.match(patterns, /"\/admin\/\*"/)
})
