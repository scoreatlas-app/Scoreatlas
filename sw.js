// ScoreAtlas service worker: pushmeldingen + snelle opstart (de startpagina wordt bewaard en op de achtergrond ververst)
const SHELL = "sa-shell-1";
self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", e => e.waitUntil(self.clients.claim()));

// Snelle opstart: de startpagina direct uit het geheugen tonen en op de achtergrond de nieuwste versie ophalen.
// Alleen voor "/" en "/index.html"; met ?v=... (na een update) altijd eerst het netwerk.
self.addEventListener("fetch", e => {
  const r = e.request;
  if (r.method !== "GET" || r.mode !== "navigate") return;
  const u = new URL(r.url);
  if (u.origin !== self.location.origin || (u.pathname !== "/" && u.pathname !== "/index.html")) return;
  const key = self.location.origin + "/";
  const upd = () => fetch(key, { cache: "no-cache", credentials: "same-origin" }).then(res => { if (res && res.status === 200 && !res.redirected) return caches.open(SHELL).then(c => c.put(key, res)); }).catch(() => {});
  if (u.searchParams.has("v")) { e.waitUntil(upd()); return; } // na een update: gewoon het netwerk
  e.respondWith(caches.match(key).then(hit => { if (hit) { e.waitUntil(upd()); return hit; } e.waitUntil(upd()); return fetch(r); }).catch(() => fetch(r)));
});

self.addEventListener("push", e => {
  let d = {};
  try { d = e.data ? e.data.json() : {}; } catch (x) { d = { title: "ScoreAtlas", body: e.data ? e.data.text() : "" }; }
  e.waitUntil(self.registration.showNotification(d.title || "ScoreAtlas", {
    body: d.body || "",
    tag: d.tag || undefined,
    renotify: !!d.tag,
    icon: d.icon || "/icon-192.png",
    badge: "/badge-96.png",
    data: { url: d.url || "/" }
  }));
});

self.addEventListener("notificationclick", e => {
  e.notification.close();
  const uo = new URL((e.notification.data && e.notification.data.url) || "/", self.location.origin); if (uo.origin === self.location.origin && !uo.searchParams.has("k")) uo.searchParams.set("k", "push"); const url = uo.href;
  e.waitUntil((async () => {
    const all = await self.clients.matchAll({ type: "window", includeUncontrolled: true });
    for (const c of all) {
      if (new URL(c.url).origin === self.location.origin) {
        try { await c.navigate(url); } catch (x) {}
        return c.focus();
      }
    }
    return self.clients.openWindow(url);
  })());
});
