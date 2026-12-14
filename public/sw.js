const APP_SHELL_CACHE = "zero-harm-shell-v29";
const APP_SHELL_ASSETS = [
  "/",
  "/manifest.webmanifest",
  "/icon.png",
  "/css/app.css",
  "/js/app.js",
  "/js/auth.js",
  "/js/config.js",
  "/js/api.js",
  "/js/dashboard.js",
  "/js/kpi.js",
  "/js/renderer.js",
  "/js/validator.js",
  "/js/signature.js",
  "/js/ui.js",
  "/js/data/master-data.js",
  "/js/data/meram-forms.js",
  "/js/data/hse-forms.js",
  "/js/data/adnoc-forms.js",
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(APP_SHELL_CACHE).then((cache) => cache.addAll(APP_SHELL_ASSETS))
  );
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(
        keys
          .filter((key) => key !== APP_SHELL_CACHE)
          .map((oldKey) => caches.delete(oldKey))
      )
    )
  );
  self.clients.claim();
});

self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (req.method !== "GET") return;

  const url = new URL(req.url);
  if (url.pathname.startsWith("/api/")) return;

  if (req.mode === "navigate") {
    event.respondWith(
      fetch(req)
        .then((networkRes) => {
          if (networkRes && networkRes.status === 200) {
            const copy = networkRes.clone();
            caches.open(APP_SHELL_CACHE).then((cache) => cache.put("/index.html", copy));
          }
          return networkRes;
        })
        .catch(() => caches.match("/"))
    );
    return;
  }

  if (url.origin === self.location.origin) {
    if (url.pathname === "/icon.png" || url.pathname.startsWith("/js/data/")) {
      event.respondWith(
        caches.match(req).then(
          (cached) =>
            cached ||
            fetch(req).then((networkRes) => {
              if (networkRes && networkRes.status === 200) {
                const copy = networkRes.clone();
                caches.open(APP_SHELL_CACHE).then((cache) => cache.put(req, copy));
              }
              return networkRes;
            })
        )
      );
      return;
    }

    event.respondWith(
      fetch(req)
        .then((networkRes) => {
          if (networkRes && networkRes.status === 200) {
            const copy = networkRes.clone();
            caches.open(APP_SHELL_CACHE).then((cache) => cache.put(req, copy));
          }
          return networkRes;
        })
        .catch(() => caches.match(req))
    );
  }
});
