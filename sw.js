/* LeadTalk PH service worker: lets the app work offline after the first visit.
   Bump VERSION whenever app files change, so phones download the new version. */
const VERSION = "leadtalk-v1.3.0";
const FILES = [
  "./", "./index.html", "./manifest.webmanifest",
  "./assets/tokens.css", "./assets/app.css", "./assets/inter.woff2", "./assets/jakarta.woff2", "./assets/words.txt",
  "./js/logo.js", "./js/icons.js", "./js/content.js", "./js/grammar.js", "./js/feedback.js", "./js/store.js", "./js/app.js",
  "./icons/icon.svg", "./icons/icon-192.png", "./icons/icon-512.png", "./icons/icon-180.png",
];
self.addEventListener("install", e => {
  e.waitUntil(caches.open(VERSION).then(c => c.addAll(FILES)).then(() => self.skipWaiting()));
});
self.addEventListener("activate", e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== VERSION).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
// Use the cache first, fall back to the network, and keep the cache up to date in the background
self.addEventListener("fetch", e => {
  if (e.request.method !== "GET" || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(caches.match(e.request, { ignoreSearch: true }).then(hit => {
    const net = fetch(e.request).then(res => {
      if (res.ok) caches.open(VERSION).then(c => c.put(e.request, res.clone()));
      return res;
    }).catch(() => hit || caches.match("./index.html"));
    return hit || net;
  }));
});
