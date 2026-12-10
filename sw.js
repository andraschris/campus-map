/* Χάρτης Πανεπιστημιούπολης – λειτουργία χωρίς σήμα.
   Σελίδα & κώδικας: πρώτα από το δίκτυο (για άμεσες ενημερώσεις), αλλιώς από το κινητό.
   Σημεία (data.json): πρώτα από το δίκτυο, αλλιώς η τελευταία αποθηκευμένη έκδοση.
   Φωτογραφίες, PDF, βιβλιοθήκες: από το κινητό αν υπάρχουν (έχουν μοναδικά ονόματα).
   Χάρτης: κρατιούνται τα κομμάτια που έχει ήδη δει ο χρήστης (όχι μαζική λήψη). */
const V = "cm-1";
const SHELL = "shell-" + V, DATA = "data-" + V, MEDIA = "media-" + V, TILES = "tiles-" + V;
const KEEP = [SHELL, DATA, MEDIA, TILES];
const MAX_TILES = 1500;

self.addEventListener("install", e => {
  e.waitUntil(caches.open(SHELL).then(c => Promise.all(["./", "./manifest.webmanifest", "./icon-192.png", "./icon-512.png"]
    .map(u => c.add(u).catch(() => {})))).then(() => self.skipWaiting()));
});
self.addEventListener("activate", e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => !KEEP.includes(k)).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});

const timeout = (p, ms) => Promise.race([p, new Promise((_, rej) => setTimeout(() => rej(new Error("timeout")), ms))]);
async function networkFirst(req, cacheName, key, ms = 5000) {
  const c = await caches.open(cacheName);
  try {
    const r = await timeout(fetch(req), ms);
    if (r && r.ok) c.put(key || req, r.clone());
    return r;
  } catch (err) {
    return (await c.match(key || req)) || (await c.match(req, { ignoreSearch: true })) || Response.error();
  }
}
async function cacheFirst(req, cacheName, limit) {
  const c = await caches.open(cacheName);
  const hit = await c.match(req); if (hit) return hit;
  const r = await fetch(req);
  if (r && (r.ok && r.type !== "opaque")) {          // αδιαφανείς απαντήσεις δεν κρατιούνται (πιάνουν πολύ χώρο)
    await c.put(req, r.clone());
    if (limit && Math.random() < 0.05) { const ks = await c.keys(); for (const k of ks.slice(0, Math.max(0, ks.length - limit))) await c.delete(k); }
  }
  return r;
}

self.addEventListener("fetch", e => {
  const req = e.request; if (req.method !== "GET") return;
  const u = new URL(req.url);
  if (/supabase\.co$|api\.github\.com$/.test(u.hostname)) return;                       // ζωντανά δεδομένα: μόνο δίκτυο
  if (u.origin === location.origin) {
    if (u.pathname.endsWith("/data.json")) return e.respondWith(networkFirst(req, DATA, u.origin + u.pathname, 6000));
    if (/\/(photos|files)\//.test(u.pathname)) return e.respondWith(cacheFirst(req, MEDIA));
    return e.respondWith(networkFirst(req, SHELL, null, 6000));
  }
  if (/tile\.openstreetmap\.org$|arcgisonline\.com$|opentopomap\.org$/.test(u.hostname)) return e.respondWith(cacheFirst(req, TILES, MAX_TILES).catch(() => Response.error()));
  if (/cdnjs\.cloudflare\.com$|cdn\.jsdelivr\.net$|fonts\.(googleapis|gstatic)\.com$|i\.ytimg\.com$/.test(u.hostname)) return e.respondWith(cacheFirst(req, MEDIA).catch(() => Response.error()));
});
