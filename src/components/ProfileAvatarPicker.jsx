import { useState } from 'react';
import { Camera, Eye, EyeOff, Trash2, User, Shuffle, Sparkles } from 'lucide-react';
import { resizeAndCompressImage } from '../utils/imageCompress';

const AVATAR_STYLES = ['adventurer', 'lorelei', 'notionists', 'avataaars', 'micah'];
const DEFAULT_SEEDS = ['Aarav', 'Maya', 'Kabir', 'Zoya', 'Rohan', 'Ananya', 'Vivaan', 'Tara'];

export function buildAvatarUrl(style = 'adventurer', seed = 'unblur') {
  return `https://api.dicebear.com/9.x/${style}/svg?seed=${encodeURIComponent(seed)}&backgroundColor=b6e3f4,c0aede,d1d4f9,ffd5dc,ffdfbf`;
}

export default function ProfileAvatarPicker({
  avatar = '',
  selectedAvatar = '',
  isPublic = false,
  onChangeAvatar,
  onChangeSelectedAvatar,
  onChangePublic,
  compact = false,
}) {
  const [loading, setLoading] = useState(false);
  const [err, setErr] = useState('');
  const [styleIdx, setStyleIdx] = useState(0);
  const [seedOffset, setSeedOffset] = useState(0);

  const activeStyle = AVATAR_STYLES[styleIdx % AVATAR_STYLES.length];
  const avatarChoices = DEFAULT_SEEDS.map((s, idx) =>
    buildAvatarUrl(activeStyle, `${s}-${seedOffset}-${idx}`)
  );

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

  const previewSrc = avatar || selectedAvatar;

  return (
    <div className={`rounded-2xl border border-slate-200 bg-white/90 ${compact ? 'p-3.5' : 'p-5'} space-y-4`}>
      {/* Custom Photo Upload + Public/Private Toggle */}
      <div className="flex items-center gap-3.5">
        <div className="w-14 h-14 rounded-full overflow-hidden border-2 border-slate-200 bg-slate-100 flex items-center justify-center flex-shrink-0 shadow-xs">
          {previewSrc ? (
            <img src={previewSrc} alt="Profile avatar" className="w-full h-full object-cover" />
          ) : (
            <User className="w-6 h-6 text-slate-400" aria-hidden="true" />
          )}
        </div>

        <div className="flex-1 min-w-0 space-y-1">
          <p className="text-xs font-semibold text-slate-900">
            Profile Picture &amp; Avatar <span className="font-normal text-slate-500">(Pick an avatar below or upload a pic)</span>
          </p>
          <div className="flex flex-wrap items-center gap-2">
            <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#0F172A] hover:bg-[#1E293B] text-white text-xs font-medium cursor-pointer">
              <Camera className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{loading ? 'Loading...' : avatar ? 'Change Pic' : 'Upload Pic'}</span>
              <input type="file" accept="image/*" className="sr-only" onChange={handleFile} disabled={loading} />
            </label>
            {avatar && (
              <button
                type="button"
                onClick={() => onChangeAvatar('')}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-full border border-slate-200 bg-white hover:bg-red-50 hover:text-red-700 text-xs font-medium text-slate-600"
              >
                <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Remove Pic</span>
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
              {isPublic
                ? 'Public: your photo is shown on cards'
                : 'Private: others see your chosen avatar instead'}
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

      {/* Avatar API Selector */}
      <div className="pt-2 border-t border-slate-100 space-y-2.5">
        <div className="flex items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-800">
            <Sparkles className="w-3.5 h-3.5 text-rose-500" aria-hidden="true" />
            Choose Character Image (shown on your card)
          </span>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setStyleIdx((i) => i + 1)}
              className="px-2.5 py-1 rounded-full border border-slate-200 bg-slate-50 hover:bg-slate-100 text-[11px] font-medium text-slate-700 capitalize"
            >
              {activeStyle}
            </button>
            <button
              type="button"
              onClick={() => setSeedOffset((s) => s + 1)}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full border border-slate-200 bg-slate-50 hover:bg-slate-100 text-[11px] font-medium text-slate-700"
            >
              <Shuffle className="w-3 h-3" aria-hidden="true" />
              <span>Shuffle</span>
            </button>
          </div>
        </div>

        <div className="grid grid-cols-4 sm:grid-cols-8 gap-2">
          {avatarChoices.map((url) => {
            const active = selectedAvatar === url;
            return (
              <button
                key={url}
                type="button"
                onClick={() => onChangeSelectedAvatar?.(url)}
                className={`aspect-square rounded-full overflow-hidden border-2 transition-transform hover:scale-105 bg-slate-50 ${
                  active ? 'border-[#0F172A] ring-2 ring-[#0F172A]/20 scale-105' : 'border-slate-200'
                }`}
              >
                <img src={url} alt="Avatar option" className="w-full h-full object-cover" />
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
