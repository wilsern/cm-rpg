/* Service worker: caches every file of the game so single-player works offline.
   The cache is named after BUILD.version (build-info.js). A new version waits until the next launch,
   or until the Parent Panel sends SKIP_WAITING. Multiplayer (M2) still needs the network. */
// Change this import revision for a published beta to force a fresh metadata fetch
// even for previously installed browsers that cache imported worker scripts.
importScripts('build-info.js?release=world2-parent.1', 'precache-list.js');
const CACHE = 'cm-rpg-' + self.CM_BUILD.version;

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(self.CM_PRECACHE.map(u => new Request(u, { cache: 'reload' })))));
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(keys => Promise.all(keys.filter(k => k.startsWith('cm-rpg-') && k !== CACHE).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});

self.addEventListener('message', e => { if (e.data === 'SKIP_WAITING') self.skipWaiting(); });

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET' || !req.url.startsWith(self.registration.scope)) return;
  if (req.mode === 'navigate') {
    const relative = new URL(req.url).pathname.slice(new URL(self.registration.scope).pathname.length);
    const page = /^parent-control(?:\/index\.html|\/)?$/.test(relative) ? './parent-control/index.html' : './index.html';
    e.respondWith(caches.match(page, { cacheName: CACHE }).then(r => r || fetch(req)));
    return;
  }
  e.respondWith(caches.match(req, { cacheName: CACHE, ignoreSearch: true }).then(r => r || fetch(req)));
});
