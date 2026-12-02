import { defineConfig } from 'vitest/config'
import { fileURLToPath, URL } from 'node:url'

const isFoss = process.env.VITE_APP_FLAVOR === 'foss'

export default defineConfig({
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url)),
      '@backend': fileURLToPath(
        new URL(isFoss ? './src/foss/backend.ts' : './src/play/backend.ts', import.meta.url),
      ),
    },
  },
  test: {
    globals: true,
    environment: 'node',
    include: ['src/**/*.test.ts'],
    reporters: ['default'],
  },
})
