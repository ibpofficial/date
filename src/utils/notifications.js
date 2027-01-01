import { getMessaging, getToken, isSupported } from 'firebase/messaging';
import { getApp } from 'firebase/app';
import { Capacitor } from '@capacitor/core';
import { PushNotifications } from '@capacitor/push-notifications';

export function getNotificationPermission() {
  if (Capacitor.isNativePlatform()) return 'default';
  if (typeof window === 'undefined' || !('Notification' in window)) return 'unsupported';
  return Notification.permission;
}

export async function requestNotificationPermission() {
  if (Capacitor.isNativePlatform()) {
    try {
      const status = await PushNotifications.requestPermissions();
      return status.receive === 'granted' ? 'granted' : 'denied';
    } catch {
      return 'denied';
    }
  }
  if (typeof window === 'undefined' || !('Notification' in window)) return 'unsupported';
  if (Notification.permission === 'granted') return 'granted';
  return Notification.requestPermission();
}

export async function registerNativePushToken(onToken) {
  if (!Capacitor.isNativePlatform()) return null;
  try {
    let perm = await PushNotifications.checkPermissions();
    if (perm.receive === 'prompt') {
      perm = await PushNotifications.requestPermissions();
    }
    if (perm.receive !== 'granted') return null;

    await PushNotifications.removeAllListeners();
    const tokenPromise = new Promise((resolve) => {
      const timer = setTimeout(() => resolve(null), 6000);
      PushNotifications.addListener('registration', (token) => {
        clearTimeout(timer);
        if (token?.value && onToken) onToken(token.value);
        resolve(token?.value || null);
      });
      PushNotifications.addListener('registrationError', () => {
        clearTimeout(timer);
        resolve(null);
      });
    });

    await PushNotifications.addListener('pushNotificationActionPerformed', (action) => {
      const url = action?.notification?.data?.url;
      if (url && typeof window !== 'undefined') {
        window.location.assign(url);
      }
    });

    await PushNotifications.register();
    return await tokenPromise;
  } catch {
    return null;
  }
}

export async function registerFcmPushToken(onToken) {
  if (Capacitor.isNativePlatform()) {
    return registerNativePushToken(onToken);
  }
  const vapidKey = import.meta.env.VITE_FIREBASE_VAPID_KEY;
  if (!vapidKey) return null;
  try {
    const supported = await isSupported();
    if (!supported) return null;
    const reg = await navigator.serviceWorker.register('/firebase-messaging-sw.js');
    const messaging = getMessaging(getApp());
    const token = await getToken(messaging, { vapidKey, serviceWorkerRegistration: reg });
    if (token && onToken) onToken(token);
    return token || null;
  } catch {
    return null;
  }
}

export async function showPwaNotification({ title, body, url = '/liked', tag = 'unblur-notify' }) {
  if (Capacitor.isNativePlatform()) return false;
  if (typeof window === 'undefined' || !('Notification' in window)) return false;
  if (Notification.permission !== 'granted') return false;

  try {
    if ('serviceWorker' in navigator) {
      const reg = await navigator.serviceWorker.ready;
      if (reg?.showNotification) {
        await reg.showNotification(title, {
          body,
          icon: '/icon.svg',
          badge: '/icon.svg',
          tag,
          renotify: true,
          data: { url },
        });
        return true;
      }
    }
    const n = new Notification(title, { body, icon: '/icon.svg', tag });
    n.onclick = () => {
      window.focus();
      window.location.assign(url);
    };
    return true;
  } catch {
    return false;
  }
}
