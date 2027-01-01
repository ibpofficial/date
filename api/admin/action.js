import crypto from 'node:crypto';
import { handleCors } from '../_lib/cors.js';
import { verifyFirebaseToken } from '../_lib/auth.js';
import { getAdminAuth, getAdminDb, isFirebaseAdminConfigured } from '../_lib/firebaseAdmin.js';

export function hashEmail(email) {
  return crypto
    .createHash('sha256')
    .update(String(email || '').trim().toLowerCase())
    .digest('hex');
}

export default async function handler(req, res) {
  if (handleCors(req, res)) return;
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const adminUser = await verifyFirebaseToken(req);
  if (!adminUser || !adminUser.isAdmin) {
    return res.status(403).json({ error: 'Forbidden: verified admin claim required.' });
  }

  if (!isFirebaseAdminConfigured()) {
    return res.status(503).json({ error: 'Server database credentials are not configured.' });
  }

  const { action, targetUid, reportId, note = '' } = req.body || {};
  if (!action) {
    return res.status(400).json({ error: 'action is required.' });
  }

  const adminDb = getAdminDb();

  if (action === 'resolve_report') {
    if (!reportId) return res.status(400).json({ error: 'reportId is required.' });
    await adminDb.ref(`reports/${reportId}`).update({
      status: 'resolved',
      resolvedAt: Date.now(),
      resolvedBy: adminUser.uid,
    });
    return res.status(200).json({ ok: true });
  }

  if (!targetUid) {
    return res.status(400).json({ error: 'targetUid is required.' });
  }

  if (action === 'warn') {
    const snap = await adminDb.ref(`users/${targetUid}/warnings/adminWarnings`).get();
    const count = Number(snap.val() || 0) + 1;
    await adminDb.ref(`users/${targetUid}`).update({
      'warnings/adminWarnings': count,
      'warnings/lastAdminNote': String(note || 'Safety warning issued by moderator.').slice(0, 300),
      'warnings/lastAdminWarnAt': Date.now(),
    });
    return res.status(200).json({ ok: true, adminWarnings: count });
  }

  if (action === 'pause') {
    await adminDb.ref(`users/${targetUid}`).update({
      accountPaused: true,
      pauseReason: String(note || 'Paused by safety moderator for review.').slice(0, 300),
    });
    return res.status(200).json({ ok: true });
  }

  if (action === 'unpause') {
    await adminDb.ref(`users/${targetUid}`).update({
      accountPaused: false,
      chatPausedUntil: 0,
      pauseReason: null,
    });
    return res.status(200).json({ ok: true });
  }

  if (action === 'ban') {
    const userSnap = await adminDb.ref(`users/${targetUid}`).get();
    const userData = userSnap.val() || {};
    let email = userData.email || '';

    try {
      const authRecord = await getAdminAuth().getUser(targetUid);
      if (!email && authRecord.email) email = authRecord.email;
      await getAdminAuth().updateUser(targetUid, { disabled: true });
    } catch {
      // Auth record may already be disabled or missing
    }

    await adminDb.ref(`users/${targetUid}`).update({
      banned: true,
      accountPaused: true,
      bannedAt: Date.now(),
      banReason: String(note || 'Permanently banned for safety violation.').slice(0, 300),
    });
    await adminDb.ref(`publicProfiles/${targetUid}`).remove().catch(() => {});

    if (email) {
      await adminDb.ref(`bannedEmails/${hashEmail(email)}`).set({
        bannedAt: Date.now(),
        uid: targetUid,
      });
    }

    if (reportId) {
      await adminDb.ref(`reports/${reportId}`).update({
        status: 'resolved',
        resolvedAt: Date.now(),
        resolvedBy: adminUser.uid,
        resolutionAction: 'ban',
      });
    }

    return res.status(200).json({ ok: true });
  }

  return res.status(400).json({ error: `Unknown action: ${action}` });
}
