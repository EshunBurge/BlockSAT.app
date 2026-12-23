/* BlockSAT service worker: makes the site and game work offline. Bump VERSION when shipping changes. */
const VERSION = "2026-12-23.1";
const CACHE = "blocksat-" + VERSION;
const SHELL = [
  "./", "index.html", "play/", "lab.html", "download.html", "about.html", "privacy.html", "terms.html", "404.html", "offline.html",
  "manifest.webmanifest", "assets/site.css", "assets/game.css", "assets/lab.css", "assets/site.js", "assets/game.js", "assets/lab.js", "assets/fx.js", "assets/engine.js",
  "assets/logo.png", "assets/icon-192.png", "assets/icon-512.png", "assets/apple-touch-icon.png"
];

self.addEventListener("install", (event) => {
  event.waitUntil(caches.open(CACHE).then((c) => Promise.all(SHELL.map((u) => c.add(new Request(u, { cache: "reload" })).catch(() => {})))));
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((keys) => Promise.all(keys.filter((k) => k.startsWith("blocksat-") && k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim())
  );
});

self.addEventListener("message", (event) => { if (event.data === "SKIP_WAITING") self.skipWaiting(); });

self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  // Never cache GitHub's API (release info must be live).
  if (url.hostname === "api.github.com") return;

  // Pages: network first so updates show up, cache when offline.
  if (req.mode === "navigate") {
    event.respondWith(
      fetch(req).then((res) => { const copy = res.clone(); caches.open(CACHE).then((c) => c.put(req, copy)); return res; })
        .catch(() => caches.match(req, { ignoreSearch: true }).then((hit) => hit || caches.match("offline.html")))
    );
    return;
  }

  // Everything else (own files and Google Fonts): serve from cache, refresh in the background.
  if (url.origin === location.origin || url.hostname === "fonts.googleapis.com" || url.hostname === "fonts.gstatic.com") {
    event.respondWith(
      caches.match(req).then((hit) => {
        const refresh = fetch(req).then((res) => {
          if (res && (res.ok || res.type === "opaque")) { const copy = res.clone(); caches.open(CACHE).then((c) => c.put(req, copy)); }
          return res;
        }).catch(() => hit);
        return hit || refresh;
      })
    );
  }
});
