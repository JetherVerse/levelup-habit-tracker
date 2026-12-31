// LevelUp service worker: offline app shell, offline fallback and background sync.
// Supabase data calls are never cached. Queued changes live in IndexedDB (js/store.js).
importScripts("/config.js", "/js/store.js");
const VERSION = "levelup-v4";
const SHELL = ["/", "/index.html", "/offline.html", "/styles.css", "/config.js", "/js/icons.js", "/js/brand.js", "/js/store.js", "/js/app.js",
  "/manifest.webmanifest", "/icons/icon.svg", "/icons/icon-192.png", "/icons/icon-512.png", "/icons/maskable-512.png", "/icons/apple-touch-icon.png", "/icons/favicon-32.png"];

self.addEventListener("install", e => {
  e.waitUntil(caches.open(VERSION).then(c => c.addAll(SHELL)).then(() => self.skipWaiting()));
});
self.addEventListener("activate", e => {
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k !== VERSION).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});
self.addEventListener("fetch", e => {
  const req = e.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  const font = /fonts\.(googleapis|gstatic)\.com$/.test(url.hostname);
  if (url.origin !== location.origin && !font) return;
  if (req.mode === "navigate") {
    e.respondWith(fetch(req).then(r => { if (r.ok) { const copy = r.clone(); caches.open(VERSION).then(c => c.put("/index.html", copy)); } return r; })
      .catch(() => caches.match("/index.html").then(hit => hit || caches.match("/offline.html"))));
    return;
  }
  // stale-while-revalidate for shell assets and fonts
  e.respondWith(caches.match(req, {ignoreSearch: !font}).then(hit => {
    const net = fetch(req).then(r => { if (r.ok || r.type === "opaque") { const copy = r.clone(); caches.open(VERSION).then(c => c.put(req, copy)); } return r; }).catch(() => hit);
    return hit || net;
  }));
});
// Background Sync: send queued changes when the connection returns, even with the app closed.
self.addEventListener("sync", e => {
  if (e.tag !== "levelup-sync") return;
  e.waitUntil(self.LU_STORE.flush().then(async out => {
    if (out.error === "network") throw new Error("retry later");
    if (out.sent || out.dropped) {
      const cs = await self.clients.matchAll({type: "window"});
      cs.forEach(c => c.postMessage({type: "synced", sent: out.sent}));
    }
  }));
});
