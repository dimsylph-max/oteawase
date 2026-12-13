// Scope cache names to this project on the shared GitHub Pages origin.
const prefix = 'oteawase-' + self.registration.scope
const version = prefix + 'v1'
const files = ['./', './manifest.webmanifest', './icon-192.png', './icon-512.png',
  './maskable.png', './apple-touch-icon.png', './favicon.png']
const urls = new Set(files.map(path => new URL(path, self.registration.scope).href))
self.addEventListener('install', event => {
  event.waitUntil(caches.open(version).then(cache => cache.addAll(files)).then(() => self.skipWaiting()))
})
self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    const keys = await caches.keys()
    await Promise.all(keys.filter(key => key.startsWith(prefix) && key !== version).map(key => caches.delete(key)))
    await self.clients.claim()
  })())
})
self.addEventListener('fetch', event => {
  const request = event.request
  if (request.method !== 'GET') return
  const url = new URL(request.url)
  url.search = ''
  if (url.href === self.registration.scope + 'index.html') url.pathname = url.pathname.slice(0, -10)
  if (!urls.has(url.href)) return
  event.respondWith((async () => {
    const cache = await caches.open(version)
    try {
      const response = await fetch(request)
      if (response.ok && !response.redirected) {
        try { await cache.put(url.href, response.clone()) } catch {}
      }
      if (response.status < 500) return response
      return (await cache.match(url.href)) || response
    } catch {
      return (await cache.match(url.href)) || Response.error()
    }
  })())
})
