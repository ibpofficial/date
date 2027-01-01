import { handleCors } from '../../_lib/cors.js';
import { verifyFirebaseToken } from '../../_lib/auth.js';
import { checkRateLimit } from '../../_lib/rateLimit.js';
import { getAdminDb, isFirebaseAdminConfigured } from '../../_lib/firebaseAdmin.js';

const ALLOWED_REACTIONS = new Set(['heart', 'smile', 'sad']);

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

    if (!checkRateLimit(`chat-react:${user.uid}`, 60, 60_000)) {
      return res.status(429).json({ error: 'Too many reactions. Please slow down.' });
    }

    if (!isFirebaseAdminConfigured()) {
      return res.status(503).json({ error: 'Server database credentials are not configured.' });
    }

    const { pairKey, messageId, reaction } = req.body || {};
    if (!pairKey || typeof pairKey !== 'string' || !messageId || typeof messageId !== 'string') {
      return res.status(400).json({ error: 'pairKey and messageId are required.' });
    }

    if (reaction !== null && reaction !== '' && !ALLOWED_REACTIONS.has(reaction)) {
      return res.status(400).json({ error: 'Invalid reaction type.' });
    }

    const adminDb = getAdminDb();
    const connSnap = await adminDb.ref(`connections/${pairKey}`).get();
    const conn = connSnap.val();
    if (!conn || conn.status !== 'accepted') {
      return res.status(403).json({ error: 'You can only react in accepted conversations.' });
    }
    if (conn.fromUid !== user.uid && conn.toUid !== user.uid) {
      return res.status(403).json({ error: 'Forbidden: you are not part of this conversation.' });
    }

    const msgRef = adminDb.ref(`chats/${pairKey}/messages/${messageId}`);
    const msgSnap = await msgRef.get();
    if (!msgSnap.exists()) {
      return res.status(404).json({ error: 'Message not found.' });
    }

    const reactRef = adminDb.ref(`chats/${pairKey}/messages/${messageId}/reactions/${user.uid}`);
    const currentSnap = await reactRef.get();
    const current = currentSnap.val();

    // Toggle off if clicking the same reaction or explicitly clearing
    const nextReaction = !reaction || current === reaction ? null : reaction;
    if (nextReaction) {
      await reactRef.set(nextReaction);
    } else {
      await reactRef.remove();
    }

    return res.status(200).json({ ok: true, reaction: nextReaction });
  } catch (err) {
    console.error('[api/chat/react] error:', err?.message || err);
    return res.status(500).json({ error: err?.message || 'Failed to update reaction.' });
  }
}
