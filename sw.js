/* AKAI Hub service worker — makes the app open instantly and work offline. */
importScripts("config.js", "core/store.js");

var VERSION = (self.AKAI_CONFIG && self.AKAI_CONFIG.VERSION) || "0";
var SHELL = "akai-shell-" + VERSION;
var LIBS = "akai-libs-v2";

var SHELL_FILES = [
  "./", "index.html", "config.js", "manifest.webmanifest",
  "admin.html", "core/store.js", "core/akai-core.js", "core/ui.js", "core/ui.css", "core/motion.js", "core/theme.css",
  "fonts/DMSans-var.woff",
  "icons/watch-poster.webp", "icons/ad-logo.png", "icons/ad-logo-white.png",
  "modules/challan.html", "modules/order.html", "modules/match.html",
  "modules/office.html", "modules/dealer.html", "modules/labels.html",
  "icons/icon-192.png", "icons/icon-512.png", "icons/maskable-512.png", "icons/apple-touch-icon.png"
];
var LIB_FILES = [
  "https://cdnjs.cloudflare.com/ajax/libs/gsap/3.12.5/gsap.min.js",
  "https://unpkg.com/html5-qrcode@2.3.8/html5-qrcode.min.js",
  "https://cdnjs.cloudflare.com/ajax/libs/html2canvas/1.4.1/html2canvas.min.js",
  "https://cdnjs.cloudflare.com/ajax/libs/zxing-js/0.20.0/index.min.js",
  "https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.1/jspdf.umd.min.js",
  "https://cdnjs.cloudflare.com/ajax/libs/jspdf-autotable/3.8.2/jspdf.plugin.autotable.min.js"
];
var LIB_HOSTS = ["unpkg.com", "cdnjs.cloudflare.com", "fonts.googleapis.com", "fonts.gstatic.com"];

self.addEventListener("install", function (e) {
  e.waitUntil(
    caches.open(SHELL).then(function (c) {
      return Promise.all(SHELL_FILES.map(function (f) {
        return fetch(new Request(f, { cache: "reload" })).then(function (r) { if (r.ok) return c.put(f, r); }).catch(function () {});
      }));
    }).then(function () {
      // libraries: best effort, never blocks install
      caches.open(LIBS).then(function (c) {
        LIB_FILES.forEach(function (u) {
          c.match(u).then(function (hit) {
            if (!hit) fetch(new Request(u, { mode: "no-cors" })).then(function (r) { return c.put(u, r); }).catch(function () {});
          });
        });
      });
    })
  );
});

self.addEventListener("activate", function (e) {
  e.waitUntil(
    caches.keys().then(function (keys) {
      return Promise.all(keys.map(function (k) {
        if (k.indexOf("akai-shell-") === 0 && k !== SHELL) return caches.delete(k);
      }));
    }).then(function () { return self.clients.claim(); })
  );
});

self.addEventListener("message", function (e) {
  if (e.data === "skipWaiting") self.skipWaiting();
});

self.addEventListener("fetch", function (e) {
  var req = e.request;
  if (req.method !== "GET") return;
  var url = new URL(req.url);
  // Video: leave it to the browser (it needs range requests); offline, the still picture shows instead.
  if (/\.mp4$/i.test(url.pathname)) return;

  // App files: answer from the device at once, refresh in the background.
  if (url.origin === self.location.origin) {
    e.respondWith(
      caches.open(SHELL).then(function (c) {
        var key = req.mode === "navigate" ? stripQuery(req.url) : req;
        return c.match(key, { ignoreSearch: req.mode === "navigate" }).then(function (hit) {
          var net = fetch(req).then(function (r) {
            if (r && r.ok) c.put(key, r.clone());
            return r;
          }).catch(function () { return hit || (req.mode === "navigate" ? c.match("index.html") : undefined); });
          return hit || net;
        });
      })
    );
    return;
  }
  // Scanner / PDF / image libraries and fonts: keep a copy forever.
  if (LIB_HOSTS.indexOf(url.hostname) !== -1) {
    e.respondWith(
      caches.open(LIBS).then(function (c) {
        return c.match(req).then(function (hit) {
          if (hit) return hit;
          return fetch(req).then(function (r) { c.put(req, r.clone()); return r; });
        });
      })
    );
  }
  // Google Apps Script calls are handled (and cached) by core/akai-core.js.
});
function stripQuery(u) { var x = new URL(u); x.search = ""; x.hash = ""; return x.href; }

/* Android/Chrome: send saved submissions even if the app was closed. */
self.addEventListener("sync", function (e) {
  if (e.tag === "akai-outbox") {
    var hub = (self.AKAI_CONFIG && self.AKAI_CONFIG.URLS && self.AKAI_CONFIG.URLS.HUB) || "";
    var go = function () {
      return self.AKAIStore.processOutbox(fetch, hub, function (r) {
        try { new BroadcastChannel("akai-hub").postMessage({ type: "synced", sent: r.sent, failed: r.failed }); } catch (x) {}
      });
    };
    var locks = self.navigator && self.navigator.locks;
    e.waitUntil(locks ? locks.request("akai-sync", function () { return go(); }) : go());
  }
});
