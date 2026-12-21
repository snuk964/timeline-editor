// Case Timeline Editor offline cache. When online, the editor page is fetched fresh on every launch;
// offline, the last saved copy is used.
const CACHE = "cte-a6af052ee5bb";
const FILES = ["./", "index.html", "manifest.webmanifest", "icon-180.png", "icon-192.png", "icon-512.png", "icon-maskable-512.png"];
self.addEventListener("install", e => e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES)).then(() => self.skipWaiting())));
self.addEventListener("activate", e => e.waitUntil(caches.keys()
  .then(ks => Promise.all(ks.filter(k => k.startsWith("cte-") && k !== CACHE).map(k => caches.delete(k))))
  .then(() => self.clients.claim())));
self.addEventListener("fetch", e => {
  const r = e.request;
  if(r.method !== "GET" || new URL(r.url).origin !== location.origin) return;
  const path = new URL(r.url).pathname;
  if(r.mode === "navigate" || /\/(index\.html)?$/.test(path)){
    // The editor page: get the newest copy when online (and keep it for offline), else use the saved one.
    e.respondWith((async () => {
      try{
        const ctl = new AbortController(), t = setTimeout(() => ctl.abort(), 8000);
        const res = await fetch(new URL("index.html", self.registration.scope), {cache: "no-store", signal: ctl.signal});
        clearTimeout(t);
        if(res.ok){ const c = await caches.open(CACHE); await c.put("index.html", res.clone()); return res; }
      }catch(err){}
      return (await caches.match("index.html")) || fetch(r);
    })());
    return;
  }
  e.respondWith(caches.match(r, {ignoreSearch: true}).then(hit => hit || fetch(r)));
});
