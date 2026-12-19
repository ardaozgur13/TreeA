import path from 'node:path'
import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vitest/config'

// Geliştirmede /api isteği yerel FastAPI'ye gider. Canlıda nginx yönlendirir.
// `npm run dev:mock` (mode=mock) sahte API'yi açar: VITE_MOCK=1. Canlı derlemede asla açılmaz.
export default defineConfig(({ mode }) => ({
  plugins: [react(), tailwindcss()],
  define: mode === 'mock' ? { 'import.meta.env.VITE_MOCK': JSON.stringify('1') } : {},
  resolve: {
    alias: {
      '@': path.resolve(import.meta.dirname, 'src'),
      '@contracts': path.resolve(import.meta.dirname, '../contracts'),
    },
  },
  server: {
    fs: { allow: ['..'] },
    proxy: { '/api': 'http://127.0.0.1:8000' },
  },
  build: { sourcemap: false },
  test: {
    environment: 'jsdom',
    globals: true,
    setupFiles: ['./src/test/setup.ts'],
    css: false,
  },
}))
