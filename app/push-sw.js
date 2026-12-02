/* HeartOnMe web push – service worker.
 * Shows notifications sent by Firebase Cloud Messaging while the web app is closed or in the
 * background, and opens the right screen when one is tapped. No Firebase library needed here:
 * FCM delivers a normal Web Push message whose data is JSON. */

const BASE = new URL('./', self.location).pathname; // e.g. "/" or "/app/"

self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (event) => event.waitUntil(self.clients.claim()));

function pathFor(data) {
  const type = data.type || '';
  const from = data.sender || data.from || '';
  if (type === 'newmessage') return from ? `chat/${from}` : 'chat';
  if (from && ['newdate', 'datecancelled', 'notattend', 'verified'].includes(type)) return `dates/${from}`;
  return 'matches';
}

self.addEventListener('push', (event) => {
  let payload = {};
  try { payload = event.data ? event.data.json() : {}; } catch { payload = { notification: { body: event.data && event.data.text() } }; }
  const n = payload.notification || {};
  const data = payload.data || {};
  const title = n.title || data.title || 'HeartOnMe';
  const body = n.body || data.body || '';
  event.waitUntil((async () => {
    // If the app is open and focused, the red dots already show it – no extra notification.
    const wins = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
    if (wins.some((w) => w.focused && w.visibilityState === 'visible')) return;
    await self.registration.showNotification(title, {
      body,
      icon: `${BASE}img/icon.png`,
      badge: `${BASE}img/icon.png`,
      tag: data.type ? `hom-${data.type}-${data.sender || data.from || ''}` : undefined,
      data: { path: pathFor(data) },
    });
  })());
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const url = new URL(BASE + (event.notification.data?.path || 'matches'), self.location.origin).href;
  event.waitUntil((async () => {
    const wins = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
    for (const w of wins) {
      if (new URL(w.url).pathname.startsWith(BASE)) {
        await w.focus();
        if ('navigate' in w) await w.navigate(url).catch(() => {});
        return;
      }
    }
    await self.clients.openWindow(url);
  })());
});
