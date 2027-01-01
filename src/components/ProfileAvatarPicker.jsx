import { useState } from 'react';
import { Camera, Eye, EyeOff, Trash2, User } from 'lucide-react';
import { resizeAndCompressImage } from '../utils/imageCompress';

export default function ProfileAvatarPicker({
  avatar = '',
  isPublic = false,
  onChangeAvatar,
  onChangePublic,
  compact = false,
}) {
  const [loading, setLoading] = useState(false);
  const [err, setErr] = useState('');

  const handleFile = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setErr('');
    setLoading(true);
    try {
      const { base64, mimeType } = await resizeAndCompressImage(file, 360, 0.78);
      onChangeAvatar(`data:${mimeType};base64,${base64}`);
    } catch (error) {
      setErr(error?.message || 'Could not load image.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className={`rounded-2xl border border-slate-200 bg-white/85 ${compact ? 'p-3' : 'p-4'} space-y-3`}>
      <div className="flex items-center gap-3.5">
        <div className="w-14 h-14 rounded-full overflow-hidden border border-slate-200 bg-slate-100 flex items-center justify-center flex-shrink-0">
          {avatar ? (
            <img src={avatar} alt="Profile picture" className="w-full h-full object-cover" />
          ) : (
            <User className="w-6 h-6 text-slate-400" aria-hidden="true" />
          )}
        </div>

        <div className="flex-1 min-w-0 space-y-1">
          <p className="text-xs font-semibold text-slate-900">
            Profile Picture <span className="font-normal text-slate-500">(Optional)</span>
          </p>
          <div className="flex flex-wrap items-center gap-2">
            <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#0F172A] hover:bg-[#1E293B] text-white text-xs font-medium cursor-pointer">
              <Camera className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{loading ? 'Loading...' : avatar ? 'Change' : 'Choose Image'}</span>
              <input type="file" accept="image/*" className="sr-only" onChange={handleFile} disabled={loading} />
            </label>
            {avatar && (
              <button
                type="button"
                onClick={() => onChangeAvatar('')}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-full border border-slate-200 bg-white hover:bg-red-50 hover:text-red-700 text-xs font-medium text-slate-600"
              >
                <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Remove</span>
              </button>
            )}
          </div>
        </div>
      </div>

      {err && <p className="text-xs text-red-600">{err}</p>}

      {avatar && (
        <label className="flex items-center justify-between gap-3 pt-2 border-t border-slate-100 cursor-pointer">
          <div className="flex items-center gap-2 text-xs text-slate-700">
            {isPublic ? (
              <Eye className="w-3.5 h-3.5 text-emerald-600" aria-hidden="true" />
            ) : (
              <EyeOff className="w-3.5 h-3.5 text-slate-400" aria-hidden="true" />
            )}
            <span>
              {isPublic ? 'Public: visible to other members' : 'Private: only visible to you'}
            </span>
          </div>
          <input
            type="checkbox"
            checked={Boolean(isPublic)}
            onChange={(e) => onChangePublic(e.target.checked)}
            className="w-4 h-4 accent-[#0F172A]"
          />
        </label>
      )}
    </div>
  );
}
