import { verifyFirebaseToken } from '../_lib/auth.js';
import { checkRateLimit } from '../_lib/rateLimit.js';
import { isSupabaseConfigured, createSignedSupabaseUrl } from '../_lib/supabase.js';

const FIREBASE_DB_URL = (
  process.env.FIREBASE_DATABASE_URL || 'https://unblur-1852a-default-rtdb.firebaseio.com'
).replace(/\/$/, '');

async function checkMutualConsent(requesterUid, targetUid, idToken) {
  const pairKey = [requesterUid, targetUid].sort().join('_');
  const authParam = process.env.FIREBASE_DATABASE_SECRET || idToken;
  const res = await fetch(`${FIREBASE_DB_URL}/reveals/${pairKey}.json?auth=${authParam}`);
  if (!res.ok) return false;
  const data = await res.json();
  return Boolean(data && data[requesterUid] === true && data[targetUid] === true);
}

export default async function handler(req, res) {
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
    const consented = await checkMutualConsent(user.uid, targetUid, user.idToken);
    if (!consented) {
      return res.status(403).json({ error: 'Mutual consent required before viewing original photos.' });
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
