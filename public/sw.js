/*
 * Tile Planner Pro service worker.
 *
 * Two caches:
 *   app shell  - the built app, precached on install, served cache first
 *   runtime   - anything else same-origin, cached on use
 *
 * A tiler is often standing in a bathroom with no signal, so the app opens
 * from the cache straight away and refreshes itself in the background. The
 * built files have hashed names that change with every build, so they are
 * found in the html rather than listed here.
 */
const VERSION = 'tpp-__BUILD_ID__'
const SHELL = `${VERSION}-shell`
const RUNTIME = `${VERSION}-runtime`

const PRECACHE = ['/', '/index.html', '/manifest.webmanifest', '/icons/icon.svg']

/** The built files, found in the html. */
async function assetUrls() {
  const res = await fetch('/index.html', { cache: 'no-cache' })
  const html = await res.text()
  const urls = new Set()
  for (const m of html.matchAll(/(?:src|href)="(\/[^"]+\.(?:js|css|svg|png|webp|woff2?))"/g)) {
    urls.add(m[1])
  }
  return [...urls]
}

/** Cache each url on its own, so one missing file does not lose the rest. */
async function cacheAll(cache, urls) {
  for (const url of urls) {
    try {
      await cache.add(url)
    } catch {
      // A file that will not cache is not worth failing the install over.
    }
  }
}

self.addEventListener('install', (event) => {
  event.waitUntil(
    (async () => {
      const cache = await caches.open(SHELL)
      await cacheAll(cache, PRECACHE)
      try {
        await cacheAll(cache, await assetUrls())
      } catch {
        // The html could not be read. The shell is still worth having.
      }
      await self.skipWaiting()
    })(),
  )
})

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(keys.filter((k) => !k.startsWith(VERSION)).map((k) => caches.delete(k))),
      )
      .then(() => self.clients.claim()),
  )
})

self.addEventListener('fetch', (event) => {
  const req = event.request
  if (req.method !== 'GET') return

  const url = new URL(req.url)
  if (url.origin !== self.location.origin) return

  // Never cache API traffic.
  if (url.pathname.startsWith('/api/') || url.pathname.includes('googleapis.com')) return

  if (req.mode === 'navigate') {
    // The app opens from the cache when there is no signal, but when there is
    // a signal the fresh html is worth a short wait: a cached page would keep
    // the old build on screen after an update.
    const fresh = fetch(req)
      .then(async (res) => {
        if (res.ok) {
          const cache = await caches.open(SHELL)
          await cache.put('/index.html', res.clone())
        }
        return res
      })
      .catch(() => null)

    event.respondWith(
      (async () => {
        const timeout = new Promise((resolve) => setTimeout(() => resolve(null), 2500))
        const res = await Promise.race([fresh, timeout])
        if (res) return res

        const cache = await caches.open(SHELL)
        const cached = (await cache.match('/index.html')) ?? (await cache.match('/'))
        if (cached) return cached
        // Nothing cached and no network: let the browser say so.
        return (await fresh) ?? Response.error()
      })(),
    )
    return
  }

  event.respondWith(
    caches.match(req).then(
      (hit) =>
        hit ??
        fetch(req)
          .then((res) => {
            if (res.ok && res.type === 'basic') {
              const copy = res.clone()
              caches.open(RUNTIME).then((c) => c.put(req, copy))
            }
            return res
          })
          .catch(() => Response.error()),
    ),
  )
})
