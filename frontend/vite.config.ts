import react from '@vitejs/plugin-react'
import { defineConfig } from 'vitest/config'

const ticketApiUrl = process.env.TICKET_API_URL ?? 'http://localhost:5080'

export default defineConfig({
  plugins: [react()],
  server: {
    proxy: {
      '/api': ticketApiUrl,
    },
  },
  test: {
    environment: 'jsdom',
    setupFiles: './src/test/setupTests.ts',
  },
})
