/* fliq service worker — app shell offline, image caching, share target. */
const VERSION = "v1";
const SHELL = `fliq-shell-${VERSION}`;
const PAGES = `fliq-pages-${VERSION}`;
const ASSETS = `fliq-assets-${VERSION}`;
const IMAGES = `fliq-img-${VERSION}`;
const API = `fliq-api-${VERSION}`;
const KEEP = [SHELL, PAGES, ASSETS, IMAGES, API, "fliq-share"];

const PRECACHE = ["/offline", "/library", "/watchlist", "/settings", "/play", "/manifest.webmanifest", "/icons/icon-192.png", "/icons/icon-512.png"];
const IMAGE_HOSTS = ["image.tmdb.org", "i.ytimg.com"];
const MAX_IMAGES = 400;

self.addEventListener("install", (e) => {
  e.waitUntil(
    caches.open(SHELL).then((c) => Promise.all(PRECACHE.map((u) => c.add(new Request(u, { cache: "reload" })).catch(() => {})))).then(() => self.skipWaiting()),
  );
});

self.addEventListener("activate", (e) => {
  e.waitUntil(
    (async () => {
      for (const k of await caches.keys()) if (!KEEP.includes(k)) await caches.delete(k);
      if (self.registration.navigationPreload) await self.registration.navigationPreload.enable();
      await self.clients.claim();
    })(),
  );
});

async function trim(cacheName, max) {
  const c = await caches.open(cacheName);
  const keys = await c.keys();
  for (let i = 0; i < keys.length - max; i++) await c.delete(keys[i]);
}

async function networkFirst(req, cacheName, preload) {
  const c = await caches.open(cacheName);
  try {
    const res = (await preload) || (await fetch(req));
    if (res.ok && res.type !== "opaqueredirect") c.put(req, res.clone());
    return res;
  } catch {
    return (await c.match(req)) || (await caches.match(req, { ignoreSearch: true })) || null;
  }
}

async function cacheFirst(req, cacheName) {
  const hit = await caches.match(req);
  if (hit) return hit;
  const res = await fetch(req);
  if (res.ok) (await caches.open(cacheName)).put(req, res.clone());
  return res;
}

async function staleWhileRevalidate(req, cacheName, evt) {
  const c = await caches.open(cacheName);
  const hit = await c.match(req);
  const fresh = fetch(req)
    .then((res) => {
      if (res.ok || res.type === "opaque") {
        c.put(req, res.clone()).then(() => trim(cacheName, MAX_IMAGES));
      }
      return res;
    })
    .catch(() => hit);
  if (hit) {
    evt.waitUntil(fresh);
    return hit;
  }
  return fresh;
}

/* Web Share Target: park shared files, then open the Library to import them. */
async function handleShare(req) {
  const form = await req.formData();
  const cache = await caches.open("fliq-share");
  let n = 0;
  for (const f of form.getAll("video")) {
    if (typeof f === "string") continue;
    await cache.put(`/__share/${Date.now()}-${n++}`, new Response(f, { headers: { "content-type": f.type || "video/mp4", "x-name": encodeURIComponent(f.name) } }));
  }
  return Response.redirect("/library?shared=1", 303);
}

self.addEventListener("fetch", (e) => {
  const req = e.request;
  const url = new URL(req.url);

  if (req.method === "POST" && url.origin === location.origin && url.pathname === "/library/share") {
    e.respondWith(handleShare(req));
    return;
  }
  if (req.method !== "GET") return;
  // Never intercept video/range requests — let the browser stream them directly.
  if (req.headers.has("range") || req.destination === "video" || req.destination === "audio") return;

  if (url.origin === location.origin) {
    if (url.pathname.startsWith("/_next/static/") || url.pathname.startsWith("/icons/") || /\.(woff2?|svg|png|ico)$/.test(url.pathname)) {
      e.respondWith(cacheFirst(req, ASSETS));
      return;
    }
    if (url.pathname.startsWith("/api/")) {
      e.respondWith(networkFirst(req, API).then((r) => r || new Response(JSON.stringify({ error: "offline", items: [], total: 0 }), { status: 503, headers: { "content-type": "application/json" } })));
      return;
    }
    // React Server Component payloads for client-side navigation.
    if (req.headers.get("RSC") === "1" || url.searchParams.has("_rsc")) {
      e.respondWith(networkFirst(req, PAGES).then((r) => r || Response.error()));
      return;
    }
    if (req.mode === "navigate") {
      e.respondWith(
        networkFirst(req, PAGES, e.preloadResponse).then(async (r) => r || (await caches.match("/offline")) || new Response("Offline", { status: 503 })),
      );
      return;
    }
    return;
  }

  if (IMAGE_HOSTS.includes(url.hostname) || (url.hostname === "archive.org" && url.pathname.startsWith("/services/img/"))) {
    e.respondWith(staleWhileRevalidate(req, IMAGES, e));
  }
});
