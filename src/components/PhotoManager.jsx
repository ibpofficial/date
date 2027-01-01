import { useState } from 'react';
import { Plus, Trash2, ChevronLeft, ChevronRight, Loader2, ShieldCheck } from 'lucide-react';
import { auth } from '../firebase';
import { resizeAndCompressImage } from '../utils/imageCompress';

const MAX_PHOTOS = 6;

export default function PhotoManager({ photos = [], onChange }) {
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState('');

  const handleAddFiles = async (e) => {
    const files = Array.from(e.target.files || []);
    e.target.value = '';
    if (!files.length) return;

    const remaining = MAX_PHOTOS - photos.length;
    if (remaining <= 0) {
      setError(`Maximum ${MAX_PHOTOS} photos allowed.`);
      return;
    }

    setError('');
    setUploading(true);

    try {
      const token = auth?.currentUser ? await auth.currentUser.getIdToken() : null;
      const nextPhotos = [...photos];

      for (const file of files.slice(0, remaining)) {
        const compressed = await resizeAndCompressImage(file);
        const headers = { 'Content-Type': 'application/json' };
        if (token) headers.Authorization = `Bearer ${token}`;

        const res = await fetch('/api/photos/upload', {
          method: 'POST',
          headers,
          body: JSON.stringify({
            base64: compressed.base64,
            mimeType: compressed.mimeType,
          }),
        });

        const data = await res.json();
        if (!res.ok) {
          throw new Error(data.error || 'Upload failed');
        }

        nextPhotos.push({
          photoId: data.photoId,
          blurredPath: data.blurredPath,
          signedBlurredUrl: data.signedBlurredUrl,
        });
      }

      onChange(nextPhotos);
    } catch (err) {
      setError(err?.message || 'Could not upload photo.');
    } finally {
      setUploading(false);
    }
  };

  const handleDelete = async (idx) => {
    const target = photos[idx];
    const next = photos.filter((_, i) => i !== idx);
    onChange(next);

    if (target?.photoId && auth?.currentUser) {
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
    const targetIdx = idx + dir;
    if (targetIdx < 0 || targetIdx >= photos.length) return;
    const copy = [...photos];
    const [item] = copy.splice(idx, 1);
    copy.splice(targetIdx, 0, item);
    onChange(copy);
  };

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <span className="text-xs font-semibold text-[#0F172A]">
          Profile Photos ({photos.length} / {MAX_PHOTOS})
        </span>
        <span className="inline-flex items-center gap-1 text-[11px] text-[#166534]">
          <ShieldCheck className="w-3.5 h-3.5" aria-hidden="true" />
          Blurred on server only
        </span>
      </div>

      <div className="grid grid-cols-3 gap-2.5">
        {photos.map((p, idx) => (
          <div
            key={p.photoId || idx}
            className="relative aspect-square rounded-xl overflow-hidden border border-[#E2E8F0] bg-[#F1F5F9] group"
          >
            {p.signedBlurredUrl ? (
              <img
                src={p.signedBlurredUrl}
                alt={`Server-blurred photo ${idx + 1}`}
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
                  disabled={idx === 0}
                  onClick={() => movePhoto(idx, -1)}
                  aria-label="Move photo left"
                  className="p-1 rounded bg-white/90 text-[#0F172A] disabled:opacity-40"
                >
                  <ChevronLeft className="w-3.5 h-3.5" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  disabled={idx === photos.length - 1}
                  onClick={() => movePhoto(idx, 1)}
                  aria-label="Move photo right"
                  className="p-1 rounded bg-white/90 text-[#0F172A] disabled:opacity-40"
                >
                  <ChevronRight className="w-3.5 h-3.5" aria-hidden="true" />
                </button>
              </div>
              <button
                type="button"
                onClick={() => handleDelete(idx)}
                aria-label="Delete photo"
                className="p-1 rounded bg-white/90 text-red-600"
              >
                <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
            </div>
          </div>
        ))}

        {photos.length < MAX_PHOTOS && (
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

      {error && (
        <p role="alert" className="text-xs text-red-700 bg-red-50 border border-red-200 rounded-lg px-3 py-2">
          {error}
        </p>
      )}
    </div>
  );
}
