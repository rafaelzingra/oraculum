import assert from 'node:assert/strict'
import { spawn } from 'node:child_process'
import { createServer } from 'node:http'
import { fileURLToPath } from 'node:url'
import { test } from 'node:test'

const script = fileURLToPath(new URL('../smoke.sh', import.meta.url))

const healthy = {
  '/': () => [200, 'text/html', '<html></html>'],
  '/login': () => [200, 'text/html; charset=utf-8', '<html></html>'],
  '/actuator/health': () => [200, 'application/json', '{"status":"UP"}'],
  '/users/me/notification-reads': () => [401, 'application/json', ''],
  '/families': () => [401, 'application/json', ''],
  '/fn/actuator/health': () => [403, 'text/plain', ''],
  '/bucket': () => [403, 'application/xml', '<Error>AccessDenied</Error>'],
}

async function withServer(routes, body) {
  const server = createServer((request, response) => {
    const route = routes[request.url]
    const [status, type, content] = route ? route() : [404, 'text/plain', '']
    response.writeHead(status, { 'content-type': type })
    response.end(content)
  })
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve))
  try {
    return await body(`http://127.0.0.1:${server.address().port}`)
  } finally {
    server.close()
  }
}

function smoke(base, env = {}) {
  return new Promise((resolve) => {
    const child = spawn('bash', [script, base, `${base}/fn`, `${base}/bucket`], {
      env: { PATH: process.env.PATH, SMOKE_INTERVAL: '1', SMOKE_TIMEOUT: '2', ...env },
    })
    let output = ''
    child.stdout.on('data', (data) => { output += data })
    child.stderr.on('data', (data) => { output += data })
    child.on('close', (status) => resolve({ status, output }))
  })
}

test('passes when every check answers as expected', async () => {
  await withServer(healthy, async (base) => {
    const result = await smoke(base)
    assert.equal(result.status, 0, result.output)
  })
})

test('retries a check that is not ready yet', async () => {
  let calls = 0
  const routes = { ...healthy, '/actuator/health': () => (++calls < 3 ? [503, 'text/plain', ''] : [200, 'application/json', '{"status":"UP"}']) }
  await withServer(routes, async (base) => {
    const result = await smoke(base, { SMOKE_TIMEOUT: '10' })
    assert.equal(result.status, 0, result.output)
    assert.ok(calls >= 3)
  })
})

test('fails when health is not UP', async () => {
  const routes = { ...healthy, '/actuator/health': () => [200, 'application/json', '{"status":"DOWN"}'] }
  await withServer(routes, async (base) => {
    const result = await smoke(base)
    assert.notEqual(result.status, 0)
    assert.match(result.output, /FALHOU: GET \/actuator\/health/)
  })
})

test('fails when the unauthenticated API answers with HTML', async () => {
  const routes = { ...healthy, '/users/me/notification-reads': () => [401, 'text/html', '<html>login</html>'] }
  await withServer(routes, async (base) => {
    assert.notEqual((await smoke(base)).status, 0)
  })
})

test('fails when the Function URL or the bucket are reachable without protection', async () => {
  for (const route of ['/fn/actuator/health', '/bucket']) {
    await withServer({ ...healthy, [route]: () => [200, 'text/html', '<html></html>'] }, async (base) => {
      const result = await smoke(base)
      assert.notEqual(result.status, 0, route)
      assert.match(result.output, /403/)
    })
  }
})

test('fails when the SPA does not answer HTML', async () => {
  await withServer({ ...healthy, '/login': () => [200, 'application/json', '{}'] }, async (base) => {
    assert.notEqual((await smoke(base)).status, 0)
  })
})

test('fails when POST /families is answered by CloudFront instead of the API', async () => {
  await withServer({ ...healthy, '/families': () => [403, 'text/html', '<html>403 ERROR</html>'] }, async (base) => {
    const result = await smoke(base)
    assert.notEqual(result.status, 0)
    assert.match(result.output, /FALHOU: POST \/families/)
  })
})
