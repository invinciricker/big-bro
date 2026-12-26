// Keeps the app on the phone, so it opens fast and without a connection, and updates in one piece.
// VERSION is written by stamp.mjs. A new value is what tells every phone that there is a new version.
const VERSION = '17d37c34e9';
const APP = 'bigbro-app-' + VERSION, PICTURES = 'bigbro-pictures';
const FILES = ['./', 'app.css', 'manifest.webmanifest', 'fonts/archivo.woff2', 'icons/icon-192.png',
  'js/app.js', 'js/both.js', 'js/claude.js', 'js/config.js', 'js/guide.js', 'js/keys.js', 'js/look.js', 'js/private.js', 'js/scenes.js', 'js/screens.js', 'js/sms.js', 'js/store.js',
  'img/bead-red.webp', 'img/bead-pink.webp', 'img/bead-ink.webp', 'img/bead-blue.webp', 'img/bead-white.webp', 'img/bead-clay.webp', 'img/bead-clayb.webp',
  'img/n-mug.webp', 'img/n-stairs.webp', 'img/n-signpost.webp', 'img/n-coins.webp', 'img/n-diary.webp', 'img/lock.webp'];

addEventListener('install', e => e.waitUntil((async () => {
  const box = await caches.open(APP);
  await box.addAll(FILES.map(f => new Request(f, {cache: 'reload'})));
  await skipWaiting();
})()));

// other apps live at the same address, so only this app's own old copies are cleared
addEventListener('activate', e => e.waitUntil((async () => {
  for (const name of await caches.keys()) if (name.startsWith('bigbro-app-') && name !== APP) await caches.delete(name);
  await clients.claim();
})()));

addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin) return;
  e.respondWith(e.request.mode === 'navigate' ? page(e.request) : u.pathname.includes('/img/') ? picture(e.request) : file(e.request));
});
async function page(req) { return await (await caches.open(APP)).match('./') || fetch(req); }
async function file(req) { return await (await caches.open(APP)).match(req, {ignoreSearch: true}) || fetch(req); }
async function picture(req) {
  const hit = await (await caches.open(APP)).match(req) || await (await caches.open(PICTURES)).match(req);
  if (hit) return hit;
  const r = await fetch(req);
  if (r.ok && r.status === 200) (await caches.open(PICTURES)).put(req, r.clone());
  return r;
}
