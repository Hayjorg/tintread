// Lets the game open without internet. Online, everything still comes from the site, so a new build shows up
// at once; the saved copy is only used when the site can't be reached. A game file missing from this list
// would be missing offline: add new ones here (tests/offline-site.mjs checks).
const CACHE = 'tintread';
const FILES = ['./', 'game.js', 'qrcode.js', 'peerjs.min.js', 'aimcam.js', 'aimcam-worker.js', 'vendor/aruco.js', 'version.json',
  'fonts/bungee.woff2', 'fonts/rubik.woff2', 'manifest.webmanifest', 'icons/icon-180.png', 'icons/icon-192.png', 'icons/icon-512.png'];

// Fetch every file first and store them only if all arrived, so the saved copy is never half old, half new.
async function save() {
  const got = await Promise.all(FILES.map(async f => { const r = await fetch(f, { cache: 'no-cache' }); if (!r.ok) throw new Error(f); return [f, r]; }));
  const c = await caches.open(CACHE);
  await Promise.all(got.map(([f, r]) => c.put(f, r)));
}
async function saved(req) {
  const c = await caches.open(CACHE);
  return (req.mode === 'navigate' && c.match('./')) || c.match(req, { ignoreSearch: true });
}
async function answer(req) {
  // a wifi with no internet behind it can hang instead of failing, so a page load waits only so long
  const wait = req.mode === 'navigate' ? 4000 : 10000;
  const late = new Promise((_, bad) => setTimeout(() => bad(new Error('slow')), wait));
  try { return await Promise.race([fetch(req), late]); }
  catch (e) { return (await saved(req)) || Response.error(); }
}
self.addEventListener('install', e => { self.skipWaiting(); e.waitUntil(save()); });
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));
self.addEventListener('message', e => { if (e.data === 'save') e.waitUntil(save().then(() => e.source.postMessage('saved')).catch(() => {})); });
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url), home = new URL('./', self.location).pathname;
  if (e.request.method !== 'GET' || u.origin !== self.location.origin) return;
  if (e.request.mode === 'navigate' && u.pathname !== home && u.pathname !== home + 'index.html') return;
  e.respondWith(answer(e.request));
});
