import { useState } from 'react';
import { ImagePlus, Trash2, AlertTriangle, Loader2, ShieldCheck } from 'lucide-react';
import { auth } from '../firebase';
import { resizeAndCompressImage } from '../utils/imageCompress';
import { detectHumanLocally } from '../utils/localHumanDetector';

const MAX_VIBE_IMAGES = 4;

export default function VibeGalleryManager({ images = [], onChange }) {
  const [checking, setChecking] = useState(false);
  const [error, setError] = useState('');
  const [statusMsg, setStatusMsg] = useState('');

  const handleUpload = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file || checking) return;
    if (images.length >= MAX_VIBE_IMAGES) {
      setError(`Maximum ${MAX_VIBE_IMAGES} vibe images allowed.`);
      return;
    }

    setError('');
    setStatusMsg('Compressing & scanning image for humans...');
    setChecking(true);

    try {
      const { base64, mimeType } = await resizeAndCompressImage(file, 720, 0.72);
      const dataUrl = `data:${mimeType};base64,${base64}`;

      // 1. Real local neural-network person detection (TensorFlow.js COCO-SSD)
      const localCheck = await detectHumanLocally(dataUrl);
      if (localCheck.hasHuman) {
        setStatusMsg('');
        setError(localCheck.reason || 'Human detected! Only upload photos without people.');
        return;
      }

      // 2. Server-side safety check (when available)
      const token = auth?.currentUser ? await auth.currentUser.getIdToken() : '';
      let serverChecked = false;
      try {
        const res = await fetch('/api/ai/check-no-human', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            ...(token ? { Authorization: `Bearer ${token}` } : {}),
          },
          body: JSON.stringify({ base64, mimeType }),
        });

        const data = await res.json().catch(() => ({}));
        if (res.ok) {
          serverChecked = true;
          if (!data.allowed) {
            setStatusMsg('');
            setError(data.reason || 'Human detected! Only upload photos without people.');
            return;
          }
        } else if (res.status !== 503 && res.status !== 401 && !localCheck.checked) {
          throw new Error(data.error || 'Could not verify image. Please try again.');
        }
      } catch (serverErr) {
        if (!localCheck.checked) {
          throw serverErr;
        }
      }

      // Fail-closed: require at least one real detector to have completed
      if (!localCheck.checked && !serverChecked) {
        throw new Error('Could not verify image for humans. Please check your connection and try again.');
      }

      const next = [
        ...images,
        {
          id: `vibe-${Date.now()}`,
          dataUrl,
        },
      ];
      onChange(next);
      setStatusMsg('Image verified (no humans detected) and added to your profile.');
    } catch (err) {
      setStatusMsg('');
      setError(err?.message || 'Upload failed. Please try again.');
    } finally {
      setChecking(false);
    }
  };

  const handleRemove = (idx) => {
    onChange(images.filter((_, i) => i !== idx));
  };

  return (
    <div className="rounded-xl border border-[#E2E8F0] bg-white p-5 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 className="font-display text-lg font-semibold text-[#0F172A]">
            Import Vibe &amp; Lifestyle Images ({images.length} / {MAX_VIBE_IMAGES})
          </h3>
          <p className="text-xs text-[#64748B]">
            Share your world (places, hobbies, pets, books, food) so people get your vibe easily.
          </p>
        </div>
        <span className="inline-flex items-center gap-1 text-[11px] font-medium text-[#166534] bg-[#DCFCE7] px-2.5 py-1 rounded-full">
          <ShieldCheck className="w-3.5 h-3.5" aria-hidden="true" />
          Safety Checked
        </span>
      </div>

      <div className="rounded-lg bg-amber-50 border border-amber-200 px-3.5 py-2.5 flex items-start gap-2.5 text-xs text-amber-900">
        <AlertTriangle className="w-4 h-4 text-amber-600 flex-shrink-0 mt-0.5" aria-hidden="true" />
        <span>
          <strong>Warning: No humans allowed.</strong> Images are compressed and automatically checked before upload. If any person or face is detected, the image will be rejected.
        </span>
      </div>

      {error && (
        <p role="alert" className="text-xs text-red-700 bg-red-50 border border-red-200 rounded-lg px-3 py-2">
          {error}
        </p>
      )}

      {statusMsg && !error && (
        <p className="text-xs text-[#166534] bg-[#DCFCE7]/60 border border-emerald-200 rounded-lg px-3 py-2">
          {statusMsg}
        </p>
      )}

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {images.map((img, idx) => (
          <div key={img.id || idx} className="relative aspect-square rounded-xl overflow-hidden border border-[#E2E8F0] bg-[#F8FAFC] group">
            <img src={img.dataUrl} alt={`Vibe item ${idx + 1}`} className="w-full h-full object-cover" />
            <button
              type="button"
              onClick={() => handleRemove(idx)}
              aria-label="Remove vibe image"
              className="absolute top-2 right-2 w-7 h-7 rounded-full bg-white/95 text-red-600 flex items-center justify-center shadow-sm hover:bg-red-50"
            >
              <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
          </div>
        ))}

        {images.length < MAX_VIBE_IMAGES && (
          <label className="aspect-square rounded-xl border-2 border-dashed border-[#CBD5E1] hover:border-[#0F172A] bg-[#F8FAFC] flex flex-col items-center justify-center gap-1.5 cursor-pointer text-[#475569] hover:text-[#0F172A] transition-colors p-3 text-center">
            {checking ? (
              <>
                <Loader2 className="w-5 h-5 animate-spin" aria-hidden="true" />
                <span className="text-[11px] font-medium">Checking...</span>
              </>
            ) : (
              <>
                <ImagePlus className="w-5 h-5" aria-hidden="true" />
                <span className="text-[11px] font-medium">Import Image</span>
              </>
            )}
            <input type="file" accept="image/*" className="sr-only" onChange={handleUpload} disabled={checking} />
          </label>
        )}
      </div>
    </div>
  );
}
