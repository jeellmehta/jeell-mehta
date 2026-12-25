const CACHE_NAME = "personal-links-offline-v6";
const RUNTIME_CACHE_NAME = "personal-links-runtime-v6";
const MAX_RUNTIME_ENTRIES = 80;

const CORE_ASSETS = [
  "./",
  "./index.html",
  "./styles.css",
  "./script.js",
  "./sync-config.js",
  "./manifest.json",
  "./logos/ai-studio.png",
  "./logos/air-suvidha.png",
  "./logos/arena-ai.png",
  "./logos/apple-touch-icon.png",
  "./logos/deepwiki.png",
  "./logos/designprompts.svg",
  "./logos/digi-yatra.ico",
  "./logos/facebook.png",
  "./logos/fti-ttp.png",
  "./logos/gitdiagram.svg",
  "./logos/github.svg",
  "./logos/github1s.svg",
  "./logos/gitingest.svg",
  "./logos/gitreverse.png",
  "./logos/google-new.svg",
  "./logos/icon-192.png",
  "./logos/icon-512.png",
  "./logos/icon-maskable-512.png",
  "./logos/india-gov.svg",
  "./logos/instagram.webp",
  "./logos/jiopc-embibe.ico",
  "./logos/kartoons.png",
  "./logos/labs-google.png",
  "./logos/linkedin.png",
  "./logos/mindblown-ai.png",
  "./logos/mkvbase.png",
  "./logos/motionsites.png",
  "./logos/netacad.png",
  "./logos/quickref.png",
  "./logos/rabex.png",
  "./logos/rsaa.png",
  "./logos/stitch.png",
  "./logos/su.png",
  "./logos/thugtv.png",
  "./logos/title-logo.png",
  "./logos/trai-myspeed.png",
];

const EXTERNAL_PRECACHE_ASSETS = [
  "https://cdn.jsdelivr.net/npm/qrcode-generator@1.4.4/qrcode.min.js",
];

function isFirebaseUrl(url) {
  const host = url.hostname.toLowerCase();
  return host.endsWith(".firebaseio.com") || host.endsWith(".firebasedatabase.app");
}

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches
      .open(CACHE_NAME)
      .then(async (cache) => {
        await Promise.allSettled(
          CORE_ASSETS.map((asset) => cache.add(asset))
        );
        await Promise.allSettled(
          EXTERNAL_PRECACHE_ASSETS.map((asset) => cache.add(asset))
        );
      })
      .then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter(
              (key) =>
                (key.startsWith("personal-links-offline-") && key !== CACHE_NAME) ||
                (key.startsWith("personal-links-runtime-") && key !== RUNTIME_CACHE_NAME)
            )
            .map((key) => caches.delete(key))
        )
      )
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (event) => {
  const { request } = event;
  if (request.method !== "GET") return;

  let url;
  try {
    url = new URL(request.url);
  } catch {
    return;
  }

  if (url.protocol !== "http:" && url.protocol !== "https:") return;

  // Never cache Firebase Realtime Database API or live SSE streams
  if (isFirebaseUrl(url)) return;

  const isSameOrigin = url.origin === self.location.origin;

  // Navigation requests (HTML): network-first so updates show immediately, cached index.html offline
  if (request.mode === "navigate") {
    event.respondWith(
      fetch(request)
        .then((response) => {
          if (response && response.ok) {
            const copy = response.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put("./index.html", copy)).catch(() => {});
          }
          return response;
        })
        .catch(async () => {
          const cached = await caches.match("./index.html");
          return cached || caches.match(request);
        })
    );
    return;
  }

  // Same-origin static files: network-first with cache fallback
  if (isSameOrigin) {
    event.respondWith(
      fetch(request)
        .then((response) => {
          if (response && response.ok) {
            const copy = response.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(request, copy)).catch(() => {});
          }
          return response;
        })
        .catch(() => caches.match(request))
    );
    return;
  }

  // Cross-origin assets (Google Fonts, QR library, favicons): stale-while-revalidate in bounded runtime cache
  event.respondWith(
    caches.match(request).then((cached) => {
      const networkFetch = fetch(request)
        .then((response) => {
          if (response && (response.ok || response.type === "opaque")) {
            const copy = response.clone();
            caches
              .open(RUNTIME_CACHE_NAME)
              .then(async (cache) => {
                await cache.put(request, copy);
                const keys = await cache.keys();
                if (keys.length > MAX_RUNTIME_ENTRIES) {
                  await Promise.all(
                    keys.slice(0, keys.length - MAX_RUNTIME_ENTRIES).map((k) => cache.delete(k))
                  );
                }
              })
              .catch(() => {});
          }
          return response;
        })
        .catch(() => cached);

      return cached || networkFetch;
    })
  );
});
