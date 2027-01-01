import { getGoogleAccessToken } from './firebaseAdmin.js';

/**
 * Sends a background FCM v1 push notification to all registered devices
 * (Web PWA + Android APK) of `targetUid` using pure REST + OAuth2.
 */
export async function sendPushToUser(adminDb, targetUid, { title, body, url = '/liked' }) {
  if (!adminDb || !targetUid) return { sent: 0 };

  try {
    const tokensSnap = await adminDb.ref(`users/${targetUid}/fcmTokens`).get();
    const tokensMap = tokensSnap.val() || {};
    const tokens = Object.keys(tokensMap).filter((t) => tokensMap[t] === true && t.length > 10);
    if (tokens.length === 0) return { sent: 0 };

    const { token: accessToken, projectId } = await getGoogleAccessToken();
    const endpoint = `https://fcm.googleapis.com/v1/projects/${projectId}/messages:send`;

    let sent = 0;
    const cleanup = {};

    await Promise.all(
      tokens.map(async (fcmToken) => {
        const res = await fetch(endpoint, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${accessToken}`,
          },
          body: JSON.stringify({
            message: {
              token: fcmToken,
              notification: { title, body },
              data: { url },
              android: {
                priority: 'HIGH',
                notification: { sound: 'default' },
              },
              webpush: {
                headers: { Urgency: 'high' },
                notification: {
                  title,
                  body,
                  icon: '/icon.svg',
                  badge: '/icon.svg',
                },
                fcm_options: { link: url },
              },
            },
          }),
        });

        if (res.ok) {
          sent += 1;
        } else {
          const errBody = await res.json().catch(() => ({}));
          const status = errBody?.error?.status || '';
          const details = JSON.stringify(errBody?.error?.details || []);
          if (status === 'NOT_FOUND' || details.includes('UNREGISTERED') || status === 'INVALID_ARGUMENT') {
            cleanup[`users/${targetUid}/fcmTokens/${fcmToken}`] = null;
          }
        }
      })
    );

    if (Object.keys(cleanup).length > 0) {
      await adminDb.ref().update(cleanup).catch(() => {});
    }

    return { sent };
  } catch (err) {
    console.error('[push] sendPushToUser error:', err?.message || err);
    return { sent: 0 };
  }
}
