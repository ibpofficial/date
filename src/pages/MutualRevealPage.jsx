import { useEffect, useRef, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { Lock, Unlock, ArrowLeft, ShieldAlert, Clock } from 'lucide-react';
import AppShell from '../components/AppShell';
import { useApp } from '../context/AppContext';
import { get, ref } from 'firebase/database';
import { auth, db } from '../firebase';

const GRANT_DURATIONS = [
  { label: '5 min', mins: 5 },
  { label: '15 min', mins: 15 },
  { label: '1 hour', mins: 60 },
  { label: '24 hours', mins: 1440 },
];

export default function MutualRevealPage() {
  const { id } = useParams();
  const { chats, requestImageAccess, grantImageAccess, revokeImageAccess, blockUser, reportScreenshotAttempt } = useApp();
  const chat = chats.find((c) => c.id === id);
  const [originalUrls, setOriginalUrls] = useState([]);
  const [nowMs, setNowMs] = useState(() => Date.now());
  const screenshotAlertSentRef = useRef(false);

  useEffect(() => {
    const t = setInterval(() => setNowMs(Date.now()), 1000);
    return () => clearInterval(t);
  }, []);

  const otherGrant = chat?.imageAccess?.otherGrantToMe;
  const otherGrantActive = Boolean(otherGrant && Number(otherGrant.expiresAt) > nowMs);
  const myGrant = chat?.imageAccess?.myGrantToOther;
  const myGrantActive = Boolean(myGrant && Number(myGrant.expiresAt) > nowMs);

  useEffect(() => {
    let active = true;
    async function loadOriginals() {
      if (!otherGrantActive || !auth?.currentUser || !chat?.otherUid) {
        if (active) setOriginalUrls([]);
        return;
      }
      let photoIds = Array.isArray(chat.photoIds) ? chat.photoIds.filter(Boolean) : [];
      if (photoIds.length === 0 && db) {
        const snap = await get(ref(db, `blurredPhotos/${chat.otherUid}`)).catch(() => null);
        if (snap?.exists()) {
          photoIds = Object.keys(snap.val() || {});
        }
      }
      if (photoIds.length === 0) {
        if (active) setOriginalUrls([]);
        return;
      }
      try {
        const token = await auth.currentUser.getIdToken();
        const res = await fetch('/api/photos/reveal', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({ targetUid: chat.otherUid, photoIds }),
        });
        if (!res.ok) return;
        const data = await res.json();
        if (active && Array.isArray(data.signedUrls)) {
          setOriginalUrls(data.signedUrls);
        }
      } catch {
        // Ignore
      }
    }
    loadOriginals();
    return () => { active = false; };
  }, [otherGrantActive, chat?.otherUid, chat?.photoIds]);

  useEffect(() => {
    if (!otherGrantActive || !chat?.pairKey) return undefined;
    const notifyOnce = () => {
      if (screenshotAlertSentRef.current) return;
      screenshotAlertSentRef.current = true;
      reportScreenshotAttempt(chat.pairKey, 'image');
    };
    const isShortcut = (e) => {
      const k = String(e.key || '').toLowerCase();
      return (
        e.key === 'PrintScreen' ||
        ((e.ctrlKey || e.metaKey) && (k === 's' || k === 'p')) ||
        (e.metaKey && e.shiftKey && ['3', '4', '5', 's'].includes(k))
      );
    };
    const onKeyDown = (e) => {
      if (isShortcut(e)) {
        e.preventDefault();
        notifyOnce();
      }
    };
    const onKeyUp = (e) => {
      if (e.key === 'PrintScreen') notifyOnce();
    };
    const onBlur = () => notifyOnce();
    const onVis = () => {
      if (document.hidden) notifyOnce();
    };
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', onBlur);
    document.addEventListener('visibilitychange', onVis);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', onBlur);
      document.removeEventListener('visibilitychange', onVis);
    };
  }, [otherGrantActive, chat?.pairKey, reportScreenshotAttempt]);

  if (!chat) {
    return (
      <AppShell>
        <div className="text-center py-16 space-y-4">
          <h1 className="font-display text-3xl font-semibold text-[#0F172A]">Match not found</h1>
          <Link to="/dms" className="text-sm text-[#1D4ED8] underline">
            Return to DMs
          </Link>
        </div>
      </AppShell>
    );
  }

  return (
    <AppShell>
      <div className="max-w-xl mx-auto space-y-6">
        <Link
          to={`/chat/${chat.id}`}
          className="inline-flex items-center gap-2 text-sm text-[#475569] hover:text-[#0F172A] min-h-[44px]"
        >
          <ArrowLeft className="w-4 h-4" aria-hidden="true" />
          <span>Back to {chat.codename}</span>
        </Link>

        <div className="card-elevated rounded-xl p-8 space-y-6 text-center">
          <div className="w-16 h-16 rounded-full bg-[#F1F5F9] border border-[#E2E8F0] flex items-center justify-center mx-auto">
            {otherGrantActive ? (
              <Unlock className="w-6 h-6 text-[#166534]" aria-hidden="true" />
            ) : (
              <Lock className="w-6 h-6 text-[#0F172A]" aria-hidden="true" />
            )}
          </div>

          <div className="space-y-2">
            <h1 className="font-display text-3xl font-semibold text-[#0F172A]">
              {otherGrantActive ? `Timed Photo Access from ${chat.codename}` : `Photo Access with ${chat.codename}`}
            </h1>
            <p className="text-sm text-[#475569] leading-relaxed">
              {otherGrantActive
                ? `${chat.codename} granted you temporary access to view their photos. Access expires automatically.`
                : 'Photos stay blurred until the owner grants you timed access. You can also share timed access to your photos.'}
            </p>
          </div>

          {otherGrantActive && originalUrls.length > 0 && (
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
              {originalUrls.map((url, idx) => (
                <img
                  key={idx}
                  src={url}
                  alt={`Revealed photo ${idx + 1}`}
                  className="aspect-square w-full object-cover rounded-xl border border-[#E2E8F0]"
                />
              ))}
            </div>
          )}

          {!otherGrantActive && (
            <div className="p-4 rounded-xl bg-[#F8FAFC] border border-[#E2E8F0] flex items-center justify-between gap-3 text-left">
              <div>
                <span className="block text-sm font-semibold text-[#0F172A]">View {chat.codename}&apos;s photos</span>
                <span className="block text-xs text-[#64748B]">
                  {chat.imageAccess?.iRequested ? 'Request sent — waiting for their timed grant' : 'Ask them for temporary photo access'}
                </span>
              </div>
              {chat.imageAccess?.iRequested ? (
                <span className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-white border border-[#E2E8F0] text-xs font-medium text-[#475569]">
                  <Clock className="w-3.5 h-3.5" aria-hidden="true" />
                  Requested
                </span>
              ) : (
                <button
                  type="button"
                  onClick={() => requestImageAccess(chat.pairKey)}
                  className="px-4 py-2 rounded-full bg-[#0F172A] hover:bg-[#1E293B] text-white text-xs font-semibold"
                >
                  Request Access
                </button>
              )}
            </div>
          )}

          <div className="p-4 rounded-xl bg-[#F8FAFC] border border-[#E2E8F0] space-y-3 text-left">
            <div className="flex items-center justify-between gap-2">
              <div>
                <span className="block text-sm font-semibold text-[#0F172A]">Share your photos with {chat.codename}</span>
                <span className="block text-xs text-[#64748B]">
                  {myGrantActive
                    ? `Active (${Math.max(1, Math.ceil((myGrant.expiresAt - nowMs) / 60000))}m remaining)`
                    : 'Choose how long they can view your original photos'}
                </span>
              </div>
              {myGrantActive && (
                <button
                  type="button"
                  onClick={() => revokeImageAccess(chat.pairKey)}
                  className="px-3 py-1.5 rounded-full bg-red-50 border border-red-200 text-red-700 text-xs font-semibold hover:bg-red-100"
                >
                  Revoke Now
                </button>
              )}
            </div>
            <div className="flex flex-wrap gap-2">
              {GRANT_DURATIONS.map((opt) => (
                <button
                  key={opt.mins}
                  type="button"
                  onClick={() => grantImageAccess(chat.pairKey, chat.otherUid, opt.mins)}
                  className="px-3.5 py-1.5 rounded-full border border-[#E2E8F0] bg-white hover:bg-[#0F172A] hover:text-white text-xs font-medium text-[#0F172A] transition-colors"
                >
                  Grant {opt.label}
                </button>
              ))}
            </div>
          </div>

          <div className="flex items-start gap-2 text-left text-xs text-[#475569] bg-[#F8FAFC] border border-[#E2E8F0] rounded-lg p-3.5">
            <ShieldAlert className="w-4 h-4 text-[#0F172A] flex-shrink-0 mt-0.5" aria-hidden="true" />
            <span>
              Once someone sees your photo, no platform can guarantee they have not saved or photographed it.
            </span>
          </div>

          {(otherGrantActive || myGrantActive) && (
            <button
              type="button"
              onClick={() => blockUser(chat.otherUid)}
              className="w-full py-2.5 rounded-full border border-[#E2E8F0] hover:bg-red-50 hover:text-red-700 text-xs font-medium text-[#475569]"
            >
              Revoke Access &amp; Block
            </button>
          )}
        </div>
      </div>
    </AppShell>
  );
}
