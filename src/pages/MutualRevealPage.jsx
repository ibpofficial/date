import { Link, useParams } from 'react-router-dom';
import { Lock, Unlock, ArrowLeft, CheckCircle2, ShieldAlert } from 'lucide-react';
import AppShell from '../components/AppShell';
import { useApp } from '../context/AppContext';

export default function MutualRevealPage() {
  const { id } = useParams();
  const { chats, consentToReveal, blockChat } = useApp();
  const chat = chats.find((c) => c.id === id) || chats[0];

  if (!chat) {
    return (
      <AppShell>
        <div className="text-center py-16 space-y-4">
          <h1 className="font-display text-3xl font-semibold text-[#0F172A]">Match not found</h1>
          <Link to="/dashboard" className="text-sm text-[#1D4ED8] underline">
            Return to Home
          </Link>
        </div>
      </AppShell>
    );
  }

  const canReveal = chat.revealProgress >= 80 || chat.isRevealed;

  return (
    <AppShell>
      <div className="max-w-xl mx-auto space-y-6">
        <Link
          to={`/chat/${chat.id}`}
          className="inline-flex items-center gap-2 text-sm text-[#475569] hover:text-[#0F172A] min-h-[44px]"
        >
          <ArrowLeft className="w-4 h-4" aria-hidden="true" />
          <span>Back to {chat.isRevealed ? chat.realName : chat.codename}</span>
        </Link>

        <div className="card-elevated rounded-xl p-8 space-y-6 text-center">
          {chat.isRevealed ? (
            <>
              <div className="w-24 h-24 rounded-full mx-auto flex items-center justify-center text-2xl font-display font-semibold text-white bg-[#0F172A]">
                {chat.avatarInitials}
              </div>

              <div className="space-y-1">
                <div className="inline-flex items-center gap-1.5 text-xs font-medium text-[#166534] bg-[#DCFCE7] px-2.5 py-0.5 rounded-full">
                  <Unlock className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Mutual Reveal Complete</span>
                </div>
                <h1 className="font-display text-3xl sm:text-4xl font-semibold text-[#0F172A]">
                  {chat.realName}, {chat.age}
                </h1>
                <p className="text-sm text-[#475569]">
                  {chat.occupation} · {chat.city}
                </p>
              </div>

              <div className="bg-[#F8FAFC] border border-[#E2E8F0] rounded-lg p-5 text-left space-y-2">
                <p className="text-xs uppercase tracking-wider text-[#64748B]">Prompt highlight</p>
                <p className="text-sm text-[#0F172A] leading-relaxed">{chat.promptAnswer}</p>
              </div>

              <div className="flex flex-col sm:flex-row gap-3">
                <Link
                  to={`/chat/${chat.id}`}
                  className="flex-1 inline-flex items-center justify-center py-3 rounded-lg bg-[#0F172A] hover:bg-[#1E293B] text-white font-medium text-sm min-h-[44px]"
                >
                  Continue Conversation
                </Link>
                <button
                  type="button"
                  onClick={() => blockChat(chat.id)}
                  className="px-4 py-3 rounded-lg border border-[#E2E8F0] hover:bg-[#F1F5F9] text-xs font-medium text-[#475569] min-h-[44px]"
                >
                  Revoke Access
                </button>
              </div>
            </>
          ) : (
            <>
              <div className="w-16 h-16 rounded-full bg-[#F1F5F9] border border-[#E2E8F0] flex items-center justify-center mx-auto">
                <Lock className="w-6 h-6 text-[#0F172A]" aria-hidden="true" />
              </div>

              <div className="space-y-2">
                <h1 className="font-display text-3xl font-semibold text-[#0F172A]">
                  Mutual Reveal with {chat.codename}
                </h1>
                <p className="text-sm text-[#475569] leading-relaxed">
                  {canReveal
                    ? 'You have reached the conversation threshold. Photos remain locked until both people explicitly consent.'
                    : `Keep talking to unlock the reveal. You are at ${chat.messagesSent} of ${chat.messagesRequired} messages.`}
                </p>
              </div>

              <div className="grid grid-cols-2 gap-3 text-left">
                <div className="p-3.5 rounded-lg bg-[#F8FAFC] border border-[#E2E8F0]">
                  <p className="text-xs text-[#64748B]">You</p>
                  <p className="text-sm font-semibold text-[#0F172A] mt-0.5">
                    {chat.userConsentedReveal ? 'Consented' : 'Not yet'}
                  </p>
                </div>
                <div className="p-3.5 rounded-lg bg-[#F8FAFC] border border-[#E2E8F0]">
                  <p className="text-xs text-[#64748B]">{chat.codename}</p>
                  <p className="text-sm font-semibold text-[#0F172A] mt-0.5">
                    {chat.matchConsentedReveal ? 'Consented' : 'Not yet'}
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-2 text-left text-xs text-[#475569] bg-[#F8FAFC] border border-[#E2E8F0] rounded-lg p-3.5">
                <ShieldAlert className="w-4 h-4 text-[#0F172A] flex-shrink-0 mt-0.5" aria-hidden="true" />
                <span>
                  Once someone sees your photo, no platform can guarantee they have not saved or photographed it. You can revoke future access at any time.
                </span>
              </div>

              {chat.userConsentedReveal ? (
                <div className="bg-[#DCFCE7] rounded-lg p-4 flex items-center justify-center gap-2 text-sm text-[#166534] font-medium">
                  <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
                  <span>You confirmed. Waiting for {chat.codename} to confirm.</span>
                </div>
              ) : (
                <button
                  type="button"
                  disabled={!canReveal}
                  onClick={() => consentToReveal(chat.id)}
                  className="w-full py-3 rounded-lg bg-[#0F172A] hover:bg-[#1E293B] disabled:opacity-40 text-white font-medium text-sm min-h-[44px] transition-colors"
                >
                  {canReveal ? 'Confirm Mutual Reveal' : `Locked (${chat.revealProgress}%)`}
                </button>
              )}
            </>
          )}
        </div>
      </div>
    </AppShell>
  );
}
