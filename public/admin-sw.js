// Alerts for the admin panel and app. It deliberately caches nothing, so prices are never stale.
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', event => event.waitUntil(self.clients.claim()));
self.addEventListener('fetch', () => {});
self.addEventListener('push', event => {
  let data = {};
  try { data = event.data ? event.data.json() : {}; } catch { /* show the plain alert below */ }
  event.waitUntil(Promise.all([
    self.registration.showNotification(data.title || 'New enquiry', { body: data.body || 'Open the app to see it.', tag: data.tag, icon: '/app/icon-192.png', badge: '/app/badge.png', data: { url: data.url || '/admin?view=enquiries' }, vibrate: [180, 80, 180] }),
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(list => list.forEach(client => client.postMessage('enquiry'))),
  ]));
});
self.addEventListener('notificationclick', event => {
  event.notification.close();
  const url = new URL(event.notification.data.url, self.location.origin).href;
  event.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(async list => {
    const open = list.find(client => new URL(client.url).pathname.startsWith('/admin'));
    if (!open) return self.clients.openWindow(url);
    await open.focus();
    return open.navigate(url).catch(() => self.clients.openWindow(url));
  }));
});
