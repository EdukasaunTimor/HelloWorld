const CACHE_NAME = "hello-pwa-v4";
const AUDIO_CACHE = "audio-cache-v1";
const ASSETS = [
  "./",
  "./index.html",
  "./catalog.json",
  "./manifest.json",
  "./icon.png"
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(ASSETS))
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(
        keys
          .filter((key) => key !== CACHE_NAME && key !== AUDIO_CACHE)
          .map((key) => caches.delete(key))
      )
    )
  );
});

function networkFirst(request, cacheKey) {
  return fetch(request)
    .then((response) => {
      if (response && response.ok) {
        const copy = response.clone();
        caches.open(CACHE_NAME).then((cache) => cache.put(cacheKey, copy));
      }
      return response;
    })
    .catch(() =>
      caches.match(request).then((cached) => cached || caches.match(cacheKey))
    );
}

self.addEventListener("fetch", (event) => {
  const url = new URL(event.request.url);
  const isCatalogRequest = url.pathname.endsWith("/catalog.json");
  const isHtmlRequest =
    event.request.mode === "navigate" ||
    (event.request.headers.get("accept") || "").includes("text/html");
  const isAudioRequest = /\.(m4a|mp3|ogg|wav)$/i.test(url.pathname);

  if (isCatalogRequest) {
    event.respondWith(networkFirst(event.request, "./catalog.json"));
    return;
  }

  if (isHtmlRequest) {
    event.respondWith(networkFirst(event.request, "./index.html"));
    return;
  }

  if (isAudioRequest) {
    event.respondWith(
      caches.open(AUDIO_CACHE).then((cache) =>
        cache.match(event.request).then((cached) => cached || fetch(event.request))
      )
    );
    return;
  }

  event.respondWith(
    caches.match(event.request).then((cached) => cached || fetch(event.request))
  );
});
