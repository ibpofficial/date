import { getMessaging } from 'firebase-admin/messaging';
import { getFirebaseAdminApp } from './firebaseAdmin.js';

/**
 * Sends a background FCM push notification to all registered devices (Web PWA + Android APK)
 * of `targetUid`. Cleans up invalid/expired tokens automatically.
 */
export async function sendPushToUser(adminDb, targetUid, { title, body, url = '/liked' }) {
  if (!adminDb || !targetUid) return { sent: 0 };

  try {
    const tokensSnap = await adminDb.ref(`users/${targetUid}/fcmTokens`).get();
    const tokensMap = tokensSnap.val() || {};
    const tokens = Object.keys(tokensMap).filter((t) => tokensMap[t] === true && t.length > 10);
    if (tokens.length === 0) return { sent: 0 };

    const messaging = getMessaging(getFirebaseAdminApp());
    const response = await messaging.sendEachForMulticast({
      tokens,
      notification: { title, body },
      data: { url },
      android: {
        priority: 'high',
        notification: {
          channelId: 'default',
          sound: 'default',
        },
      },
      webpush: {
        headers: { Urgency: 'high' },
        notification: {
          title,
          body,
          icon: '/icon.svg',
          badge: '/icon.svg',
        },
        fcmOptions: {
          link: url,
        },
      },
    });

    // Clean up dead tokens
    const cleanup = {};
    response.responses.forEach((resp, idx) => {
      const code = resp.error?.code || '';
      if (
        !resp.success &&
        (code === 'messaging/registration-token-not-registered' ||
          code === 'messaging/invalid-registration-token')
      ) {
        cleanup[`users/${targetUid}/fcmTokens/${tokens[idx]}`] = null;
      }
    });
    if (Object.keys(cleanup).length > 0) {
      await adminDb.ref().update(cleanup).catch(() => {});
    }

    return { sent: response.successCount };
  } catch (err) {
    console.error('[push] sendPushToUser error:', err?.message || err);
    return { sent: 0 };
  }
}
