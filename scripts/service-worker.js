// The build step prepends the version and list of files.
const prefix = 'geoquiz:' + self.registration.scope + ':'
const current = prefix + build.version
const root = new URL(self.registration.scope)

async function install() {
  const cache = await caches.open(current)
  await cache.addAll(build.shell.map(path => new Request(new URL(path === 'index.html' ? './' : path, root), { cache: 'reload' })))
  const response = await fetch(build.bundle)
  if (!response.ok) throw new Error('Quiz graphics unavailable')
  const entries = Object.entries(await response.json())
  for (let i=0; i<entries.length; i+=20) {
    await Promise.all(entries.slice(i,i+20).map(([path, svg]) =>
      cache.put(new URL(path,root), new Response(svg, {headers:{'Content-Type':'image/svg+xml'}}))
    ))
  }
  await self.skipWaiting()
}

self.addEventListener('install', event => event.waitUntil(install()))

self.addEventListener('activate', event => event.waitUntil((async () => {
  for (const key of await caches.keys()) {
    if (key.startsWith(prefix) && key !== current) await caches.delete(key)
  }
  await self.clients.claim()
})()))

self.addEventListener('fetch', event => {
  const request = event.request
  if (request.method !== 'GET' || !request.url.startsWith(root.href)) return
  const url = new URL(request.url)
  const start = url.pathname === root.pathname || url.pathname === root.pathname + 'index.html'
  // This cache contains only static build files. Vite sends Vary: Origin
  // but module scripts and styles may have different headers at runtime.
  const key = start ? root : request
  event.respondWith(caches.match(key, { cacheName: current, ignoreVary:true }).then(hit => hit || fetch(request)))
})
