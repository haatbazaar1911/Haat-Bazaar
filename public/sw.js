const CACHE_NAME = "haat-bazaar-static-v9";
const OFFLINE_URL = "/offline.html";

function offlineResponse() {
  return new Response(
    `<!doctype html>
<html lang="hi">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="theme-color" content="#174c38">
<title>Haat Bazaar — Offline</title>
<style>
*{box-sizing:border-box}body{margin:0;min-height:100vh;display:grid;place-items:center;padding:24px;background:#f7f5ed;color:#1c3027;font-family:Arial,"Noto Sans Devanagari",sans-serif}.card{max-width:420px;padding:32px;border:1px solid #e8e4d8;border-radius:22px;background:#fffdf8;text-align:center}.mark{display:grid;place-items:center;width:64px;height:64px;margin:auto;border-radius:18px;background:#174c38;color:white;font-size:32px;font-weight:bold}.card h1{color:#174c38}.card p{line-height:1.7;color:#77796f}button{border:0;border-radius:10px;padding:12px 20px;background:#174c38;color:white;font-weight:bold}
</style>
</head>
<body><main class="card"><div class="mark">ह</div><h1>आप अभी ऑफ़लाइन हैं</h1><p>Haat Bazaar से जुड़ने के लिए इंटरनेट कनेक्शन चाहिए। अपना इंटरनेट कनेक्शन जाँचें और फिर कोशिश करें।</p><button onclick="location.reload()">फिर कोशिश करें</button></main></body>
</html>`,
    {
      status: 503,
      statusText: "Service Unavailable",
      headers: { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store" },
    }
  );
}

self.addEventListener("install", (event) => {
  event.waitUntil((async () => {
    // The worker must still install if the optional offline page cannot be cached.
    try {
      const cache = await caches.open(CACHE_NAME);
      const response = await fetch(OFFLINE_URL, { cache: "reload" });
      if (response.ok) await cache.put(OFFLINE_URL, response);
    } catch {
      // Navigation fallback below can render a built-in offline page without this cache.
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
        const liveResponse = await fetch(request, { cache: "no-store" });
        // Retry one transient origin failure before showing the offline fallback.
        if (liveResponse.status >= 500) {
          const retryResponse = await fetch(request, { cache: "reload" }).catch(() => null);
          if (retryResponse && retryResponse.status < 500) return retryResponse;
          return offlineResponse();
        }
        return liveResponse;
      } catch {
        // Prefer the branded offline page, but never return Response.error():
        // that produces the browser's generic "page couldn't load" screen.
        try {
          const cache = await caches.open(CACHE_NAME);
          const offline = await cache.match(OFFLINE_URL);
          if (offline) return offline;
        } catch {
          // Storage can be unavailable or full; use the self-contained response.
        }
        return offlineResponse();
      }
    })());
    return;
  }

  // Cache only immutable Next.js build assets and the public app icon.
  if (url.pathname.startsWith("/_next/static/") || url.pathname === "/icon.svg") {
    event.respondWith((async () => {
      let cache = null;
      let cached = null;
      // Cache Storage is optional: a quota/private-mode error must never block
      // the normal network request for a JS/CSS chunk.
      try {
        cache = await caches.open(CACHE_NAME);
        cached = await cache.match(request);
      } catch {
        cache = null;
      }

      if (cached) {
        // Refresh the cached immutable asset in the background when possible.
        event.waitUntil((async () => {
          try {
            const response = await fetch(request);
            if (response.ok && cache) await cache.put(request, response.clone());
          } catch {
            // Keep the already cached asset when the network is unavailable.
          }
        })());
        return cached;
      }

      const response = await fetch(request);
      if (response.ok && cache) {
        try {
          await cache.put(request, response.clone());
        } catch {
          // Return the network response even if the cache is full/unavailable.
        }
      }
      return response;
    })());
  }
});


self.addEventListener("push", (event) => {
  let payload = {};
  try {
    payload = event.data ? event.data.json() : {};
  } catch {
    payload = { body: event.data?.text?.() ?? "" };
  }
  const title = typeof payload.title === "string" ? payload.title : "Haat Bazaar";
  const options = {
    body: typeof payload.body === "string" ? payload.body : "You have a new order.",
    icon: "/icon.svg?v=2",
    badge: "/icon.svg?v=2",
    tag: typeof payload.tag === "string" ? payload.tag : "haat-bazaar-order",
    renotify: true,
    requireInteraction: true,
    data: { url: typeof payload.url === "string" ? payload.url : "/" },
  };
  event.waitUntil(self.registration.showNotification(title, options));
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  event.waitUntil((async () => {
    const data = event.notification.data ?? {};
    let target;
    try {
      const requested = new URL(typeof data.url === "string" ? data.url : "/", self.location.origin);
      // Only navigate to the two authenticated dashboards that receive order alerts.
      const allowedPath = requested.pathname === "/admin" || requested.pathname === "/shop";
      target = allowedPath && requested.origin === self.location.origin
        ? requested
        : new URL("/", self.location.origin);
    } catch {
      target = new URL("/", self.location.origin);
    }

    // Open a clean top-level navigation instead of navigating a possibly stale
    // Next.js/PWA window. This avoids carrying a broken client-side route state
    // from the page that happened to be open when the push arrived.
    try {
      const opened = await self.clients.openWindow(target.href);
      if (opened) return await opened.focus();
    } catch {
      // Some browsers may refuse a new window; use an existing same-origin app.
    }

    const windows = await self.clients.matchAll({ type: "window", includeUncontrolled: true });
    const existing = windows.find((client) => {
      try { return new URL(client.url).origin === self.location.origin; } catch { return false; }
    });
    if (existing) {
      try {
        await existing.navigate(target.href);
        return await existing.focus();
      } catch {
        return existing.focus();
      }
    }
    return undefined;
  })());
});
