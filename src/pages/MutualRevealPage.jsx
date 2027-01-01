import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { Lock, Unlock, ArrowLeft, ShieldAlert } from 'lucide-react';
import AppShell from '../components/AppShell';
import { useApp } from '../context/AppContext';
import { auth } from '../firebase';

export default function MutualRevealPage() {
  const { id } = useParams();
  const { chats, setRevealConsent, blockUser } = useApp();
  const chat = chats.find((c) => c.id === id);
  const [originalUrls, setOriginalUrls] = useState([]);

  useEffect(() => {
    let active = true;
    async function loadOriginals() {
      if (!chat?.isRevealed || !chat.photoIds?.length || !auth?.currentUser) return;
      try {
        const token = await auth.currentUser.getIdToken();
        const res = await fetch('/api/photos/reveal', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({ targetUid: chat.otherUid, photoIds: chat.photoIds }),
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
  }, [chat?.isRevealed, chat?.otherUid, chat?.photoIds]);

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
            {chat.isRevealed ? (
              <Unlock className="w-6 h-6 text-[#166534]" aria-hidden="true" />
            ) : (
              <Lock className="w-6 h-6 text-[#0F172A]" aria-hidden="true" />
            )}
          </div>

          <div className="space-y-2">
            <h1 className="font-display text-3xl font-semibold text-[#0F172A]">
              {chat.isRevealed ? `Photos Unlocked with ${chat.codename}` : `Mutual Reveal with ${chat.codename}`}
            </h1>
            <p className="text-sm text-[#475569] leading-relaxed">
              {chat.isRevealed
                ? 'Both of you opted in to reveal. You can revoke future access anytime.'
                : 'Nothing is shown until both people privately switch on "I\'m open to reveal".'}
            </p>
          </div>

          {chat.isRevealed && originalUrls.length > 0 && (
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

          <label className="flex items-center justify-between gap-4 p-4 rounded-xl bg-[#F8FAFC] border border-[#E2E8F0] cursor-pointer text-left">
            <div>
              <span className="block text-sm font-semibold text-[#0F172A]">I&apos;m open to reveal</span>
              <span className="block text-xs text-[#64748B]">Private until {chat.codename} also opts in</span>
            </div>
            <input
              type="checkbox"
              checked={Boolean(chat.userConsentedReveal)}
              onChange={(e) => setRevealConsent(chat.pairKey, e.target.checked)}
              className="w-5 h-5 accent-[#0F172A]"
            />
          </label>

          <div className="flex items-start gap-2 text-left text-xs text-[#475569] bg-[#F8FAFC] border border-[#E2E8F0] rounded-lg p-3.5">
            <ShieldAlert className="w-4 h-4 text-[#0F172A] flex-shrink-0 mt-0.5" aria-hidden="true" />
            <span>
              Once someone sees your photo, no platform can guarantee they have not saved or photographed it.
            </span>
          </div>

          {chat.isRevealed && (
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
