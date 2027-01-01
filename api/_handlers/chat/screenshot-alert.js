import { handleCors } from '../../_lib/cors.js';
import { verifyFirebaseToken } from '../../_lib/auth.js';
import { checkRateLimit } from '../../_lib/rateLimit.js';
import { getAdminDb, isFirebaseAdminConfigured } from '../../_lib/firebaseAdmin.js';
import { sendPushToUser } from '../../_lib/push.js';

export default async function handler(req, res) {
  if (handleCors(req, res)) return;
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  try {
    const user = await verifyFirebaseToken(req);
    if (!user) {
      return res.status(401).json({ error: 'Unauthorized: valid Firebase ID token required' });
    }

    if (!checkRateLimit(`screenshot-alert:${user.uid}`, 10, 60_000)) {
      return res.status(429).json({ error: 'Rate limit exceeded.' });
    }

    if (!isFirebaseAdminConfigured()) {
      return res.status(503).json({ error: 'Server database credentials are not configured.' });
    }

    const { pairKey, source = 'dm' } = req.body || {};
    if (!pairKey || typeof pairKey !== 'string') {
      return res.status(400).json({ error: 'pairKey is required.' });
    }

    const adminDb = getAdminDb();
    const connSnap = await adminDb.ref(`connections/${pairKey}`).get();
    const conn = connSnap.val();
    if (!conn || conn.status !== 'accepted') {
      return res.status(403).json({ error: 'Invalid conversation.' });
    }
    if (conn.fromUid !== user.uid && conn.toUid !== user.uid) {
      return res.status(403).json({ error: 'Forbidden.' });
    }

    const otherUid = conn.fromUid === user.uid ? conn.toUid : conn.fromUid;

    // Only send once on the first screenshot attempt per user in this chat
    const alertFlagRef = adminDb.ref(`chats/${pairKey}/meta/screenshotAlerts/${user.uid}`);
    const existingSnap = await alertFlagRef.get();
    if (existingSnap.exists()) {
      return res.status(200).json({ ok: true, alreadyAlerted: true });
    }

    const now = Date.now();
    await alertFlagRef.set(now);

    const senderSnap = await adminDb.ref(`users/${user.uid}/codename`).get();
    const senderCodename = senderSnap.val() || 'The other user';
    const whereLabel = source === 'image' ? 'a private image' : 'the DM';
    const alertText = `⚠️ Safety Alert: ${senderCodename} tried to take a screenshot in ${whereLabel}. Please be careful.`;
    const timestamp = new Date(now).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

    const newMsgRef = adminDb.ref(`chats/${pairKey}/messages`).push();
    await newMsgRef.set({
      senderUid: 'system',
      systemType: 'screenshot_alert',
      actorUid: user.uid,
      text: alertText,
      timestamp,
      createdAt: now,
    });

    await sendPushToUser(adminDb, otherUid, {
      title: 'Safety Alert ⚠️',
      body: `${senderCodename} tried to take a screenshot. Be careful.`,
      url: `/chat/${pairKey}`,
    });

    return res.status(200).json({ ok: true, alerted: true, messageId: newMsgRef.key });
  } catch (err) {
    console.error('[api/chat/screenshot-alert] error:', err?.message || err);
    return res.status(500).json({ error: err?.message || 'Failed to send screenshot alert.' });
  }
}
