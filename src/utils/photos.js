// Signed photo URLs expire after 1 hour, so only photo IDs are ever stored
// (in users/{uid}.photos and publicProfiles/{uid}.photoIds). Fresh signed
// URLs are requested from the server whenever photos are shown.

export function toStoredPhotos(photos) {
  if (!Array.isArray(photos)) return [];
  const seen = new Set();
  const stored = [];
  for (const p of photos) {
    const photoId = typeof p === 'string' ? p : p?.photoId;
    if (!photoId || seen.has(photoId)) continue;
    seen.add(photoId);
    stored.push({ photoId });
  }
  return stored;
}

export function getPhotoIds(photos) {
  return toStoredPhotos(photos).map((p) => p.photoId);
}
