/* global importScripts, firebase, clients */
importScripts('https://www.gstatic.com/firebasejs/10.14.1/firebase-app-compat.js');
importScripts('https://www.gstatic.com/firebasejs/10.14.1/firebase-messaging-compat.js');

firebase.initializeApp({
  apiKey: 'AIzaSyCE0_rW2kt_zRXKAL4N3TM_QsZkTPpzdm4',
  authDomain: 'unblur-1852a.firebaseapp.com',
  databaseURL: 'https://unblur-1852a-default-rtdb.firebaseio.com',
  projectId: 'unblur-1852a',
  storageBucket: 'unblur-1852a.firebasestorage.app',
  messagingSenderId: '602615497902',
  appId: '1:602615497902:web:b2fea340e522858a67993f',
});

const messaging = firebase.messaging();

messaging.onBackgroundMessage((payload) => {
  const title = payload?.notification?.title || 'unblur';
  const body = payload?.notification?.body || 'New activity on unblur';
  const url = payload?.data?.url || '/liked';
  self.registration.showNotification(title, {
    body,
    icon: '/icon.svg',
    badge: '/icon.svg',
    data: { url },
  });
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const targetUrl = event.notification?.data?.url || '/liked';
  event.waitUntil(
    clients.matchAll({ type: 'window', includeUncontrolled: true }).then((windowClients) => {
      for (const client of windowClients) {
        if ('focus' in client) {
          client.navigate(targetUrl).catch(() => {});
          return client.focus();
        }
      }
      if (clients.openWindow) {
        return clients.openWindow(targetUrl);
      }
      return undefined;
    })
  );
});
