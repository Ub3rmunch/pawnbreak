// Service worker: keeps a copy of every file, so the app opens with no network (installed or not).
// The build fills in FILES and VERSION (see offlinePlugin in vite.config.ts). Each new build has a new
// VERSION, so the browser swaps in the new files and drops the old copy.
const VERSION = 'a29f4d9912b9';
const FILES = [
 "./",
 "./index.html",
 "./assets/index-DiL9nXVF.js",
 "./assets/index-CabXliY7.css",
 "./fonts/LICENSE-Archivo.txt",
 "./fonts/LICENSE-Atkinson-Hyperlegible.txt",
 "./fonts/archivo-subset.woff2",
 "./fonts/atkinson-400.woff2",
 "./fonts/atkinson-700.woff2",
 "./icon-192.png",
 "./icon-512.png",
 "./logo.svg",
 "./manifest.webmanifest"
];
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
