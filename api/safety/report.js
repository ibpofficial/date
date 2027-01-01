import { handleCors } from '../_lib/cors.js';
import { verifyFirebaseToken } from '../_lib/auth.js';
import { checkRateLimit } from '../_lib/rateLimit.js';
import { getAdminDb, isFirebaseAdminConfigured } from '../_lib/firebaseAdmin.js';

export default async function handler(req, res) {
  if (handleCors(req, res)) return;
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const user = await verifyFirebaseToken(req);
  if (!user) {
    return res.status(401).json({ error: 'Unauthorized' });
  }

  if (!checkRateLimit(`report:${user.uid}`, 10, 300_000)) {
    return res.status(429).json({ error: 'Too many reports submitted. Please wait a few minutes.' });
  }

  if (!isFirebaseAdminConfigured()) {
    return res.status(503).json({ error: 'Server database credentials are not configured.' });
  }

  const {
    pairKey = '',
    reportedUid = '',
    reason = '',
    details = '',
    includeEvidence = false,
  } = req.body || {};

  if (!reason || typeof reason !== 'string') {
    return res.status(400).json({ error: 'A report reason is required.' });
  }

  const adminDb = getAdminDb();
  let evidence = [];
  let resolvedReportedUid = reportedUid;

  if (pairKey) {
    const connSnap = await adminDb.ref(`connections/${pairKey}`).get();
    const conn = connSnap.val();
    if (conn && (conn.fromUid === user.uid || conn.toUid === user.uid)) {
      if (!resolvedReportedUid) {
        resolvedReportedUid = conn.fromUid === user.uid ? conn.toUid : conn.fromUid;
      }
      if (includeEvidence) {
        const msgsSnap = await adminDb
          .ref(`chats/${pairKey}/messages`)
          .orderByChild('createdAt')
          .limitToLast(20)
          .get();
        const raw = msgsSnap.val() || {};
        evidence = Object.entries(raw)
          .map(([id, m]) => ({
            id,
            senderUid: m.senderUid || '',
            text: String(m.text || '').slice(0, 500),
            timestamp: m.timestamp || '',
            createdAt: m.createdAt || 0,
            warned: Boolean(m.warned),
          }))
          .sort((a, b) => (a.createdAt || 0) - (b.createdAt || 0));
      }
    }
  }

  let reportedEmail = '';
  if (resolvedReportedUid) {
    const uSnap = await adminDb.ref(`users/${resolvedReportedUid}/email`).get();
    reportedEmail = uSnap.val() || '';
  }

  const reportRef = adminDb.ref('reports').push();
  const entry = {
    id: reportRef.key,
    reporterUid: user.uid,
    reportedUid: resolvedReportedUid || '',
    reportedEmail,
    pairKey: pairKey || '',
    reason: reason.trim().slice(0, 200),
    details: String(details || '').trim().slice(0, 1000),
    includeEvidence: Boolean(includeEvidence),
    evidence,
    status: 'open',
    createdAt: Date.now(),
  };

  await reportRef.set(entry);

  return res.status(200).json({ ok: true, reportId: reportRef.key });
}
