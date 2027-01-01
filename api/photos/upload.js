import sharp from 'sharp';
import crypto from 'node:crypto';
import { verifyFirebaseToken } from '../_lib/auth.js';
import { checkRateLimit } from '../_lib/rateLimit.js';
import {
  isSupabaseConfigured,
  uploadToSupabase,
  createSignedSupabaseUrl,
} from '../_lib/supabase.js';

const MAX_BYTES = 4 * 1024 * 1024;
const ALLOWED_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp']);

export default async function handler(req, res) {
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
    // Strip EXIF metadata and normalize orientation
    const cleanOriginal = await sharp(rawBuffer)
      .rotate()
      .jpeg({ quality: 88 })
      .toBuffer();

    // Irreversible server-side blur: shrink to 20px wide, enlarge, apply Gaussian blur
    const blurredBuffer = await sharp(cleanOriginal)
      .resize({ width: 20 })
      .resize({ width: 480, kernel: sharp.kernel.cubic })
      .blur(18)
      .jpeg({ quality: 75 })
      .toBuffer();

    const photoId = crypto.randomUUID();
    const originalPath = `originals/${user.uid}/${photoId}.jpg`;
    const blurredPath = `blurred/${user.uid}/${photoId}.jpg`;

    if (!isSupabaseConfigured()) {
      return res.status(503).json({
        error: 'Supabase Storage is not configured. Set SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, and SUPABASE_BUCKET.',
      });
    }

    await uploadToSupabase(originalPath, cleanOriginal, 'image/jpeg');
    await uploadToSupabase(blurredPath, blurredBuffer, 'image/jpeg');
    const signedBlurredUrl = await createSignedSupabaseUrl(blurredPath, 3600);

    return res.status(200).json({
      photoId,
      blurredPath,
      signedBlurredUrl,
    });
  } catch (err) {
    return res.status(500).json({ error: err?.message || 'Failed to process photo' });
  }
}
