import { handleCors } from '../../_lib/cors.js';
import { verifyFirebaseToken } from '../../_lib/auth.js';
import { getAdminDb, isFirebaseAdminConfigured } from '../../_lib/firebaseAdmin.js';
import { hashEmail } from '../../admin/action.js';

export default async function handler(req, res) {
  if (handleCors(req, res)) return;
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const user = await verifyFirebaseToken(req);
  if (!user) {
    return res.status(401).json({ error: 'Unauthorized' });
  }

  if (!isFirebaseAdminConfigured()) {
    return res.status(200).json({ banned: false });
  }

  const adminDb = getAdminDb();
  const [userBannedSnap, emailBannedSnap] = await Promise.all([
    adminDb.ref(`users/${user.uid}/banned`).get(),
    user.email ? adminDb.ref(`bannedEmails/${hashEmail(user.email)}`).get() : Promise.resolve(null),
  ]);

  const isBanned = Boolean(userBannedSnap.val() === true || emailBannedSnap?.exists());
  return res.status(200).json({ banned: isBanned });
}
