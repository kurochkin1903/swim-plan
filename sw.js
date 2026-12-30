/* Работа без интернета. При обновлении сайта меняй V здесь и ?v= в index.html. */
const V = "3.0", CACHE = "swim-" + V;
const CORE = ["./", "app.css?v=" + V, "data.js?v=" + V, "plan.js?v=" + V, "season.js?v=" + V, "figures.js?v=" + V, "app.js?v=" + V,
  "fonts/sofia-cyrillic.woff2", "fonts/sofia-latin.woff2", "fonts/onest-cyrillic.woff2", "fonts/onest-latin.woff2",
  "manifest.webmanifest", "icons/icon.svg", "icons/icon-192.png"];

self.addEventListener("install", e => e.waitUntil(caches.open(CACHE).then(c => c.addAll(CORE.map(u => new Request(u, {cache: "reload"})))).then(() => self.skipWaiting())));
self.addEventListener("activate", e => e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith("swim-") && k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())));

self.addEventListener("fetch", e => {
  const u = new URL(e.request.url);
  if (e.request.method !== "GET" || u.origin !== location.origin) return;
  if (e.request.mode === "navigate") {
    /* Страница всегда свежая из сети; копия нужна, только если сети нет */
    e.respondWith(fetch(e.request).then(r => { if (r.ok && /\/(index\.html)?$/.test(u.pathname)) { const c = r.clone(); caches.open(CACHE).then(x => x.put("./", c)); } return r; }).catch(() => caches.match("./")));
    return;
  }
  e.respondWith(caches.match(e.request).then(hit => hit || fetch(e.request)));
});
