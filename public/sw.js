const CACHE_NAME = "haat-bazaar-static-v2";
const OFFLINE_URL = "/offline.html";

self.addEventListener("install", (event) => {
  event.waitUntil((async () => {
    // Keep installation independent of optional assets: a missing icon must not
    // prevent the worker from taking control of the installed app.
    const cache = await caches.open(CACHE_NAME);
    try {
      const response = await fetch(OFFLINE_URL, { cache: "reload" });
      if (response.ok) await cache.put(OFFLINE_URL, response);
    } catch {
      // The worker can still activate; navigation failures will use Response.error().
    }
    await self.skipWaiting();
  })());
});

self.addEventListener("activate", (event) => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter((key) => key.startsWith("haat-bazaar-static-") && key !== CACHE_NAME).map((key) => caches.delete(key)));
    await self.clients.claim();
  })());
});

self.addEventListener("fetch", (event) => {
  const request = event.request;
  if (request.method !== "GET") return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;

  // Always request live HTML first. Never cache pages that can contain account,
  // wallet, address, cart, or other customer-specific information.
  if (request.mode === "navigate") {
    event.respondWith((async () => {
      try {
        return await fetch(request);
      } catch {
        const cache = await caches.open(CACHE_NAME);
        const offline = await cache.match(OFFLINE_URL);
        return offline || Response.error();
      }
    })());
    return;
  }

  // Cache only immutable Next.js build assets and the public app icon.
  if (url.pathname.startsWith("/_next/static/") || url.pathname === "/icon.svg") {
    event.respondWith((async () => {
      const cache = await caches.open(CACHE_NAME);
      const cached = await cache.match(request);
      const update = fetch(request).then((response) => {
        if (response.ok) cache.put(request, response.clone());
        return response;
      });
      return cached || update;
    })());
  }
});
