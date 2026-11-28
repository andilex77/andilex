// Mode hors ligne : la carte et toutes ses photos restent sur l'iPad si le Wi-Fi coupe.
// - menu.json : réseau d'abord (pour avoir les prix du jour), sinon la dernière version gardée
// - pages, logo, polices, photos Shopify : servis depuis l'iPad, rafraîchis en arrière-plan
const SHELL = 'carte-shell-v1';
const PHOTOS = 'carte-photos-v1';
const SHELL_FILES = ['./', 'index.html', 'logo.png', 'icon.svg', 'apple-touch-icon.png', 'manifest.webmanifest', 'menu.json',
  'https://cdnjs.cloudflare.com/ajax/libs/qrcode-generator/1.4.4/qrcode.min.js'];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(SHELL).then((c) => c.addAll(SHELL_FILES)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== SHELL && k !== PHOTOS).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

async function networkFirst(req) {
  const cache = await caches.open(SHELL);
  try {
    const res = await fetch(req);
    if (res.ok) cache.put(new URL(req.url).pathname.endsWith('menu.json') ? 'menu.json' : req, res.clone());
    return res;
  } catch {
    return (await cache.match('menu.json')) || Response.error();
  }
}

async function staleWhileRevalidate(req, name) {
  const cache = await caches.open(name);
  const hit = await cache.match(req, { ignoreVary: true });
  const fresh = fetch(req)
    // la feuille Google Fonts arrive en réponse « opaque » : on la garde quand même
    .then((res) => { if (res.ok || (res.type === 'opaque' && name === SHELL)) cache.put(req, res.clone()); return res; })
    .catch(() => hit || Response.error());
  return hit || fresh;
}

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.pathname.endsWith('/menu.json')) return e.respondWith(networkFirst(req));
  if (url.hostname === 'cdn.shopify.com') return e.respondWith(staleWhileRevalidate(req, PHOTOS));
  if (req.mode === 'navigate') return e.respondWith(staleWhileRevalidate(new Request('index.html'), SHELL));
  if (url.origin === location.origin || /fonts\.(googleapis|gstatic)\.com|cdnjs\.cloudflare\.com/.test(url.hostname))
    return e.respondWith(staleWhileRevalidate(req, SHELL));
});

// La page envoie la liste des photos : on télécharge celles qui manquent, et on oublie les anciennes.
self.addEventListener('message', (e) => {
  if (e.data?.type !== 'photos') return;
  e.waitUntil((async () => {
    const cache = await caches.open(PHOTOS);
    const wanted = new Set(e.data.urls);
    for (const req of await cache.keys()) if (!wanted.has(req.url)) await cache.delete(req);
    for (const u of wanted) {
      if (await cache.match(u)) continue;
      try { const res = await fetch(u, { mode: 'cors' }); if (res.ok) await cache.put(u, res); } catch {}
    }
  })());
});
