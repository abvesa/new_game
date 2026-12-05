// Offline cache: cache-first for the game shell. Bump VERSION when files change.
const VERSION = 'sigil-v12';
const FILES = ['./', './index.html', './style.css', './manifest.webmanifest',
  './js/util.js', './js/data.js', './js/logic.js', './js/skills.js', './js/map.js', './js/ai.js', './js/loot.js', './js/craft.js', './js/ascend.js', './js/story.js', './js/campaign.js', './js/descent.js',
  './js/sprites.js', './js/audio.js', './js/render.js', './js/ui.js', './js/workshop.js', './js/storyui.js', './js/descentui.js', './js/mobile.js',
  './icons/icon-192.png', './icons/icon-512.png', './icons/icon-maskable-512.png'];
self.addEventListener('install', (e) => { e.waitUntil(caches.open(VERSION).then((c) => c.addAll(FILES)).then(() => self.skipWaiting())); });
self.addEventListener('activate', (e) => { e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== VERSION).map((k) => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET') return;
  e.respondWith(caches.match(e.request).then((hit) => hit || fetch(e.request).then((res) => {
    const copy = res.clone();
    caches.open(VERSION).then((c) => c.put(e.request, copy)).catch(() => {});
    return res;
  }).catch(() => caches.match('./index.html'))));
});
