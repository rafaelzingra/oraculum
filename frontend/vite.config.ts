import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

const backendUrl = process.env.ORACULUM_BACKEND_URL || 'http://backend:8080'

export default defineConfig({
  plugins: [react()],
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
