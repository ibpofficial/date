import { handleCors } from '../_lib/cors.js';
import { verifyFirebaseToken } from '../_lib/auth.js';
import { getAdminDb, isFirebaseAdminConfigured } from '../_lib/firebaseAdmin.js';
import { sendPushToUser } from '../_lib/push.js';

export default async function handler(req, res) {
  if (handleCors(req, res)) return;
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const user = await verifyFirebaseToken(req);
  if (!user) {
    return res.status(401).json({ error: 'Unauthorized' });
  }

  if (!isFirebaseAdminConfigured()) {
    return res.status(200).json({ ok: true, sent: 0 });
  }

  const { type, targetUid, pairKey = '' } = req.body || {};
  if (!type || !targetUid || targetUid === user.uid) {
    return res.status(400).json({ error: 'type and valid targetUid are required.' });
  }

  const adminDb = getAdminDb();
  const [senderNameSnap, targetNotifSnap] = await Promise.all([
    adminDb.ref(`publicProfiles/${user.uid}/codename`).get(),
    adminDb.ref(`users/${targetUid}/notifications`).get(),
  ]);

  const senderName = senderNameSnap.val() || 'Someone';
  const notifPrefs = targetNotifSnap.val() || {};

  if (type === 'like_sent' && notifPrefs.newMatch !== false) {
    const out = await sendPushToUser(adminDb, targetUid, {
      title: 'Someone liked your profile 💗',
      body: `${senderName} sent you a connection request! Tap to view.`,
      url: '/liked',
    });
    return res.status(200).json({ ok: true, ...out });
  }

  if (type === 'match_accepted' && notifPrefs.newMatch !== false) {
    const out = await sendPushToUser(adminDb, targetUid, {
      title: "It's a Match! 🌸",
      body: `${senderName} accepted your request. Tap to open DM!`,
      url: pairKey ? `/chat/${pairKey}` : '/liked',
    });
    return res.status(200).json({ ok: true, ...out });
  }

  if (type === 'image_requested') {
    const out = await sendPushToUser(adminDb, targetUid, {
      title: 'Photo Access Request 🔒',
      body: `${senderName} requested temporary access to your photo.`,
      url: pairKey ? `/chat/${pairKey}` : '/dms',
    });
    return res.status(200).json({ ok: true, ...out });
  }

  if (type === 'image_granted') {
    const out = await sendPushToUser(adminDb, targetUid, {
      title: 'Photo Access Granted ✨',
      body: `${senderName} shared temporary photo access with you.`,
      url: pairKey ? `/chat/${pairKey}` : '/dms',
    });
    return res.status(200).json({ ok: true, ...out });
  }

  return res.status(200).json({ ok: true, sent: 0 });
}
