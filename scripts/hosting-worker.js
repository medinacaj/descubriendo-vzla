// PATHS contiene solo archivos del sitio público, nunca el panel ni la API.
const publicFiles = new Set(PATHS);
const cacheName = NAMESPACE + REVISION;
const pathFor = (file) => BASE + file.replace(/(^|\/)index\.html$/, "$1");

self.addEventListener("install", (event) => {
  event.waitUntil(
    (async () => {
      const cache = await caches.open(cacheName);
      await cache.addAll(
        SHELL.map((file) => new Request(pathFor(file), { cache: "reload" })),
      );
      await self.skipWaiting();
    })(),
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    (async () => {
      const keys = await caches.keys();
      await Promise.all(
        keys
          .filter((key) => key.startsWith(NAMESPACE) && key !== cacheName)
          .map((key) => caches.delete(key)),
      );
      await self.clients.claim();
    })(),
  );
});

self.addEventListener("fetch", (event) => {
  const request = event.request;
  const url = new URL(request.url);
  if (
    request.method !== "GET" ||
    url.origin !== self.location.origin ||
    !url.pathname.startsWith(BASE) ||
    request.headers.has("Authorization") ||
    request.headers.has("Range")
  )
    return;
  const file =
    url.pathname.slice(BASE.length) +
    (url.pathname.endsWith("/") ? "index.html" : "");
  if (!publicFiles.has(file)) return;
  const key = pathFor(file);
  event.respondWith(
    (async () => {
      try {
        const response = await fetch(request);
        if (
          !url.search &&
          response.status === 200 &&
          !response.redirected &&
          !/no-store|private/i.test(response.headers.get("Cache-Control") || "")
        ) {
          const copy = response.clone();
          event.waitUntil(
            caches.open(cacheName).then((cache) => cache.put(key, copy)),
          );
        }
        return response;
      } catch {
        const cache = await caches.open(cacheName);
        const hit = await cache.match(key);
        if (hit) return hit;
        if (request.mode === "navigate")
          return (await cache.match(BASE)) || Response.error();
        return Response.error();
      }
    })(),
  );
});
