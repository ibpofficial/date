import { handleCors } from '../../_lib/cors.js';
import { verifyFirebaseToken } from '../../_lib/auth.js';
import { checkRateLimit } from '../../_lib/rateLimit.js';
import { isSupabaseConfigured, createSignedSupabaseUrl } from '../../_lib/supabase.js';

export default async function handler(req, res) {
  if (handleCors(req, res)) return;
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
    return res.status(503).json({ error: 'Photo storage is not configured on the server yet.' });
  }

  // Fresh 1-hour signed URLs, keyed by photoId so one missing photo cannot
  // shift the others out of place.
  const entries = await Promise.all(
    photoIds.slice(0, 6).map(async (pid) => {
      const url = await createSignedSupabaseUrl(`blurred/${targetUid}/${pid}.jpg`, 3600);
      return [pid, url];
    })
  );
  const urlsByPhotoId = {};
  for (const [pid, url] of entries) {
    if (url) urlsByPhotoId[pid] = url;
  }

  return res.status(200).json({
    urlsByPhotoId,
    signedUrls: Object.values(urlsByPhotoId),
    expiresInSeconds: 3600,
  });
}
