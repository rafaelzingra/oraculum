import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

export default defineConfig({
  plugins: [react()],
  server: {
    host: '0.0.0.0',
    port: 5173,
    proxy: {
      '/actuator': {
        target: 'http://backend:8080',
        changeOrigin: true,
      },
      '/auth': {
        target: 'http://backend:8080',
        changeOrigin: true,
      },
      '/families': {
        target: 'http://backend:8080',
        changeOrigin: true,
      },
    },
  },
})
