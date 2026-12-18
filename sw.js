/* THE LEGEND WITHIN: lets the site be installed as an app and open without a connection.

   Pages and the files in /content always come from the internet first, so visitors see the newest
   version. A copy is kept so they still open offline. Styles, scripts, fonts and pictures carry a
   version in their address (?v=...), so a kept copy is used straight away.
   The mental health page, with its crisis lines, is kept from the first visit, so it opens offline too.
   Nothing about visitors is stored or sent anywhere: only the site's own files are kept, on their device.

   You never need to change this file to change words or pictures. Raise VERSION only if the list in
   CORE changes. */
"use strict";
var VERSION = "tlw-1", PAGES = VERSION + "-pages", FILES = VERSION + "-files", MOST = 160;
var CORE = ["./", "index.html", "mental-health.html", "offline.html", "manifest.webmanifest", "assets/img/favicon.svg", "assets/img/icon-192.png"];

self.addEventListener("install", function (e) {
  e.waitUntil(caches.open(PAGES).then(function (c) { return c.addAll(CORE); }).then(function () { return self.skipWaiting(); }));
});
self.addEventListener("activate", function (e) {
  e.waitUntil(caches.keys().then(function (k) { return Promise.all(k.filter(function (n) { return n.indexOf(VERSION + "-") !== 0; }).map(function (n) { return caches.delete(n); })); }).then(function () { return self.clients.claim(); }));
});

function keep(cache, req, res) { if (res && res.ok && res.type === "basic") caches.open(cache).then(function (c) { c.put(req, res); if (cache === FILES) trim(c); }); return res; }
function trim(c) { c.keys().then(function (k) { if (k.length > MOST) k.slice(0, k.length - MOST).forEach(function (r) { c.delete(r); }); }); }

/* A page or a content file: the internet first, then the kept copy, then the offline page */
function fresh(req, page) {
  return fetch(req).then(function (res) { return keep(PAGES, req, res.clone()) && res; }).catch(function () {
    return caches.match(req).then(function (hit) {
      if (hit) return hit;
      if (!page) return Response.error();
      return caches.match(req, { ignoreSearch: true }).then(function (h) { return h || caches.match("offline.html"); });
    });
  });
}
/* Everything else. With a version in its address it never changes, so a kept copy is used as it is.
   Without one (a photograph, say) the kept copy is shown at once and quietly replaced by the newest. */
function kept(req, versioned) {
  return caches.match(req).then(function (hit) {
    var net = fetch(req).then(function (res) { return keep(FILES, req, res.clone()) && res; });
    if (hit && versioned) return hit;
    if (hit) { net.catch(function () {}); return hit; }
    return net;
  });
}

self.addEventListener("fetch", function (e) {
  var req = e.request, url = new URL(req.url);
  if (req.method !== "GET" || url.origin !== location.origin) return;           /* players and links to other sites are left alone */
  if (/\.(mp3|mp4|webm|m4a|wav|ogg)$/i.test(url.pathname)) return;               /* media streams in pieces; let the browser handle it */
  var page = req.mode === "navigate" || /\.html$|\/$/.test(url.pathname);
  if (page || /\/content\/|\.webmanifest$|sitemap\.xml$/.test(url.pathname)) e.respondWith(fresh(req, page));
  else e.respondWith(kept(req, /[?&]v=/.test(url.search)));
});
