import { defineConfig, devices } from '@playwright/test'

const port = Number(process.env.PLAYWRIGHT_PORT ?? 5173)
if (!Number.isInteger(port) || port < 1 || port > 65535) {
  throw new Error('PLAYWRIGHT_PORT must be an integer between 1 and 65535')
}
const baseURL = `http://localhost:${port}`

export default defineConfig({
  testDir: './tests',
  // Testes isolados (mock por página, conta nova por teste de integração): rodam em paralelo também dentro do arquivo.
  fullyParallel: true,
  // O runner do GitHub tem 4 vCPU; o padrão (metade dos núcleos) deixava 2 workers.
  workers: process.env.CI ? 4 : undefined,
  retries: 0,
  reporter: 'line',
  use: {
    baseURL,
    trace: 'retain-on-failure',
    // Feature 077: o service worker só roda no spec dedicado (offline-shell.spec.ts); nos demais ele ficaria no meio dos mocks.
    serviceWorkers: 'block',
    // Feature 044: o padrão da tela agora é português; os testes da UI em inglês gravam "en" no localStorage (Q8).
    // Testes do padrão pt sobrescrevem com `test.use({ storageState: { cookies: [], origins: [] } })`.
    storageState: { cookies: [], origins: [{ origin: baseURL, localStorage: [{ name: 'oraculum.language', value: 'en' }] }] },
  },
  webServer: {
    // Build de produção servido pelo `vite preview` (mesmo proxy do dev server): evita compilar cada tela sob demanda.
    // O tsc fica no job de build; aqui basta o bundle.
    command: `npx vite build && npx vite preview --host 0.0.0.0 --port ${port} --strictPort`,
    url: baseURL,
    reuseExistingServer: !process.env.CI,
  },
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }],
})
