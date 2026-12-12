/* Incrémenter ce nom à chaque modification d’un fichier du jeu précaché. */
const CACHE_NAME = 'code-secret-shell-v0.4.0';
const CACHE_PREFIX = 'code-secret-shell-';
const ROOT = new URL('./', self.location.href);
const FILES = [
  'index.html', 'style.css', 'game.js', 'app.js', 'pwa.js', 'manifest.webmanifest',
  'icons/icon.svg', 'icons/icon-192.png', 'icons/icon-512.png',
  'icons/icon-maskable-512.png', 'icons/apple-touch-icon.png'
];
const URLS = FILES.map(file => new URL(file, ROOT).href);
const INDEX = new URL('index.html', ROOT).href;
self.addEventListener('install', event => {
  event.waitUntil(caches.open(CACHE_NAME).then(cache => cache.addAll(URLS.map(url => new Request(url, { cache: 'reload' })))));
});
self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    const names = await caches.keys();
    await Promise.all(names.filter(name => name.startsWith(CACHE_PREFIX) && name !== CACHE_NAME).map(name => caches.delete(name)));
    await self.clients.claim();
  })());
});
self.addEventListener('message', event => {
  if (event.data?.type === 'ACTIVATE_UPDATE') event.waitUntil(self.skipWaiting());
});
self.addEventListener('fetch', event => {
  const url = new URL(event.request.url);
  if (event.request.method !== 'GET' || url.origin !== ROOT.origin) return;
  const isGameNavigation = event.request.mode === 'navigate' && (url.pathname === ROOT.pathname || url.pathname === new URL(INDEX).pathname);
  const canonical = new URL(url.pathname, ROOT.origin).href;
  if (!isGameNavigation && !URLS.includes(canonical)) return;
  // Les paramètres (dont test=1) restent dans l’adresse. Seul le HTML commun est mis en cache.
  event.respondWith((async () => {
    const cache = await caches.open(CACHE_NAME);
    const cached = await cache.match(isGameNavigation ? INDEX : canonical);
    return cached || fetch(event.request);
  })());
});
