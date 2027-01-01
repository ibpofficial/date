import { handleCors } from '../../_lib/cors.js';
import { verifyFirebaseToken } from '../../_lib/auth.js';
import { checkRateLimit } from '../../_lib/rateLimit.js';
import { getAdminDb, isFirebaseAdminConfigured } from '../../_lib/firebaseAdmin.js';

export default async function handler(req, res) {
  if (handleCors(req, res)) return;
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const user = await verifyFirebaseToken(req);
  if (!user) {
    return res.status(401).json({ error: 'Unauthorized' });
  }

  if (!checkRateLimit(`appeal:${user.uid}`, 3, 300_000)) {
    return res.status(429).json({ error: 'Too many appeal submissions. Please wait a few minutes.' });
  }

  if (!isFirebaseAdminConfigured()) {
    return res.status(503).json({ error: 'Server database credentials are not configured.' });
  }

  const { reason } = req.body || {};
  const trimmed = typeof reason === 'string' ? reason.trim() : '';
  if (trimmed.length < 10 || trimmed.length > 800) {
    return res.status(400).json({ error: 'Please explain your appeal in 10 to 800 characters.' });
  }

  const adminDb = getAdminDb();
  const appealRef = adminDb.ref('appeals').push();
  await appealRef.set({
    uid: user.uid,
    reason: trimmed,
    status: 'pending',
    createdAt: Date.now(),
  });

  return res.status(200).json({ ok: true, appealId: appealRef.key });
}
