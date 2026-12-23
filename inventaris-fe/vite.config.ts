import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  server: {
    // Lokal: teruskan /api ke backend NestJS (port 3001)
    proxy: {
      '/api': 'http://localhost:3001',
    },
  },
})
