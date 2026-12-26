// Network-first for documents so a fresh deploy is never masked by a
// stale cached HTML shell referencing deleted chunks (which renders as
// "This page couldn't load"). Hashed static assets are cache-first:
// their URLs change whenever their contents do.
const CACHE_NAME = "wikinder-data-v4";

self.addEventListener("install", () => {
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(keys.filter((key) => key !== CACHE_NAME).map((key) => caches.delete(key))),
      ),
  );
  self.clients.claim();
});

self.addEventListener("fetch", (event) => {
  const url = new URL(event.request.url);
  if (event.request.method !== "GET" || url.origin !== self.location.origin) return;
  const isHashedAsset = url.pathname.includes("/_next/static/");
  if (!isHashedAsset) {
    // Documents and everything else: network first, cache as offline
    // fallback only. Never serve a stale shell while online.
    event.respondWith(
      fetch(event.request)
        .then((response) => {
          if (event.request.mode === "navigate" && response.ok) {
            const copy = response.clone();
            void caches.open(CACHE_NAME).then((cache) => cache.put("./", copy));
          }
          return response;
        })
        .catch(() => caches.match("./")),
    );
    return;
  }
  event.respondWith(
    caches.match(event.request).then(
      (cached) =>
        cached ??
        fetch(event.request).then((response) => {
          const copy = response.clone();
          void caches.open(CACHE_NAME).then((cache) => cache.put(event.request, copy));
          return response;
        }),
    ),
  );
});
