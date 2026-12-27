const root = self.registration.scope;
const cacheName = "s8-" + root + "-v22";
const paths = [
  "./",
  "manifest.webmanifest",
  "icon-192.png",
  "icon-512.png",
  "icon-180.png",
  "citadel.svg",
  "Treinos-12-Semanas.pdf",
].map((x) => new URL(x, root).href);
self.addEventListener("install", (e) =>
  e.waitUntil(
    caches
      .open(cacheName)
      .then((c) => c.addAll(paths))
      .then(() => self.skipWaiting()),
  ),
);
self.addEventListener("activate", (e) =>
  e.waitUntil(
    (async () => {
      for (const k of await caches.keys())
        if (k.startsWith("s8-" + root + "-") && k !== cacheName)
          await caches.delete(k);
      await clients.claim();
    })(),
  ),
);
self.addEventListener("fetch", (e) => {
  const r = e.request;
  if (r.method !== "GET" || !r.url.startsWith(root)) return;
  const nav =
    r.mode === "navigate" &&
    [root, root + "index.html"].includes(r.url.split("?")[0]);
  if (!nav && !paths.includes(r.url)) return;
  e.respondWith(
    (async () => {
      const c = await caches.open(cacheName),
        key = nav ? root : r.url;
      try {
        const resp = await fetch(r);
        if (resp.ok) await c.put(key, resp.clone());
        return resp;
      } catch {
        return (await c.match(key)) || Response.error();
      }
    })(),
  );
});
self.addEventListener("push", (e) =>
  e.waitUntil(
    self.registration.showNotification("Sistema 12 Semanas", {
      body: "Sua missão de hoje está disponível.",
      icon: root + "icon-192.png",
      tag: "s8-reminder",
    }),
  ),
);
self.addEventListener("notificationclick", (e) => {
  e.notification.close();
  e.waitUntil(
    (async () => {
      for (const c of await clients.matchAll({ type: "window" }))
        if (c.url.startsWith(root) && !c.url.startsWith(root + "15/")) {
          await c.focus();
          c.postMessage("today");
          return;
        }
      await clients.openWindow(root + "?treinos=1");
    })(),
  );
});
