// This site has no service worker. An ad network's worker used to be served from
// this URL; browsers that installed it pick up this file on their next update check,
// and it removes itself (and any push subscription). Keep it for a few months.
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (event) => event.waitUntil(self.registration.unregister()));
