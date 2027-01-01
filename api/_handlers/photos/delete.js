import { handleCors } from '../../_lib/cors.js';
import { verifyFirebaseToken } from '../../_lib/auth.js';
import { getAdminDb, isFirebaseAdminConfigured } from '../../_lib/firebaseAdmin.js';
import { isSupabaseConfigured, deleteFromSupabase } from '../../_lib/supabase.js';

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

  const { photoId } = req.body || {};
  if (!photoId) {
    return res.status(400).json({ error: 'photoId is required' });
  }

  if (isFirebaseAdminConfigured()) {
    await getAdminDb().ref(`privatePhotos/${user.uid}/${photoId}`).remove().catch(() => {});
  } else {
    await fetch(`${FIREBASE_DB_URL}/privatePhotos/${user.uid}/${photoId}.json?auth=${user.idToken}`, {
      method: 'DELETE',
    }).catch(() => {});
  }

  if (isSupabaseConfigured()) {
    await deleteFromSupabase([
      `originals/${user.uid}/${photoId}.jpg`,
      `blurred/${user.uid}/${photoId}.jpg`,
    ]);
  }

  return res.status(200).json({ ok: true });
}
