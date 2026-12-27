const root = self.registration.scope;
const prefix = "diario15-" + root;
const cache = prefix + "-v10";
const files = [
  "./",
  "index.html",
  "app.js",
  "account.js",
  "supabase.js",
  "config.js",
  "style.css",
  "manifest.webmanifest",
  "icon.svg",
  "refeicoes.webp",
].map((p) => new URL(p, root).href);
self.oninstall = (e) =>
  e.waitUntil(
    caches
      .open(cache)
      .then((c) =>
        c.addAll(files.map((url) => new Request(url, { cache: "reload" }))),
      )
      .then(() => self.skipWaiting()),
  );
self.onactivate = (e) =>
  e.waitUntil(
    (async () => {
      for (const name of await caches.keys())
        if (name.startsWith(prefix) && name !== cache)
          await caches.delete(name);
      await clients.claim();
    })(),
  );
self.onfetch = (e) => {
  const r = e.request;
  const path = r.url.split("?")[0];
  if (r.method === "GET" && files.includes(path))
    e.respondWith(
      caches.open(cache).then(async (c) => (await c.match(path)) || fetch(r)),
    );
};
self.onpush = (e) =>
  e.waitUntil(
    self.registration.showNotification("15%", {
      body: "Quando puder, dê uma olhada no seu diário.",
      icon: root + "icon.svg",
      tag: "diario15",
    }),
  );
self.onnotificationclick = (e) => {
  e.notification.close();
  e.waitUntil(
    clients
      .matchAll({ type: "window" })
      .then(
        (list) =>
          list.find((c) => c.url.startsWith(root))?.focus() ||
          clients.openWindow(root),
      ),
  );
};
