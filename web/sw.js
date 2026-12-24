// VESSELS — Offline-First Mobile PWA Service Worker
// Caches the app shell, verbatim story.json, sprites, and manga plates immediately,
// and caches chapter MP3 audio progressively when listened to.

const CACHE = 'vessels-v2';
const CORE_ASSETS = [
  './',
  './index.html',
  './styles.css',
  './manifest.webmanifest',
  './src/main.js',
  './src/annotations.js',
  './src/audio.js',
  './src/sprites.js',
  './src/storyboard.js',
  './src/world.js',
  './data/story.json',
  './assets/images/cover.webp',
  './assets/images/cover.jpg',
  './assets/images/icon-192.png',
  './assets/images/icon-512.png',
  './assets/audio/narration/manifest.json',
  './assets/audio/page_turn.mp3',
  './assets/panels/panel_prologue_hole.webp',
  './assets/panels/panel_nick_sleep.webp',
  './assets/panels/panel_varadan_well.webp',
  './assets/panels/panel_mirror_possession.webp',
  './assets/panels/panel_storm_house.webp',
  './assets/panels/panel_kitchen_geok2.webp',
  './assets/panels/panel_sins_wrath_envy.webp',
  './assets/panels/panel_sins_sloth_greed.webp',
  './assets/panels/panel_mirror_world_devil.webp',
  './assets/panels/panel_ending_hole.webp',
];

self.addEventListener('install', (e) => {
  e.waitUntil(
    caches.open(CACHE)
      .then((c) => c.addAll(CORE_ASSETS).catch(() => {}))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  // Pass Range requests straight to network so MP3/OGG seeking stays crisp
  if (req.headers.has('range')) return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;

  e.respondWith(
    caches.match(req).then((cached) => {
      if (cached) return cached;
      return fetch(req).then((res) => {
        if (res.ok && res.status === 200) {
          const copy = res.clone();
          // Don't bloat cache with 11MB bg drone unless small enough
          if (!url.pathname.endsWith('bg_music.ogg')) {
            caches.open(CACHE).then((c) => c.put(req, copy)).catch(() => {});
          }
        }
        return res;
      }).catch(() => cached);
    })
  );
});
