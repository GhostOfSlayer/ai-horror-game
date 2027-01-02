// Lets the game be installed and played without internet. The network always comes first, and it is
// asked whether each file has changed, so players never stay on an old version. The copy kept here is
// used only when there is no connection.
const CACHE = "os-ta-fota";
const FILES = ["./", "index.html", "style.css", "feedback.js", "lang/el.js", "lang/en.js", "sound.js", "stage.js", "scene.js", "nights.js", "analytics.js", "game.js",
  "manifest.webmanifest", "room-night.webp", "room-dusk.webp", "room-morning.webp", "sounds/claws1.mp3", "sounds/claws2.mp3", "sounds/claws3.mp3", "sounds/laugh.mp3", "sounds/ring.mp3", "sounds/scream1.mp3", "sounds/scream2.mp3", "icons/icon-192.png", "icons/icon-512.png",
  ..."night-cold night-warm fire ember candle maps out dawn flames frost night-2 night-3 night-4 night-5 night-7 night-8 night-9 night-10 night-11 night-12 night-20".split(" ").map(n => `room/${n}.webp`),
  "people/self.webp", "people/kallikantzaros.webp", "people/kallikantzaros-gape.webp", "people/chair.webp", ..."stathis lenio vaso giorgis antonis marina fotis elpida grandma".split(" ").flatMap(n => [`people/${n}.webp`, `people/${n}-close.webp`, `people/${n}-gape.webp`, ...(n === "grandma" ? [] : [`people/${n}-back.webp`]), `people/${n}-in.webp`])];
self.addEventListener("install", e => {
  self.skipWaiting();
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES.map(f => new Request(f, { cache: "reload" })))));
});
self.addEventListener("activate", e => e.waitUntil(self.clients.claim()));
self.addEventListener("fetch", e => {
  const url = new URL(e.request.url);
  const own = url.origin === location.origin, font = /^fonts\.(googleapis|gstatic)\.com$/.test(url.hostname);
  // The check for updates asks with "no-store": it must hear from the server, never from the copy kept here.
  if (e.request.method !== "GET" || e.request.cache === "no-store" || !(own || font)) return;
  e.respondWith((async () => {
    const cache = await caches.open(CACHE);
    try {
      const fresh = await fetch(e.request, own ? { cache: "no-cache" } : undefined);
      if (fresh.ok || fresh.type === "opaque") await cache.put(e.request, fresh.clone());
      return fresh;
    } catch (error) {
      const kept = await cache.match(e.request, { ignoreSearch: true });
      if (kept) return kept;
      throw error;
    }
  })());
});
