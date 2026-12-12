/* Mi Menú - actualización de caché sin borrar datos locales ni Supabase. */
const CACHE = 'mi-menu-shell-v9';
const CORE = ['./', './index.html', './app.js', './recipes.js', './ingredient_map.js', './manifest.webmanifest', './icon-192.png', './icon-512.png'];
self.addEventListener('install', event => {
  event.waitUntil(caches.open(CACHE).then(cache => cache.addAll(CORE.map(path => new Request(path, {cache: 'reload'})))).then(() => self.skipWaiting()));
});
self.addEventListener('activate', event => {
  event.waitUntil(Promise.all([
    caches.keys().then(keys => Promise.all(keys.filter(k => k.startsWith('mi-menu-shell-') && k !== CACHE).map(k => caches.delete(k)))),
    self.clients.claim()
  ]));
});
self.addEventListener('fetch', event => {
  const request = event.request;
  if (request.method !== 'GET' || new URL(request.url).origin !== self.location.origin) return;
  event.respondWith((async () => {
    const url = new URL(request.url);
    const isCode = request.mode === 'navigate' || /\.(?:js|html|webmanifest)$/.test(url.pathname) || url.pathname.endsWith('/');
    try {
      const response = await fetch(isCode ? new Request(request, {cache: 'no-store'}) : request);
      if (response.ok) {
        const cache = await caches.open(CACHE);
        await cache.put(request, response.clone()).catch(() => {});
      }
      return response;
    } catch (error) {
      const cached = await caches.match(request);
      if (cached) return cached;
      throw error;
    }
  })());
});
