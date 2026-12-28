importScripts("/offline/version.js");
const prefix = "cybersaathi-shell-";
const shell = prefix + self.shellVersion;
const assets = ["/offline/index.html", "/offline/check.js", "/offline/style.css"];
const pages = ["/", "/emergency", "/check"];

self.addEventListener("install", event => {
  // A partial download must leave the previous working worker in charge.
  event.waitUntil((async () => {
    const cache = await caches.open(shell);
    await cache.addAll(assets.map(path => new Request(path, {
      credentials: "omit", cache: "reload", redirect: "error",
    })));
    await self.skipWaiting();
  })());
});

self.addEventListener("activate", event => {
  event.waitUntil((async () => {
    for (const key of await caches.keys()) {
      if (key.startsWith(prefix) && key !== shell) await caches.delete(key);
    }
    await self.clients.claim();
  })());
});

self.addEventListener("fetch", event => {
  const request = event.request;
  if (request.method !== "GET") return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin || url.search || request.headers.has("authorization")) return;
  const cached = async path => (await caches.open(shell)).match(path);
  if (assets.includes(url.pathname)) {
    event.respondWith(cached(url.pathname).then(hit => hit || fetch(request)));
  } else if (request.mode === "navigate" && pages.includes(url.pathname)) {
    event.respondWith(fetch(request).catch(async () => (await cached(assets[0])) || Response.error()));
  }
});
