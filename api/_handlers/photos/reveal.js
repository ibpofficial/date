import { handleCors } from '../../_lib/cors.js';
import { verifyFirebaseToken } from '../../_lib/auth.js';
import { checkRateLimit } from '../../_lib/rateLimit.js';
import { isSupabaseConfigured, createSignedSupabaseUrl } from '../../_lib/supabase.js';

const FIREBASE_DB_URL = (
  process.env.FIREBASE_DATABASE_URL || 'https://unblur-1852a-default-rtdb.firebaseio.com'
).replace(/\/$/, '');

async function checkTimedGrant(viewerUid, ownerUid, idToken) {
  const pairKey = [viewerUid, ownerUid].sort().join('_');
  const authParam = process.env.FIREBASE_DATABASE_SECRET || idToken;

  const [grantRes, connRes] = await Promise.all([
    fetch(`${FIREBASE_DB_URL}/reveals/${pairKey}/grants/${ownerUid}.json?auth=${authParam}`),
    fetch(`${FIREBASE_DB_URL}/connections/${pairKey}/status.json?auth=${authParam}`),
  ]);

  if (!grantRes.ok || !connRes.ok) return false;
  const [grant, status] = await Promise.all([grantRes.json(), connRes.json()]);
  if (status !== 'accepted') return false;
  if (!grant || grant.granteeUid !== viewerUid) return false;
  const expiresAt = Number(grant.expiresAt);
  return Number.isFinite(expiresAt) && expiresAt > Date.now();
}

export default async function handler(req, res) {
  if (handleCors(req, res)) return;
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const user = await verifyFirebaseToken(req);
  if (!user) {
    return res.status(401).json({ error: 'Unauthorized' });
  }

  if (!checkRateLimit(`photo-rev:${user.uid}`, 20, 60_000)) {
    return res.status(429).json({ error: 'Too many requests' });
  }

  const { targetUid, photoIds = [] } = req.body || {};
  if (!targetUid || !Array.isArray(photoIds)) {
    return res.status(400).json({ error: 'targetUid and photoIds are required' });
  }

  if (user.uid !== targetUid) {
    const granted = await checkTimedGrant(user.uid, targetUid, user.idToken);
    if (!granted) {
      return res.status(403).json({ error: 'Active timed photo access grant required.' });
    }
  }

  if (!isSupabaseConfigured()) {
    return res.status(503).json({ error: 'Supabase Storage is not configured.' });
  }

  const signedUrls = await Promise.all(
    photoIds.slice(0, 6).map((pid) => createSignedSupabaseUrl(`originals/${targetUid}/${pid}.jpg`, 90))
  );

  return res.status(200).json({
    signedUrls: signedUrls.filter(Boolean),
  });
}
