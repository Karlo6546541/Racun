// Service worker: omogućuje instalaciju i push. API odgovori se NIKAD ne keširaju.
self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", (e) => e.waitUntil(self.clients.claim()));
self.addEventListener("fetch", () => { /* mreža, bez keša */ });

self.addEventListener("push", (e) => {
  let d = { title: "YT Daljinski", body: "", url: "/" };
  try { d = { ...d, ...e.data.json() }; } catch { /* prazno */ }
  e.waitUntil(self.registration.showNotification(d.title, {
    body: d.body, icon: "/icons/icon-192.png", badge: "/icons/icon-192.png", data: { url: d.url },
  }));
});
self.addEventListener("notificationclick", (e) => {
  e.notification.close();
  const url = (e.notification.data && e.notification.data.url) || "/";
  e.waitUntil(self.clients.matchAll({ type: "window", includeUncontrolled: true }).then((cs) => {
    for (const c of cs) { if ("focus" in c) { c.navigate(url); return c.focus(); } }
    return self.clients.openWindow(url);
  }));
});
