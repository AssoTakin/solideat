self.addEventListener('push', (event) => {
  if (!event.data) return;

  let payload;
  try {
    payload = event.data.json();
  } catch {
    payload = { title: 'Solideat', body: event.data.text() };
  }

  // Le serveur envoie `body` (cf. push-notification.service.ts) : lire seulement
  // `message` produisait des notifications au bon titre mais au corps vide.
  // `message` reste accepté pour les charges héritées.
  const { title, icon, badge, data } = payload;
  const body = payload.body || payload.message || '';
  const link = payload.link || (data && data.link) || '/';
  const tag =
    payload.tag ||
    (data && (data.tag || data.id || data.mealId || data.reservationId || data.messageId)) ||
    link ||
    'solideat-notification';

  event.waitUntil(
    self.registration.showNotification(title || 'Solideat', {
      body,
      icon: icon || '/icon-192x192.png',
      badge: badge || '/icon-72x72.png',
      tag,
      data: { ...(data || {}), link },
    })
  );
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const link = (event.notification.data && event.notification.data.link) || '/';
  event.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((clients) => {
      // Focus sur une fenêtre existante ou ouverture d'un nouvel onglet
      for (const client of clients) {
        if (client.url === link && 'focus' in client) {
          return client.focus();
        }
      }
      if (self.clients.openWindow) {
        return self.clients.openWindow(link);
      }
    })
  );
});
