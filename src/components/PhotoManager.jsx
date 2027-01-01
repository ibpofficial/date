import { useCallback, useEffect, useRef, useState } from 'react';
import { Plus, Trash2, ChevronLeft, ChevronRight, Loader2, ShieldCheck, RotateCcw } from 'lucide-react';
import { get, ref, remove, set } from 'firebase/database';
import { auth, db } from '../firebase';
import { resizeAndCompressImage } from '../utils/imageCompress';
import { toStoredPhotos } from '../utils/photos';

const MAX_PHOTOS = 6;

async function parseJsonSafe(res) {
  try {
    return await res.json();
  } catch {
    return {};
  }
}

function friendlyUploadError(status, serverMessage) {
  if (status === 401) return 'Your sign-in session has expired. Sign out, sign back in, then tap Retry.';
  if (status === 413) return 'That photo is too large to send. Please choose a smaller photo.';
  if (status === 429) return 'Too many uploads in a short time. Wait a few seconds, then tap Retry.';
  if (status === 503) return serverMessage || 'Photo storage is not set up on the server yet.';
  return serverMessage || `Upload failed (status ${status}). Please tap Retry.`;
}

export default function PhotoManager({ photos = [], onChange }) {
  const storedPhotos = toStoredPhotos(photos);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState('');
  const [failedFiles, setFailedFiles] = useState([]);
  // Signed URLs live only in this state. They expire after 1 hour and are
  // never written to Firebase, localStorage, or the parent's photo objects.
  const [previewUrls, setPreviewUrls] = useState({});
  const [previewError, setPreviewError] = useState('');
  const uploadingRef = useRef(false);
  const refetchAttemptedRef = useRef(new Set());

  const fetchFreshUrls = useCallback(async (photoIds) => {
    const uid = auth?.currentUser?.uid;
    if (!uid || !photoIds.length) return {};
    let urls = {};
    try {
      const token = await auth.currentUser.getIdToken();
      const res = await fetch('/api/photos/blurred', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ targetUid: uid, photoIds }),
      });
      const data = await parseJsonSafe(res);
      if (res.ok && data.urlsByPhotoId) {
        urls = data.urlsByPhotoId;
      }
    } catch {
      // Fall back to Firebase RTDB blurredPhotos
    }

    if (db && photoIds.some((id) => !urls[id])) {
      try {
        const snap = await get(ref(db, `blurredPhotos/${uid}`));
        if (snap.exists()) {
          const val = snap.val() || {};
          photoIds.forEach((id) => {
            if (!urls[id] && val[id]) urls[id] = val[id];
          });
        }
      } catch {
        // Ignore RTDB fallback error
      }
    }
    return urls;
  }, []);

  // Request fresh signed URLs whenever the set of photo IDs changes
  // (first mount after a reload, reorder back, another device, ...).
  const photoIdsKey = storedPhotos.map((p) => p.photoId).join(',');
  useEffect(() => {
    if (!photoIdsKey) return undefined;
    let active = true;
    fetchFreshUrls(photoIdsKey.split(','))
      .then((urls) => {
        if (active && Object.keys(urls).length) {
          setPreviewUrls((prev) => ({ ...prev, ...urls }));
          setPreviewError('');
        }
      })
      .catch((err) => {
        if (active) setPreviewError(err?.message || 'Could not load photo previews.');
      });
    return () => {
      active = false;
    };
  }, [photoIdsKey, fetchFreshUrls]);

  const handleImgError = async (photoId) => {
    if (refetchAttemptedRef.current.has(photoId)) return;
    refetchAttemptedRef.current.add(photoId);
    try {
      const urls = await fetchFreshUrls([photoId]);
      if (urls[photoId]) setPreviewUrls((prev) => ({ ...prev, ...urls }));
    } catch {
      // Placeholder stays; the grid note explains previews could not load.
    }
  };

  const uploadOne = async (file) => {
    if (!auth?.currentUser) {
      throw new Error('You need to be signed in to upload photos.');
    }
    const compressed = await resizeAndCompressImage(file);

    const attempt = async (forceRefresh) => {
      const token = await auth.currentUser.getIdToken(forceRefresh);
      return fetch('/api/photos/upload', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          base64: compressed.base64,
          mimeType: compressed.mimeType,
        }),
      });
    };

    let res = await attempt(false);
    if (res.status === 401) res = await attempt(true);
    const data = await parseJsonSafe(res);
    if (!res.ok || !data.photoId) {
      throw new Error(friendlyUploadError(res.status, data.error));
    }
    return data;
  };

  const uploadFiles = async (files) => {
    if (uploadingRef.current || !files.length) return;
    uploadingRef.current = true;
    setUploading(true);
    setError('');
    setPreviewError('');

    // Work on the stored ({ photoId } only) shape from the start.
    const working = [...storedPhotos];
    const failures = [];

    try {
      for (const file of files) {
        if (working.length >= MAX_PHOTOS) {
          failures.push({ file, message: `Maximum ${MAX_PHOTOS} photos allowed.` });
          continue;
        }
        try {
          const data = await uploadOne(file);
          working.push({ photoId: data.photoId });
          if (data.blurredDataUrl && db && auth?.currentUser?.uid) {
            await set(ref(db, `blurredPhotos/${auth.currentUser.uid}/${data.photoId}`), data.blurredDataUrl).catch(() => {});
          }
          if (data.signedBlurredUrl) {
            setPreviewUrls((prev) => ({ ...prev, [data.photoId]: data.signedBlurredUrl }));
          }
          // Save each success immediately: a later failure can't orphan it,
          // and a Retry never re-uploads a photo that already succeeded.
          onChange(toStoredPhotos(working));
        } catch (err) {
          failures.push({ file, message: err?.message || 'Could not upload that photo.' });
        }
      }

      if (failures.length) {
        setFailedFiles(failures.map((f) => f.file));
        const first = failures[0];
        setError(
          failures.length === 1
            ? `${first.file?.name ? `${first.file.name}: ` : ''}${first.message}`
            : `${failures.length} photos could not be uploaded. First error: ${first.message}`
        );
      } else {
        setFailedFiles([]);
      }
    } finally {
      uploadingRef.current = false;
      setUploading(false);
    }
  };

  const handleAddFiles = (e) => {
    const files = Array.from(e.target.files || []);
    e.target.value = '';
    if (!files.length || uploadingRef.current) return;
    if (storedPhotos.length >= MAX_PHOTOS) {
      setError(`Maximum ${MAX_PHOTOS} photos allowed.`);
      return;
    }
    const room = MAX_PHOTOS - storedPhotos.length;
    uploadFiles(files.slice(0, room));
  };

  const handleRetry = () => {
    if (uploadingRef.current || !failedFiles.length) return;
    const files = failedFiles;
    setFailedFiles([]);
    uploadFiles(files);
  };

  const handleDelete = async (idx) => {
    if (uploadingRef.current) return;
    const target = storedPhotos[idx];
    const next = storedPhotos.filter((_, i) => i !== idx);
    onChange(toStoredPhotos(next));
    if (target?.photoId) {
      setPreviewUrls((prev) => {
        const copy = { ...prev };
        delete copy[target.photoId];
        return copy;
      });
    }

    if (target?.photoId && auth?.currentUser) {
      if (db) {
        remove(ref(db, `blurredPhotos/${auth.currentUser.uid}/${target.photoId}`)).catch(() => {});
      }
      try {
        const token = await auth.currentUser.getIdToken();
        await fetch('/api/photos/delete', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({ photoId: target.photoId }),
        });
      } catch {
        // Ignore background cleanup error
      }
    }
  };

  const movePhoto = (idx, dir) => {
    if (uploadingRef.current) return;
    const targetIdx = idx + dir;
    if (targetIdx < 0 || targetIdx >= storedPhotos.length) return;
    const copy = [...storedPhotos];
    const [item] = copy.splice(idx, 1);
    copy.splice(targetIdx, 0, item);
    onChange(toStoredPhotos(copy));
  };

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <span className="text-xs font-semibold text-[#0F172A]">
          Profile Photos ({storedPhotos.length} / {MAX_PHOTOS})
        </span>
        <span className="inline-flex items-center gap-1 text-[11px] text-[#166534]">
          <ShieldCheck className="w-3.5 h-3.5" aria-hidden="true" />
          Blurred on server only
        </span>
      </div>

      <div className="grid grid-cols-3 gap-2.5">
        {storedPhotos.map((p, idx) => (
          <div
            key={p.photoId || idx}
            className="relative aspect-square rounded-xl overflow-hidden border border-[#E2E8F0] bg-[#F1F5F9] group"
          >
            {previewUrls[p.photoId] ? (
              <img
                src={previewUrls[p.photoId]}
                alt={`Server-blurred photo ${idx + 1}`}
                onError={() => handleImgError(p.photoId)}
                className="w-full h-full object-cover"
              />
            ) : (
              <div className="w-full h-full flex items-center justify-center text-xs text-[#64748B]">
                Blurred #{idx + 1}
              </div>
            )}

            <div className="absolute inset-x-1 bottom-1 flex items-center justify-between gap-1">
              <div className="flex gap-1">
                <button
                  type="button"
                  disabled={idx === 0 || uploading}
                  onClick={() => movePhoto(idx, -1)}
                  aria-label="Move photo left"
                  className="p-1 rounded bg-white/90 text-[#0F172A] disabled:opacity-40"
                >
                  <ChevronLeft className="w-3.5 h-3.5" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  disabled={idx === storedPhotos.length - 1 || uploading}
                  onClick={() => movePhoto(idx, 1)}
                  aria-label="Move photo right"
                  className="p-1 rounded bg-white/90 text-[#0F172A] disabled:opacity-40"
                >
                  <ChevronRight className="w-3.5 h-3.5" aria-hidden="true" />
                </button>
              </div>
              <button
                type="button"
                disabled={uploading}
                onClick={() => handleDelete(idx)}
                aria-label="Delete photo"
                className="p-1 rounded bg-white/90 text-red-600 disabled:opacity-40"
              >
                <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
            </div>
          </div>
        ))}

        {storedPhotos.length < MAX_PHOTOS && (
          <label className="aspect-square rounded-xl border border-dashed border-slate-300 bg-[#F8FAFC] hover:border-[#0F172A] flex flex-col items-center justify-center gap-1 cursor-pointer text-[#475569]">
            {uploading ? (
              <Loader2 className="w-5 h-5 animate-spin" aria-hidden="true" />
            ) : (
              <>
                <Plus className="w-5 h-5" aria-hidden="true" />
                <span className="text-[11px] font-medium">Add Photo</span>
              </>
            )}
            <input
              type="file"
              accept="image/jpeg,image/png,image/webp"
              multiple
              disabled={uploading}
              onChange={handleAddFiles}
              className="sr-only"
            />
          </label>
        )}
      </div>

      {previewError && !error && (
        <p role="alert" className="text-xs text-[#92400E] bg-amber-50 border border-amber-200 rounded-lg px-3 py-2">
          {previewError} The photo IDs are saved — previews will load again when the server is reachable.
        </p>
      )}

      {error && (
        <div role="alert" className="text-xs text-red-700 bg-red-50 border border-red-200 rounded-lg px-3 py-2 space-y-2">
          <p>{error}</p>
          {failedFiles.length > 0 && (
            <button
              type="button"
              disabled={uploading}
              onClick={handleRetry}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white border border-red-200 text-red-700 font-semibold text-xs min-h-[36px] disabled:opacity-50"
            >
              {uploading ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
              ) : (
                <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
              )}
              <span>{uploading ? 'Retrying…' : 'Retry upload'}</span>
            </button>
          )}
        </div>
      )}
    </div>
  );
}
