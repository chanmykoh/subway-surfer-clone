// Offline support. Pages, styles and game code come from the network first, so a new
// deploy shows up straight away; the saved copy is used when the network is missing or slow.
// Big files that never change under the same name come from the saved copy first.
const CACHE = 'bikini-otter-v1'; // change this only to throw away every saved file
const FILES = [
  '/', '/css/style.css', '/js/game.js', '/js/pwa.js', '/manifest.webmanifest', '/favicon.svg',
  '/vendor/three-0.128.0.min.js',
  '/fonts/chango-latin-400-normal.woff2', '/fonts/outfit-latin-500-normal.woff2',
  '/fonts/outfit-latin-700-normal.woff2', '/fonts/outfit-latin-800-normal.woff2',
  '/icons/icon-192.png', '/icons/icon-512.png', '/icons/apple-touch-icon.png'
];
const FIXED = /^\/(vendor|fonts)\//;
const WAIT = 3000; // ms before a slow network gives way to the saved copy

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE)
    .then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' }))))
    .then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(names => Promise.all(names.filter(n => n.startsWith('bikini-otter-') && n !== CACHE).map(n => caches.delete(n))))
    .then(() => self.clients.claim()));
});

self.addEventListener('fetch', e => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== location.origin) return;
  const page = e.request.mode === 'navigate';
  if (!page && !FILES.includes(url.pathname)) return;
  const key = page ? '/' : url.pathname;

  e.respondWith((async () => {
    const cache = await caches.open(CACHE), saved = await cache.match(key);
    if (saved && FIXED.test(key)) return saved;
    const fresh = fetch(e.request).then(async r => {
      if (r.ok && (!page || url.pathname === '/')) await cache.put(key, r.clone());
      return r;
    });
    if (!saved) return fresh;
    e.waitUntil(fresh.catch(() => {}));
    return Promise.race([fresh.catch(() => saved), new Promise(r => setTimeout(r, WAIT, saved))]);
  })());
});
