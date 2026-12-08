// Offline copy of the trip page. Network first, saved copy if there's no signal.
const CACHE = "trip-v1";
const SCOPE = new URL("./", self.registration.scope).href;

self.addEventListener("install", e => {
  self.skipWaiting();
  e.waitUntil(caches.open(CACHE).then(c => c.addAll([
    new Request(SCOPE, { cache: "reload" }),
    new Request("apple-touch-icon.png", { cache: "reload" })
  ])));
});

self.addEventListener("activate", e => e.waitUntil(self.clients.claim()));

self.addEventListener("fetch", e => {
  const r = e.request;
  if (r.method !== "GET") return;
  const u = new URL(r.url);
  if (u.origin !== location.origin || !r.url.startsWith(SCOPE)) return;
  const nav = r.mode === "navigate" || u.pathname.endsWith("/") || u.pathname.endsWith("/index.html");
  const key = nav ? SCOPE : u.origin + u.pathname;
  const cP = caches.open(CACHE);
  let putP = Promise.resolve();
  const netP = fetch(u.origin + u.pathname, { cache: "no-store", credentials: "same-origin" }).then(res => {
    if (res.ok) { const copy = res.clone(); putP = cP.then(c => c.put(key, copy)); }
    return res;
  });
  e.waitUntil(netP.then(() => putP).catch(() => {}));
  e.respondWith((async () => {
    const c = await cP;
    const saved = await c.match(key, { ignoreSearch: true });
    if (!saved) return netP;
    const slow = new Promise(res => setTimeout(() => res(saved), 4000));
    return Promise.race([netP.then(res => res.ok ? res : saved), slow]).catch(() => saved);
  })());
});
