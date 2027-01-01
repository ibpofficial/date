import { verifyFirebaseToken } from '../_lib/auth.js';
import { checkRateLimit } from '../_lib/rateLimit.js';
import { isSupabaseConfigured, createSignedSupabaseUrl } from '../_lib/supabase.js';

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const user = await verifyFirebaseToken(req);
  if (!user) {
    return res.status(401).json({ error: 'Unauthorized' });
  }

  if (!checkRateLimit(`photo-blur:${user.uid}`, 60, 60_000)) {
    return res.status(429).json({ error: 'Too many requests' });
  }

  const { targetUid, photoIds = [] } = req.body || {};
  if (!targetUid || !Array.isArray(photoIds)) {
    return res.status(400).json({ error: 'targetUid and photoIds are required' });
  }

  if (!isSupabaseConfigured()) {
    return res.status(200).json({ signedUrls: [] });
  }

  const signedUrls = await Promise.all(
    photoIds.slice(0, 6).map((pid) => createSignedSupabaseUrl(`blurred/${targetUid}/${pid}.jpg`, 3600))
  );

  return res.status(200).json({
    signedUrls: signedUrls.filter(Boolean),
  });
}
