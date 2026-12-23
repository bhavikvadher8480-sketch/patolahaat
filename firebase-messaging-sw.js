importScripts('https://www.gstatic.com/firebasejs/10.14.1/firebase-app-compat.js');
importScripts('https://www.gstatic.com/firebasejs/10.14.1/firebase-messaging-compat.js');

firebase.initializeApp(__PUBLIC_FIREBASE_CONFIG__);

const messaging = firebase.messaging();

messaging.onBackgroundMessage(function (payload) {
  const data = payload.data || {};
  const title = data.title || 'PatolaHaat';
  self.registration.showNotification(title, {
    body: data.body || 'You have a new seller notification.',
    icon: '/assets/images/patolahaat-logo.png',
    badge: '/assets/images/patolahaat-logo.png',
    data: { url: data.url || '/#!/seller-dashboard' },
    tag: data.notificationId || data.orderId || 'patolahaat-notification',
    renotify: false
  });
});

self.addEventListener('notificationclick', function (event) {
  event.notification.close();
  const targetUrl = new URL(event.notification.data.url || '/#!/seller-dashboard', self.location.origin).href;
  event.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(function (clients) {
      for (const client of clients) {
        if (client.url.startsWith(self.location.origin) && 'focus' in client) {
          client.navigate(targetUrl);
          return client.focus();
        }
      }
      return self.clients.openWindow(targetUrl);
    })
  );
});
