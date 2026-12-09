// Minimalni service worker: omogućuje instalaciju. API odgovori se NIKAD ne keširaju.
// Push (faza 2) se dodaje ovdje.
self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", (e) => e.waitUntil(self.clients.claim()));
self.addEventListener("fetch", () => { /* mreža, bez keša */ });
