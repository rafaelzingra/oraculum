import { createServer, type Server } from 'node:http'
import { readFileSync, existsSync } from 'node:fs'
import { extname, join } from 'node:path'
import { expect, test, type Page } from '@playwright/test'

// Feature 077: o service worker só é registrado na build de produção. Este spec serve o `dist` por um servidor próprio
// (versão 1, versão 2 e uma versão lenta), para provar: abre sem sinal com a cópia guardada; com sinal vale a versão
// publicada; a rede lenta (mais de 4 s) cai na cópia; a API nunca é guardada.
test.use({ serviceWorkers: 'allow' })

const dist = join(process.cwd(), 'dist')
const types: Record<string, string> = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml',
  '.woff2': 'font/woff2', '.woff': 'font/woff', '.png': 'image/png', '.ico': 'image/x-icon',
}

type Mode = { version: string; delayMs: number }

function serve(mode: Mode): Promise<{ server: Server; url: string }> {
  const server = createServer((request, response) => {
    const path = new URL(request.url ?? '/', 'http://localhost').pathname
    if (path === '/auth/me') {
      response.writeHead(401).end()
      return
    }
    const respond = () => {
      const file = path === '/' || path === '/index.html' ? join(dist, 'index.html') : join(dist, path)
      if (!file.startsWith(dist) || !existsSync(file)) {
        response.writeHead(404).end()
        return
      }
      let body: Buffer | string = readFileSync(file)
      if (file.endsWith('index.html')) body = body.toString('utf8').replace('</head>', `<meta name="app-build" content="${mode.version}"></head>`)
      // Com `Vary: Origin` a cópia guardada precisa ser encontrada do mesmo jeito.
      response.writeHead(200, { 'Content-Type': types[extname(file)] ?? 'application/octet-stream', 'Cache-Control': 'no-store', Vary: 'Origin' }).end(body)
    }
    if (path === '/' && mode.delayMs > 0) setTimeout(respond, mode.delayMs)
    else respond()
  })
  return new Promise((resolve) => server.listen(0, '127.0.0.1', () => {
    const address = server.address()
    resolve({ server, url: `http://127.0.0.1:${typeof address === 'object' && address ? address.port : 0}` })
  }))
}

const build = (page: Page) => page.locator('meta[name="app-build"]').getAttribute('content')

test('opens offline with the cached app, serves the new version with signal and never caches the API', async ({ page, context }) => {
  test.setTimeout(60000)
  const mode: Mode = { version: 'v1', delayMs: 0 }
  const { server, url } = await serve(mode)
  try {
    await page.goto(url)
    await expect(page.getByRole('button', { name: 'Entrar', exact: true })).toBeVisible()
    await page.evaluate(async () => { await navigator.serviceWorker.ready })
    await page.reload()
    await expect.poll(() => page.evaluate(() => navigator.serviceWorker.controller !== null)).toBe(true)
    expect(await build(page)).toBe('v1')

    // Sem sinal: o app abre da cópia guardada.
    await context.setOffline(true)
    await page.reload()
    await expect(page.getByRole('button', { name: 'Entrar', exact: true })).toBeVisible()
    expect(await build(page)).toBe('v1')

    // Com sinal e uma versão nova publicada: vale a nova (R13).
    await context.setOffline(false)
    mode.version = 'v2'
    await page.reload()
    await expect.poll(() => build(page)).toBe('v2')

    // Servidor que não responde em 4 s: a cópia guardada serve.
    mode.version = 'v3'
    mode.delayMs = 7000
    const started = Date.now()
    await page.reload()
    expect(await build(page)).toBe('v2')
    expect(Date.now() - started).toBeLessThan(6500)

    // O cache guarda só arquivos estáticos do aplicativo.
    const cached = await page.evaluate(async () => {
      const urls: string[] = []
      for (const name of await caches.keys()) for (const request of await (await caches.open(name)).keys()) urls.push(new URL(request.url).pathname)
      return urls
    })
    expect(cached.length).toBeGreaterThan(1)
    expect(cached.every((path) => path === '/' || path.startsWith('/assets/'))).toBe(true)
  } finally {
    server.closeAllConnections()
    server.close()
  }
})

test('opens offline right after the first visit, even when the answers vary by origin', async ({ page, context }) => {
  // Só a primeira visita: um segundo carregamento com sinal guardaria os arquivos de novo e esconderia o problema.
  const { server, url } = await serve({ version: 'v1', delayMs: 0 })
  try {
    await page.goto(url)
    await page.evaluate(async () => { await navigator.serviceWorker.ready })
    await expect.poll(() => page.evaluate(() => navigator.serviceWorker.controller !== null)).toBe(true)
    await context.setOffline(true)
    await page.reload()
    await expect(page.getByRole('button', { name: 'Entrar', exact: true })).toBeVisible()
  } finally {
    server.closeAllConnections()
    server.close()
  }
})

test('signing out asks the worker to clear the cached app', async ({ page }) => {
  const mode: Mode = { version: 'v1', delayMs: 0 }
  const { server, url } = await serve(mode)
  try {
    await page.goto(url)
    await page.evaluate(async () => { await navigator.serviceWorker.ready })
    await page.reload()
    await expect.poll(() => page.evaluate(() => navigator.serviceWorker.controller !== null)).toBe(true)
    expect(await page.evaluate(async () => (await caches.keys()).length)).toBeGreaterThan(0)
    await page.evaluate(() => navigator.serviceWorker.controller?.postMessage({ type: 'clear-cache' }))
    await expect.poll(() => page.evaluate(async () => (await caches.keys()).length)).toBe(0)
  } finally {
    server.closeAllConnections()
    server.close()
  }
})
