// Feature 077: service worker à mão. Só guarda arquivos estáticos públicos do aplicativo; a API nunca passa por aqui.
// O identificador da versão é trocado a cada build (vite.config.ts), o que faz o navegador instalar o worker novo.
const VERSION = '__BUILD_ID__'
const CACHE_PREFIX = 'oraculum-shell-'
const CACHE = CACHE_PREFIX + VERSION
/** Navegação espera a rede por até 4 s; depois disso vale a cópia guardada (R13). */
const NETWORK_TIMEOUT_MS = 4000

/** `Vary: Origin` na resposta faria a cópia guardada não ser encontrada, e o app abriria em branco sem sinal. */
const MATCH = { ignoreVary: true }

async function precache() {
  const cache = await caches.open(CACHE)
  const page = await fetch('/', { cache: 'reload' })
  if (!page.ok) throw new Error('shell unavailable')
  const html = await page.clone().text()
  await cache.put('/', page)
  const assets = new Set()
  for (const match of html.matchAll(/(?:src|href)="(\/assets\/[^"]+)"/g)) assets.add(match[1])
  // Fontes e imagens citadas nos CSS também ficam guardadas.
  for (const asset of [...assets]) {
    if (!asset.endsWith('.css')) continue
    const css = await (await fetch(asset)).clone().text()
    for (const match of css.matchAll(/url\(\s*["']?([^)"'\s]+)["']?\s*\)/g)) {
      const target = new URL(match[1], new URL(asset, self.location.origin))
      if (target.origin === self.location.origin && target.pathname.startsWith('/assets/')) assets.add(target.pathname)
    }
  }
  await Promise.all([...assets].map(async (asset) => {
    const response = await fetch(asset)
    if (response.ok) await cache.put(asset, response)
  }))
}

self.addEventListener('install', (event) => {
  event.waitUntil(precache().then(() => self.skipWaiting()))
})

self.addEventListener('activate', (event) => {
  event.waitUntil((async () => {
    for (const name of await caches.keys()) {
      if (name.startsWith(CACHE_PREFIX) && name !== CACHE) await caches.delete(name)
    }
    await self.clients.claim()
  })())
})

self.addEventListener('message', (event) => {
  if (event.data && event.data.type === 'clear-cache') {
    event.waitUntil(caches.keys().then((names) => Promise.all(names.filter((name) => name.startsWith(CACHE_PREFIX)).map((name) => caches.delete(name)))))
  }
})

/** Navegação: rede primeiro com limite de 4 s; a cópia guardada serve se a rede falhar ou demorar. */
async function shell(event) {
  const cache = await caches.open(CACHE)
  const network = fetch(event.request).then((response) => {
    if (response.ok) event.waitUntil(cache.put('/', response.clone()))
    return response
  })
  const cached = await cache.match('/', MATCH)
  if (!cached) return network
  network.catch(() => undefined)
  let timer
  const slow = new Promise((resolve) => { timer = setTimeout(() => resolve(cached), NETWORK_TIMEOUT_MS) })
  try {
    return await Promise.race([network, slow])
  } catch {
    return cached
  } finally {
    clearTimeout(timer)
  }
}

/** Arquivos de /assets/ têm hash no nome: cache primeiro, preenchendo o que faltar. */
async function asset(request) {
  const cache = await caches.open(CACHE)
  const cached = await cache.match(request, MATCH)
  if (cached) return cached
  const response = await fetch(request)
  if (response.ok) await cache.put(request, response.clone())
  return response
}

self.addEventListener('fetch', (event) => {
  const request = event.request
  if (request.method !== 'GET') return
  const url = new URL(request.url)
  if (url.origin !== self.location.origin) return
  if (request.mode === 'navigate' && (url.pathname === '/' || url.pathname === '/index.html')) {
    event.respondWith(shell(event))
  } else if (url.pathname.startsWith('/assets/')) {
    event.respondWith(asset(request))
  }
  // Todo o resto (API, /auth, /families, /users, /admin, /actuator e outros métodos) passa direto, sem cache.
})
