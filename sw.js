// Service worker: guarda a app em cache para funcionar offline.
// A versão muda a cada release, o que faz o browser instalar o worker novo.
const VERSION = 'v0.2.0';
const CACHE = `afinador-${VERSION}`;

const ASSETS = [
  './',
  'index.html',
  'styles.css',
  'manifest.webmanifest',
  'js/app.js',
  'js/settings.js',
  'js/updater.js',
  'js/version.js',
  'js/tuner.js',
  'js/audio.js',
  'js/pitch.js',
  'js/notes.js',
  'js/metronome.js',
  'js/wakelock.js',
  'js/changelog.js',
  'js/shortcuts.js',
  'js/strobe.js',
  'js/piano.js',
  'js/intonation.js',
  'js/i18n.js',
  'icons/icon-192.png',
  'icons/icon-512.png',
  'icons/apple-touch-icon.png',
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE).then((cache) => cache.addAll(ASSETS.map((u) => new Request(u, { cache: 'reload' }))))
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k.startsWith('afinador-') && k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('message', (event) => {
  if (event.data && event.data.type === 'SKIP_WAITING') self.skipWaiting();
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  const url = new URL(req.url);
  if (req.method !== 'GET' || url.origin !== self.location.origin) return;
  // O Safari pede vídeo por partes (Range): deixa ir direto à rede.
  if (url.pathname.endsWith('.mp4')) return;

  event.respondWith(
    caches.match(req, { ignoreSearch: true }).then((hit) => hit || fetch(req))
  );
});
