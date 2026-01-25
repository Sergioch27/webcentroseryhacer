import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  server: {
    allowedHosts: [
      'expenditure-pool-mem-dept.trycloudflare.com'
    ],
          proxy: {
      '/pago-api': {
        target: 'https://pagospsicologos.duckdns.org',
        changeOrigin: true,
        secure: false,
        rewrite: p => p.replace(/^\/pago-api/, ''),
      },
    },
    port: 5174,
    host: true
  },
  preview: {
    port: 4173
  }
})

