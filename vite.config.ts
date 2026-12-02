import { defineConfig, type Plugin } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { fileURLToPath, URL } from 'node:url'
import { readFileSync, writeFileSync, existsSync } from 'node:fs'
import { resolve } from 'node:path'

const isFoss = process.env.VITE_APP_FLAVOR === 'foss'

/**
 * Stamps the service worker with the build it came from.
 *
 * The worker caches the app shell so the app opens without a signal. Its
 * bytes have to change on every build, otherwise the browser keeps the old
 * worker and the app stays on the build it was first installed with.
 */
function stampServiceWorker(): Plugin {
  return {
    name: 'tile-planner-stamp-service-worker',
    apply: 'build',
    writeBundle(options) {
      const file = resolve(options.dir ?? 'dist', 'sw.js')
      if (!existsSync(file)) return
      const stamp = Date.now().toString(36)
      const code = readFileSync(file, 'utf8')
      writeFileSync(file, code.replace('__BUILD_ID__', stamp))
    },
  }
}

export default defineConfig({
  plugins: [react(), tailwindcss(), stampServiceWorker()],
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url)),
      '@backend': fileURLToPath(
        new URL(isFoss ? './src/foss/backend.ts' : './src/play/backend.ts', import.meta.url),
      ),
    },
  },
  build: {
    outDir: 'dist',
    sourcemap: false,
    chunkSizeWarningLimit: 1200,
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (!isFoss && (id.includes('node_modules/firebase') || id.includes('node_modules/@firebase'))) {
            return 'firebase'
          }
          if (id.includes('node_modules/react')) {
            return 'react'
          }
          return undefined
        },
      },
    },
  },
  server: {
    port: 5173,
    host: true,
  },
})
