import { handleCors } from '../../_lib/cors.js';
import { verifyFirebaseToken } from '../../_lib/auth.js';
import { checkRateLimit } from '../../_lib/rateLimit.js';
import { getAdminDb, isFirebaseAdminConfigured } from '../../_lib/firebaseAdmin.js';

const ALLOWED_DURATIONS_MS = new Map([
  [0, 'Off'],
  [60_000, '1 minute'],
  [3_600_000, '1 hour'],
  [86_400_000, '24 hours'],
  [604_800_000, '7 days'],
]);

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

    if (!checkRateLimit(`chat-disappearing:${user.uid}`, 20, 60_000)) {
      return res.status(429).json({ error: 'Too many updates. Please slow down.' });
    }

    if (!isFirebaseAdminConfigured()) {
      return res.status(503).json({ error: 'Server database credentials are not configured.' });
    }

    const { pairKey, durationMs } = req.body || {};
    const parsedMs = Number(durationMs || 0);
    if (!pairKey || typeof pairKey !== 'string' || !ALLOWED_DURATIONS_MS.has(parsedMs)) {
      return res.status(400).json({ error: 'Valid pairKey and durationMs are required.' });
    }

    const adminDb = getAdminDb();
    const connSnap = await adminDb.ref(`connections/${pairKey}`).get();
    const conn = connSnap.val();
    if (!conn || conn.status !== 'accepted') {
      return res.status(403).json({ error: 'You can only update settings in accepted conversations.' });
    }
    if (conn.fromUid !== user.uid && conn.toUid !== user.uid) {
      return res.status(403).json({ error: 'Forbidden.' });
    }

    const now = Date.now();
    await adminDb.ref(`chats/${pairKey}/meta`).update({
      disappearAfterMs: parsedMs,
      disappearUpdatedBy: user.uid,
      disappearUpdatedAt: now,
    });

    const senderSnap = await adminDb.ref(`users/${user.uid}/codename`).get();
    const senderCodename = senderSnap.val() || 'Someone';
    const label = ALLOWED_DURATIONS_MS.get(parsedMs);
    const noticeText =
      parsedMs > 0
        ? `⏳ ${senderCodename} turned on disappearing messages (${label}).`
        : `⏳ ${senderCodename} turned off disappearing messages.`;
    const timestamp = new Date(now).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

    await adminDb.ref(`chats/${pairKey}/messages`).push().set({
      senderUid: 'system',
      systemType: 'disappearing_notice',
      actorUid: user.uid,
      text: noticeText,
      timestamp,
      createdAt: now,
    });

    return res.status(200).json({ ok: true, disappearAfterMs: parsedMs });
  } catch (err) {
    console.error('[api/chat/disappearing] error:', err?.message || err);
    return res.status(500).json({ error: err?.message || 'Failed to update disappearing messages.' });
  }
}
