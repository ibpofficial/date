import { handleCors } from '../../_lib/cors.js';
import { verifyFirebaseToken } from '../../_lib/auth.js';
import { checkRateLimit } from '../../_lib/rateLimit.js';
import { getAdminDb, isFirebaseAdminConfigured } from '../../_lib/firebaseAdmin.js';
import { runServerGate } from '../../_lib/moderation.js';
import { sendPushToUser } from '../../_lib/push.js';

const BLOCK_REASONS = {
  number: 'Sharing phone numbers is not permitted for your safety.',
  link: 'Sharing external links or email addresses is not permitted.',
  threat: 'Threatening language is not allowed.',
  blackmail: 'Blackmail or sharing private media threats are not allowed.',
  sexual: 'Explicit sexual content or requests are not allowed.',
  money: 'Asking for money, UPI, or OTPs is not allowed.',
  abuse: 'Abusive language is not allowed. Please keep conversations respectful.',
  age: 'Your account has been paused for manual age verification.',
};

export default async function handler(req, res) {
  if (handleCors(req, res)) return;
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  try {

  const user = await verifyFirebaseToken(req);
  if (!user) {
    return res.status(401).json({ error: 'Unauthorized: valid Firebase ID token required' });
  }

  if (!checkRateLimit(`chat-send:${user.uid}`, 30, 60_000)) {
    return res.status(429).json({ error: 'You are sending messages too fast. Please slow down.' });
  }

  if (!isFirebaseAdminConfigured()) {
    return res.status(503).json({ error: 'Server database credentials are not configured.' });
  }

  const { pairKey, text, confirmWarn = false } = req.body || {};
  const trimmed = typeof text === 'string' ? text.trim() : '';
  if (!pairKey || typeof pairKey !== 'string' || !trimmed) {
    return res.status(400).json({ error: 'pairKey and non-empty text are required.' });
  }
  if (trimmed.length > 1000) {
    return res.status(400).json({ error: 'Message is too long (max 1000 characters).' });
  }

  const adminDb = getAdminDb();

  // Verify connection & participants
  const connSnap = await adminDb.ref(`connections/${pairKey}`).get();
  const conn = connSnap.val();
  if (!conn || conn.status !== 'accepted') {
    return res.status(403).json({ error: 'You can only message accepted matches.' });
  }
  if (conn.fromUid !== user.uid && conn.toUid !== user.uid) {
    return res.status(403).json({ error: 'Forbidden: you are not part of this conversation.' });
  }
  const otherUid = conn.fromUid === user.uid ? conn.toUid : conn.fromUid;

  // Verify not blocked & check sender/other account settings
  const [blockA, blockB, senderSnap, otherFirstSnap, msgsSnap] = await Promise.all([
    adminDb.ref(`blocks/${user.uid}/${otherUid}`).get(),
    adminDb.ref(`blocks/${otherUid}/${user.uid}`).get(),
    adminDb.ref(`users/${user.uid}`).get(),
    adminDb.ref(`users/${otherUid}/onlyICanSendFirstMessage`).get(),
    adminDb.ref(`chats/${pairKey}/messages`).get(),
  ]);

  if (blockA.exists() || blockB.exists()) {
    return res.status(403).json({ error: 'This conversation is unavailable.' });
  }

  const senderData = senderSnap.val() || {};
  if (senderData.banned === true) {
    return res.status(403).json({ error: 'Your account has been suspended.' });
  }
  if (senderData.accountPaused === true) {
    return res.status(403).json({
      error: 'Your account is paused for safety review. You can submit an appeal in Settings.',
      accountPaused: true,
    });
  }
  const chatPausedUntil = Number(senderData.chatPausedUntil || 0);
  if (chatPausedUntil > Date.now()) {
    const hoursLeft = Math.max(1, Math.ceil((chatPausedUntil - Date.now()) / 3_600_000));
    return res.status(403).json({
      error: `Your chat is paused for ${hoursLeft}h due to repeated safety blocks.`,
      chatPausedUntil,
    });
  }

  const rawMsgs = msgsSnap.val() || {};
  const recentMessages = Object.entries(rawMsgs)
    .map(([id, m]) => ({ id, ...m }))
    .sort((a, b) => (a.createdAt || 0) - (b.createdAt || 0));

  const humanMessages = recentMessages.filter((m) => m.senderUid && m.senderUid !== 'spark');
  if (humanMessages.length === 0 && otherFirstSnap.val() === true) {
    return res.status(403).json({
      result: 'block',
      reason: 'This person chose to send the first message. Wait for them to say hello first.',
    });
  }

  const gateResult = await runServerGate({
    text: trimmed,
    senderUid: user.uid,
    recentMessages,
    adminDb,
  });

  // Special case: selfharm -> flag chat for human review & return Tele-MANAS 14416
  if (gateResult.category === 'selfharm') {
    await adminDb.ref(`chats/${pairKey}/meta`).update({
      selfHarmFlagged: true,
      selfHarmFlaggedAt: Date.now(),
    });
    await adminDb.ref('reports').push().set({
      reporterUid: 'system',
      reportedUid: user.uid,
      pairKey,
      reason: 'Self-harm signal detected (Tele-MANAS 14416 shown)',
      status: 'open',
      createdAt: Date.now(),
    });
  }

  // Special case: age -> if AI flags a real under-18 statement, pause account for manual review
  if (gateResult.category === 'age' && gateResult.ai && gateResult.ai.result !== 'ok') {
    await adminDb.ref(`users/${user.uid}`).update({
      accountPaused: true,
      pauseReason: 'under_18_review',
    });
    return res.status(403).json({
      result: 'block',
      category: 'age',
      accountPaused: true,
      reason: BLOCK_REASONS.age,
    });
  }

  // AI failed on a `review` message -> hold and ask user to retry
  if (gateResult.retry) {
    return res.status(503).json({
      result: 'hold',
      helpline: gateResult.helpline,
      error: 'Safety check could not complete right now. Please retry.',
    });
  }

  const prevBlocks = Number(senderData.warnings?.blocks || 0);
  const isBlocked =
    gateResult.action === 'block' ||
    (gateResult.action === 'review' && gateResult.ai?.result === 'block');

  if (isBlocked) {
    const nextBlocks = prevBlocks + 1;
    const warningPatch = {
      'warnings/blocks': nextBlocks,
      'warnings/lastBlockAt': Date.now(),
    };
    const isSevere = ['threat', 'blackmail', 'sexual'].includes(gateResult.category);
    let warningAction = 'reminder';
    let nextChatPausedUntil = chatPausedUntil;
    let nextAccountPaused = false;

    if (isSevere) {
      warningPatch.accountPaused = true;
      warningPatch.pauseReason = gateResult.category || 'severe_violation';
      warningAction = 'account_paused';
      nextAccountPaused = true;
    } else if (nextBlocks >= 3) {
      nextChatPausedUntil = Date.now() + 24 * 60 * 60 * 1000;
      warningPatch.chatPausedUntil = nextChatPausedUntil;
      warningAction = 'paused_24h';
    }

    await adminDb.ref(`users/${user.uid}`).update(warningPatch);

    return res.status(400).json({
      result: 'block',
      category: gateResult.category,
      helpline: gateResult.helpline,
      reason:
        BLOCK_REASONS[gateResult.category] ||
        'This message violates our safety guidelines and cannot be sent.',
      warningAction,
      accountPaused: nextAccountPaused,
      chatPausedUntil: nextChatPausedUntil,
    });
  }

  const isWarn = gateResult.action === 'review' && gateResult.ai?.result === 'warn';

  // Server allows "Send anyway" (confirmWarn: true) ONLY for `warn`
  if (isWarn && !confirmWarn) {
    await adminDb.ref(`chats/${pairKey}/meta`).update({ hasWarnings: true });
    return res.status(200).json({
      result: 'warn',
      category: gateResult.category,
      helpline: gateResult.helpline,
      gentlerRewrite: gateResult.ai?.rewrite || '',
      prompt: 'This might make them uncomfortable. Want to say it differently?',
    });
  }

  const now = Date.now();
  const timestamp = new Date(now).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  const isWarnedDelivery = Boolean(isWarn && confirmWarn);
  const metaSnap = await adminDb.ref(`chats/${pairKey}/meta/disappearAfterMs`).get();
  const disappearAfterMs = Number(metaSnap.val() || 0);
  if (isWarnedDelivery) {
    await adminDb.ref(`chats/${pairKey}/meta`).update({ hasWarnings: true });
  }

  // Opportunistically clean up expired disappearing messages
  const expiredIds = recentMessages
    .filter((m) => m.expiresAt && Number(m.expiresAt) <= now)
    .map((m) => m.id);
  if (expiredIds.length > 0) {
    const cleanupPatch = {};
    for (const expId of expiredIds) {
      cleanupPatch[expId] = null;
    }
    await adminDb.ref(`chats/${pairKey}/messages`).update(cleanupPatch).catch(() => {});
  }

  const newMsgRef = adminDb.ref(`chats/${pairKey}/messages`).push();
  await newMsgRef.set({
    senderUid: user.uid,
    text: trimmed,
    timestamp,
    createdAt: now,
    ...(disappearAfterMs > 0 ? { expiresAt: now + disappearAfterMs } : {}),
    ...(isWarnedDelivery ? { warned: true } : {}),
  });

  // Send background push notification to the recipient (never log message text)
  const otherNotifSnap = await adminDb.ref(`users/${otherUid}/notifications/messages`).get();
  if (otherNotifSnap.val() !== false) {
    const senderName = senderData.name || 'Your match';
    const preview = isWarnedDelivery ? 'Sent a message (tap to view)' : trimmed.slice(0, 80);
    await sendPushToUser(adminDb, otherUid, {
      title: `${senderName} 💬`,
      body: preview,
      url: `/chat/${pairKey}`,
    });
  }

  return res.status(200).json({
    result: 'send',
    warned: isWarnedDelivery,
    helpline: gateResult.helpline,
    messageId: newMsgRef.key,
  });
  } catch (err) {
    console.error('[api/chat/send] error:', err?.message || err);
    return res.status(500).json({ error: err?.message || 'Internal server error while sending message.' });
  }
}
