const CACHE_NAME = "chabad-kodesh-v27";
const CACHE_PREFIX = "chabad-kodesh-"; // shared origin efi770.github.io: never touch other apps' caches
const FILES_TO_CACHE = [
  "./",
  "./index.html",
  "./manifest.webmanifest",
  "./a11y.js",
  "./accessibility.html",
  "./logo-192.png",
  "./logo-512.png",
  "./icon-180.png",
  "./icon-192.png",
  "./icon-512.png",
  "./content.json",
  "./weekly-teaching.mjs",
  "./pinned-event.mjs?v=3",
  "./parasha-key.mjs",
  "./media/rebbe-portrait.jpg"
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(FILES_TO_CACHE.map((path) => new Request(path, { cache: "reload" }))))
  );
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.map((k) => (k.startsWith(CACHE_PREFIX) && k !== CACHE_NAME ? caches.delete(k) : null)))
    )
  );
  self.clients.claim();
});

self.addEventListener("fetch", (event) => {
  const req = event.request;
  const url = new URL(req.url);
  const isHTML = req.mode === "navigate" || (req.headers.get("accept") || "").includes("text/html");
  const isCatalog = url.pathname.endsWith("content.json") || url.pathname.endsWith("prices.json");

  const isTeachingData = url.origin === self.location.origin &&
    /\/data\/(israel-parasha-schedule|approved-parasha-teachings)\.json$/.test(url.pathname);
  const isPinnedEventData = url.origin === self.location.origin &&
    url.pathname === new URL('./data/pinned-event.json', self.location.href).pathname;
  // An event may have been cancelled. Don't show a cached schedule offline.
  if (isTeachingData || isPinnedEventData) return;

  // Use the network first for site content so home-screen installs receive updates.
  if (isHTML || isCatalog) {
    event.respondWith(
      fetch(req)
        .then((res) => {
          if (res.ok) {
            const copy = res.clone();
            event.waitUntil(caches.open(CACHE_NAME).then((cache) => cache.put(req, copy)));
          }
          return res;
        })
        .catch(async () => {
          const cache = await caches.open(CACHE_NAME);
          return (await cache.match(req)) || (isHTML && await cache.match("./index.html")) || Response.error();
        })
    );
    return;
  }

  event.respondWith(
    caches.match(req).then((cached) => cached || fetch(req))
  );
});
