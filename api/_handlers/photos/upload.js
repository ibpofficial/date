import sharp from 'sharp';
import crypto from 'node:crypto';
import { handleCors } from '../../_lib/cors.js';
import { verifyFirebaseToken } from '../../_lib/auth.js';
import { checkRateLimit } from '../../_lib/rateLimit.js';
import { getAdminDb, isFirebaseAdminConfigured } from '../../_lib/firebaseAdmin.js';
import {
  isSupabaseConfigured,
  uploadToSupabase,
  createSignedSupabaseUrl,
} from '../../_lib/supabase.js';

const MAX_BYTES = 4 * 1024 * 1024;
const ALLOWED_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp']);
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
    return res.status(401).json({ error: 'Unauthorized: valid Firebase ID token required' });
  }

  if (!checkRateLimit(`photo-up:${user.uid}`, 15, 60_000)) {
    return res.status(429).json({ error: 'Too many uploads. Please wait a moment.' });
  }

  const { base64, mimeType } = req.body || {};
  if (!base64 || !ALLOWED_TYPES.has(mimeType)) {
    return res.status(400).json({ error: 'Invalid file type. Only JPG, PNG, and WebP are allowed.' });
  }

  const rawBuffer = Buffer.from(base64, 'base64');
  if (rawBuffer.length === 0 || rawBuffer.length > MAX_BYTES) {
    return res.status(400).json({ error: 'Photo must be under 4 MB.' });
  }

  try {
    // Strip EXIF metadata, normalize orientation, and cap size for fast Firebase storage
    const cleanOriginal = await sharp(rawBuffer)
      .rotate()
      .resize({ width: 960, withoutEnlargement: true })
      .jpeg({ quality: 82 })
      .toBuffer();

    // Irreversible server-side blur: shrink to 20px wide, enlarge, apply Gaussian blur
    const blurredBuffer = await sharp(cleanOriginal)
      .resize({ width: 20 })
      .resize({ width: 480, kernel: sharp.kernel.cubic })
      .blur(18)
      .jpeg({ quality: 70 })
      .toBuffer();

    const photoId = crypto.randomUUID();
    const blurredDataUrl = `data:image/jpeg;base64,${blurredBuffer.toString('base64')}`;

    if (!isSupabaseConfigured()) {
      const originalDataUrl = `data:image/jpeg;base64,${cleanOriginal.toString('base64')}`;
      if (isFirebaseAdminConfigured()) {
        await getAdminDb().ref(`privatePhotos/${user.uid}/${photoId}`).set(originalDataUrl);
      } else {
        const putRes = await fetch(
          `${FIREBASE_DB_URL}/privatePhotos/${user.uid}/${photoId}.json?auth=${user.idToken}`,
          {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(originalDataUrl),
          }
        );
        if (!putRes.ok) {
          throw new Error('Could not save private photo to Firebase.');
        }
      }

      return res.status(200).json({
        photoId,
        storageMode: 'firebase',
        signedBlurredUrl: blurredDataUrl,
        blurredDataUrl,
        expiresInSeconds: 0,
      });
    }

    const originalPath = `originals/${user.uid}/${photoId}.jpg`;
    const blurredPath = `blurred/${user.uid}/${photoId}.jpg`;

    await uploadToSupabase(originalPath, cleanOriginal, 'image/jpeg');
    await uploadToSupabase(blurredPath, blurredBuffer, 'image/jpeg');
    const signedBlurredUrl = await createSignedSupabaseUrl(blurredPath, 3600);

    return res.status(200).json({
      photoId,
      storageMode: 'supabase',
      blurredPath,
      // For immediate preview only. Clients must store the photoId, never this URL.
      signedBlurredUrl,
      expiresInSeconds: 3600,
    });
  } catch (err) {
    console.error('[api/photos/upload] failed:', err?.message || err);
    return res.status(500).json({ error: 'We could not process that photo. Please try again.' });
  }
}
