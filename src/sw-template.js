// Service worker: keeps a copy of every file, so the app opens with no network (installed or not).
// The build fills in FILES and VERSION (see offlinePlugin in vite.config.ts). Each new build has a new
// VERSION, so the browser swaps in the new files and drops the old copy.
const VERSION = '__VERSION__';
const FILES = __FILES__;
const CACHE = 'pawnbreak-' + VERSION;

self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(CACHE).then((cache) => cache.addAll(FILES)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k.startsWith('pawnbreak-') && k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener('fetch', (event) => {
  const request = event.request;
  if (request.method !== 'GET' || new URL(request.url).origin !== location.origin) return;
  if (request.mode === 'navigate') {
    // Pages: try the network first so a new version shows up, fall back to the saved copy.
    event.respondWith(fetch(request).catch(() => caches.match('./index.html')));
    return;
  }
  // Files: the saved copy first (they never change under the same name), else the network.
  // ignoreVary: the server may send "Vary: Origin", which would hide the copy from crossorigin requests.
  event.respondWith(caches.match(request, { ignoreVary: true }).then((hit) => hit || fetch(request)));
});
