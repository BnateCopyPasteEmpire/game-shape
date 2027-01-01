/* Game Shape service worker.
   RELEASE: bump VERSION to match APP_VERSION in index.html and version.json. */
const VERSION = "gs-3.20.1";
const FILES = ["./", "./index.html", "./intake.html", "./manifest.json", "./wordmark-on-light.png", "./icon-180.png", "./icon-192.png", "./icon-512.png", "./favicon.ico", "./cpe-logo.png", "./gs-mark.png", "./books.json", "./schedule-lib.js", "./profiles.js", "./manifest-mark.json", "./manifest-will.json", "./mark-badge.jpg", "./will-badge.jpg", "./brett-badge.jpg", "./epc-logo.png", "./epc-tropics.jpg", "./cpe-main.png", "./golden-badge.webp", "./month-badge.webp", "./nick-badge.jpg", "./manifest-nick.json", "./join.html", "./join-profile.js", "./manifest-join.json", "./manifest-league.json", "./wordmark-on-dark.png", "./finish-line.html", "./finish-line-icon.png", "./finish-line-wordmark.png", "./app-ecosystem.jpg", "./money.html", "./bankroll-icon.png", "./bankroll-logo.png", "./fonts/montserrat-latin-600-normal.woff2", "./fonts/montserrat-latin-800-normal.woff2", "./fonts/montserrat-latin-900-normal.woff2"];
self.addEventListener("install", e => { e.waitUntil(caches.open(VERSION).then(c => c.addAll(FILES)).catch(() => {}).then(() => self.skipWaiting())); });
self.addEventListener("activate", e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== VERSION).map(k => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener("message", e => { if (e.data === "SKIP_WAITING") self.skipWaiting(); });
/* Network first: online users always get the newest build. Offline falls back to cache.
   version.json is never cached so update checks are always fresh. */
self.addEventListener("fetch", e => {
  const url = new URL(e.request.url);
  if (e.request.method !== "GET" || url.origin !== location.origin) return;
  if (url.pathname.endsWith("version.json") || url.pathname.includes("/.netlify/functions/") || url.pathname.endsWith(".m4a")) return;
  // Pages and code: network first (always fresh). Only real page loads fall back to the app shell when offline.
  // Images: cache first, then network. A failed image never gets the HTML page back (that caused the "?" boxes).
  const isImg = e.request.destination === "image" || /\.(png|jpe?g|webp|gif|svg|ico)$/i.test(url.pathname);
  if (isImg) {
    e.respondWith(caches.match(e.request, { ignoreSearch: true }).then(hit => hit || fetch(e.request).then(r => { if (r.ok) { const c = r.clone(); caches.open(VERSION).then(x => x.put(e.request, c)); } return r; })));
    return;
  }
  e.respondWith(fetch(e.request).then(r => { if (r.ok) { const c = r.clone(); caches.open(VERSION).then(x => x.put(e.request, c)); } return r; })
    .catch(() => caches.match(e.request).then(r => r || (e.request.mode === "navigate" ? caches.match("./index.html") : Response.error()))));
});
