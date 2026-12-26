import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import { resolve } from 'node:path'
import react from '@vitejs/plugin-react'
import { defineConfig, type Plugin } from 'vite'

/** Feature 077: troca o identificador do service worker a cada build, para o navegador instalar a versão nova. */
function stampServiceWorker(): Plugin {
  let outDir = 'dist'
  return {
    name: 'stamp-service-worker',
    apply: 'build',
    configResolved(config) { outDir = resolve(config.root, config.build.outDir) },
    closeBundle() {
      const file = resolve(outDir, 'sw.js')
      if (!existsSync(file)) return
      writeFileSync(file, readFileSync(file, 'utf8').replace('__BUILD_ID__', Date.now().toString(36)))
    },
  }
}

const backendUrl = process.env.ORACULUM_BACKEND_URL || 'http://backend:8080'

export default defineConfig({
  plugins: [react(), stampServiceWorker()],
  server: {
    host: '0.0.0.0',
    port: 5173,
    proxy: {
      '/actuator': {
        target: backendUrl,
        changeOrigin: true,
      },
      '/auth': {
        target: backendUrl,
        changeOrigin: true,
      },
      '/users': {
        target: backendUrl,
        changeOrigin: true,
      },
      '/admin/': {
        target: backendUrl,
        changeOrigin: true,
      },
      '/families': {
        target: backendUrl,
        changeOrigin: true,
      },
    },
  },
})
