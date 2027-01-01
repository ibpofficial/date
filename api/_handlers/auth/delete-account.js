import { handleCors } from '../../_lib/cors.js';
import { verifyFirebaseToken } from '../../_lib/auth.js';
import { getAdminAuth, getAdminDb, isFirebaseAdminConfigured } from '../../_lib/firebaseAdmin.js';
import {
  isSupabaseConfigured,
  listSupabasePrefix,
  deleteFromSupabase,
} from '../../_lib/supabase.js';

export async function performAccountDeletion({ uid, adminDb, adminAuth, storage }) {
  // 1. Delete Supabase originals and blurred photos
  if (storage.isConfigured()) {
    const [origFiles, blurFiles] = await Promise.all([
      storage.listPrefix(`originals/${uid}`),
      storage.listPrefix(`blurred/${uid}`),
    ]);
    const allFiles = [...origFiles, ...blurFiles];
    if (allFiles.length > 0) {
      const deleted = await storage.deleteFiles(allFiles);
      if (!deleted) {
        throw new Error('Failed to delete photos from storage. Please retry.');
      }
      // Verify storage is empty
      const [remOrig, remBlur] = await Promise.all([
        storage.listPrefix(`originals/${uid}`),
        storage.listPrefix(`blurred/${uid}`),
      ]);
      if (remOrig.length > 0 || remBlur.length > 0) {
        throw new Error('Some photos remain in storage. Please retry.');
      }
    }
  }

  // 2. Gather all pairKeys and cross-user references
  const [userConnsSnap, allConnsSnap, allBlocksSnap, allLikesSnap, waitingSnap, appealsSnap, feedbackSnap] =
    await Promise.all([
      adminDb.ref(`userConnections/${uid}`).get(),
      adminDb.ref('connections').get(),
      adminDb.ref('blocks').get(),
      adminDb.ref('userLikes').get(),
      adminDb.ref('waitingRoomChat/messages').get(),
      adminDb.ref('appeals').get(),
      adminDb.ref('deletionFeedback').get(),
    ]);

  const pairKeys = new Set(Object.keys(userConnsSnap.val() || {}));
  const allConns = allConnsSnap.val() || {};
  for (const [pk, conn] of Object.entries(allConns)) {
    if (conn?.fromUid === uid || conn?.toUid === uid || pk.split('_').includes(uid)) {
      pairKeys.add(pk);
    }
  }

  const updates = {};

  // Pair-scoped nodes + other users' userConnections
  for (const pairKey of pairKeys) {
    updates[`connections/${pairKey}`] = null;
    updates[`chats/${pairKey}`] = null;
    updates[`reveals/${pairKey}`] = null;
    updates[`sparkConsent/${pairKey}`] = null;
    const conn = allConns[pairKey];
    let otherUid = '';
    if (conn) {
      otherUid = conn.fromUid === uid ? conn.toUid : conn.fromUid;
    } else if (pairKey.startsWith(`${uid}_`)) {
      otherUid = pairKey.slice(uid.length + 1);
    } else if (pairKey.endsWith(`_${uid}`)) {
      otherUid = pairKey.slice(0, pairKey.length - uid.length - 1);
    }
    if (otherUid) {
      updates[`userConnections/${otherUid}/${pairKey}`] = null;
    }
  }

  // User-owned top-level nodes
  updates[`users/${uid}`] = null;
  updates[`publicProfiles/${uid}`] = null;
  updates[`userVerification/${uid}`] = null;
  updates[`userLikes/${uid}`] = null;
  updates[`blocks/${uid}`] = null;
  updates[`userConnections/${uid}`] = null;
  updates[`blurredPhotos/${uid}`] = null;
  updates[`privatePhotos/${uid}`] = null;

  // Entries in other users' blocks and likes lists
  const allBlocks = allBlocksSnap.val() || {};
  for (const [otherUid, map] of Object.entries(allBlocks)) {
    if (otherUid !== uid && map && Object.prototype.hasOwnProperty.call(map, uid)) {
      updates[`blocks/${otherUid}/${uid}`] = null;
    }
  }

  const allLikes = allLikesSnap.val() || {};
  for (const [otherUid, map] of Object.entries(allLikes)) {
    if (otherUid !== uid && map && Object.prototype.hasOwnProperty.call(map, uid)) {
      updates[`userLikes/${otherUid}/${uid}`] = null;
    }
  }

  // Waiting room messages sent by this user
  const waitingMsgs = waitingSnap.val() || {};
  for (const [msgId, msg] of Object.entries(waitingMsgs)) {
    if (msg?.senderUid === uid) {
      updates[`waitingRoomChat/messages/${msgId}`] = null;
    }
  }

  // Appeals & deletion feedback tied to this uid
  const appeals = appealsSnap.val() || {};
  for (const [id, item] of Object.entries(appeals)) {
    if (item?.uid === uid) {
      updates[`appeals/${id}`] = null;
    }
  }
  const feedbacks = feedbackSnap.val() || {};
  for (const [id, item] of Object.entries(feedbacks)) {
    if (item?.uid === uid) {
      updates[`deletionFeedback/${id}`] = null;
    }
  }

  // NOTE: Safety reports made against this user (`reports` where reportedUid === uid)
  // are intentionally retained for community safety.

  await adminDb.ref().update(updates);

  // 3. Verify all primary DB nodes are gone before deleting Firebase Auth
  const verifySnaps = await Promise.all([
    adminDb.ref(`users/${uid}`).get(),
    adminDb.ref(`publicProfiles/${uid}`).get(),
    adminDb.ref(`userVerification/${uid}`).get(),
    adminDb.ref(`userLikes/${uid}`).get(),
    adminDb.ref(`blocks/${uid}`).get(),
    adminDb.ref(`userConnections/${uid}`).get(),
    adminDb.ref(`blurredPhotos/${uid}`).get(),
    adminDb.ref(`privatePhotos/${uid}`).get(),
  ]);
  if (verifySnaps.some((s) => s.exists())) {
    throw new Error('Some database records could not be removed. Please retry.');
  }

  // 4. Delete Firebase Auth account last
  await adminAuth.deleteUser(uid);

  return { deleted: true, verified: true, retainedSafetyReports: true };
}

export default async function handler(req, res) {
  if (handleCors(req, res)) return;
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const user = await verifyFirebaseToken(req);
  if (!user) {
    return res.status(401).json({ error: 'Unauthorized: please sign in again.' });
  }

  if (!isFirebaseAdminConfigured()) {
    return res.status(503).json({ error: 'Server database credentials are not configured.' });
  }

  try {
    const result = await performAccountDeletion({
      uid: user.uid,
      adminDb: getAdminDb(),
      adminAuth: getAdminAuth(),
      storage: {
        isConfigured: isSupabaseConfigured,
        listPrefix: listSupabasePrefix,
        deleteFiles: deleteFromSupabase,
      },
    });
    return res.status(200).json(result);
  } catch (err) {
    console.error('[delete-account] failed:', err?.message || err);
    return res.status(500).json({
      error: err?.message || 'Account deletion failed. Please retry.',
    });
  }
}
