import { handleCors } from '../../_lib/cors.js';
import { verifyFirebaseToken } from '../../_lib/auth.js';
import { checkRateLimit } from '../../_lib/rateLimit.js';
import { getAdminDb, isFirebaseAdminConfigured } from '../../_lib/firebaseAdmin.js';
import { isSupabaseConfigured, createSignedSupabaseUrl } from '../../_lib/supabase.js';

const FIREBASE_DB_URL = (
  process.env.FIREBASE_DATABASE_URL || 'https://unblur-1852a-default-rtdb.firebaseio.com'
).replace(/\/$/, '');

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
    const urlsByPhotoId = {};
    if (isFirebaseAdminConfigured()) {
      const snap = await getAdminDb().ref(`blurredPhotos/${targetUid}`).get().catch(() => null);
      const val = snap?.val() || {};
      for (const pid of photoIds.slice(0, 6)) {
        if (val[pid]) urlsByPhotoId[pid] = val[pid];
      }
    } else {
      const r = await fetch(`${FIREBASE_DB_URL}/blurredPhotos/${targetUid}.json?auth=${user.idToken}`);
      if (r.ok) {
        const val = (await r.json()) || {};
        for (const pid of photoIds.slice(0, 6)) {
          if (val[pid]) urlsByPhotoId[pid] = val[pid];
        }
      }
    }
    return res.status(200).json({
      urlsByPhotoId,
      signedUrls: Object.values(urlsByPhotoId),
      expiresInSeconds: 3600,
    });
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
