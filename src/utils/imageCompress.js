const MAX_DIMENSION = 1600;
// The server accepts under 4 MB, but photos travel as base64 JSON through
// Vercel functions (4.5 MB body limit; base64 inflates ~33%). Cap the
// compressed binary at 2 MB so the request body stays safely under it.
const TARGET_BYTES = 2 * 1024 * 1024;
const ALLOWED_TYPES = ['image/jpeg', 'image/png', 'image/webp'];

/**
 * Resizes and compresses an image in the browser to stay under 4 MB.
 * Never blurs in the browser.
 */
export async function resizeAndCompressImage(file) {
  if (!ALLOWED_TYPES.includes(file.type)) {
    throw new Error('Only JPG, PNG, and WebP images are supported.');
  }

  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, MAX_DIMENSION / Math.max(bitmap.width, bitmap.height));
  const targetW = Math.max(1, Math.round(bitmap.width * scale));
  const targetH = Math.max(1, Math.round(bitmap.height * scale));

  const canvas = document.createElement('canvas');
  canvas.width = targetW;
  canvas.height = targetH;
  const ctx = canvas.getContext('2d');
  ctx.drawImage(bitmap, 0, 0, targetW, targetH);
  bitmap.close();

  let quality = 0.85;
  let blob = await new Promise((resolve) => canvas.toBlob(resolve, 'image/jpeg', quality));
  while (blob && blob.size > TARGET_BYTES && quality > 0.35) {
    quality -= 0.15;
    blob = await new Promise((resolve) => canvas.toBlob(resolve, 'image/jpeg', quality));
  }

  if (!blob || blob.size > TARGET_BYTES) {
    throw new Error('That photo is too large to upload even after compression. Please choose a smaller photo.');
  }

  const base64 = await new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result).split(',')[1]);
    reader.onerror = reject;
    reader.readAsDataURL(blob);
  });

  return {
    base64,
    mimeType: 'image/jpeg',
    sizeBytes: blob.size,
  };
}
