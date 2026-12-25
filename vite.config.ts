/// <reference types="vitest/config" />
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// Default test environment is node; UI tests opt into jsdom with a
// `// @vitest-environment jsdom` docblock at the top of the file.
export default defineConfig({
  plugins: [react()],
  build: {
    // The story is bigger than the game, and changes more often than React does.
    chunkSizeWarningLimit: 900,
    rollupOptions: { output: { manualChunks: (id) => id.includes('node_modules') ? 'vendor' : id.includes('/src/content/') ? 'content' : undefined } },
  },
  server: {
    allowedHosts: ['.trycloudflare.com'],
  },
  test: {
    environment: 'node',
    include: ['tests/**/*.test.{ts,tsx}'],
  },
})
