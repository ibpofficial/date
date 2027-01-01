import { useState } from 'react';
import { ShieldCheck, PhoneCall, ExternalLink } from 'lucide-react';
import AppShell from '../components/AppShell';
import { useApp } from '../context/AppContext';
import { SAFETY_GUIDELINES } from '../data/demoData';

const HELPLINES = [
  {
    number: '112',
    label: 'Emergency',
    description: 'National emergency police, ambulance & immediate danger response.',
    href: 'tel:112',
  },
  {
    number: '181',
    label: "Women's Helpline",
    description: '24/7 confidential support for women facing harassment, abuse, or distress.',
    href: 'tel:181',
  },
  {
    number: '1930',
    label: 'Cyber Crime Helpline',
    description: 'Report online blackmail, financial fraud, or non-consensual photo sharing.',
    href: 'tel:1930',
    portal: 'https://cybercrime.gov.in',
  },
];

export default function SafetyCentrePage() {
  const { chats, blockUser, submitReport } = useApp();
  const [selectedChat, setSelectedChat] = useState(chats[0]?.id || '');
  const [reason, setReason] = useState('Pressuring for early reveal');
  const [details, setDetails] = useState('');
  const [includeEvidence, setIncludeEvidence] = useState(true);
  const [alsoBlock, setAlsoBlock] = useState(true);
  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    const chat = chats.find((c) => c.id === selectedChat);
    if (!chat) return;
    try {
      await submitReport({
        pairKey: chat.pairKey,
        reportedUid: chat.otherUid,
        reason,
        details,
        includeEvidence,
      });
      if (alsoBlock) {
        await blockUser(chat.otherUid);
      }
      setDetails('');
      setSubmitted(true);
      setTimeout(() => setSubmitted(false), 3000);
    } catch (err) {
      setError(err?.message || 'Could not submit report.');
    }
  };

  return (
    <AppShell>
      <div className="max-w-3xl mx-auto space-y-8">
        <div className="border-b border-[#E2E8F0] pb-5 space-y-1">
          <div className="flex items-center gap-2 text-[#166534] text-xs font-semibold uppercase tracking-wider">
            <ShieldCheck className="w-4 h-4" aria-hidden="true" />
            <span>Safety Centre</span>
          </div>
          <h1 className="font-display text-3xl sm:text-4xl font-semibold text-[#0F172A]">
            Your boundaries come first.
          </h1>
        </div>

        {/* 24/7 Emergency & Women's Helplines */}
        <section className="space-y-3">
          <h2 className="font-display text-2xl font-semibold text-[#0F172A]">
            24/7 Helplines &amp; Cyber Crime Support
          </h2>
          <div className="grid sm:grid-cols-3 gap-4">
            {HELPLINES.map((h) => (
              <div key={h.number} className="card-elevated rounded-xl p-5 space-y-2.5 border border-rose-200 bg-rose-50/30">
                <div className="flex items-center justify-between">
                  <span className="font-display text-2xl font-bold text-[#0F172A]">{h.number}</span>
                  <a
                    href={h.href}
                    className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-[#0F172A] text-white text-xs font-semibold"
                  >
                    <PhoneCall className="w-3 h-3" aria-hidden="true" />
                    <span>Call {h.number}</span>
                  </a>
                </div>
                <p className="text-sm font-semibold text-[#0F172A]">{h.label}</p>
                <p className="text-xs text-[#475569] leading-relaxed">{h.description}</p>
                {h.portal && (
                  <a
                    href={h.portal}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 text-xs font-semibold text-[#1D4ED8] hover:underline"
                  >
                    <span>cybercrime.gov.in</span>
                    <ExternalLink className="w-3 h-3" aria-hidden="true" />
                  </a>
                )}
              </div>
            ))}
          </div>
        </section>

        <div className="grid sm:grid-cols-3 gap-4">
          {SAFETY_GUIDELINES.map((item) => (
            <div key={item.id} className="card-elevated rounded-xl p-5 space-y-2">
              <h2 className="font-display text-lg font-semibold text-[#0F172A]">{item.title}</h2>
              <p className="text-xs text-[#475569] leading-relaxed">{item.description}</p>
            </div>
          ))}
        </div>

        <form onSubmit={handleSubmit} className="card-elevated rounded-xl p-6 space-y-4">
          <h2 className="font-display text-2xl font-semibold text-[#0F172A]">Report or block a match</h2>

          {error && (
            <p role="alert" className="text-xs text-red-700 bg-red-50 border border-red-200 rounded-lg px-3 py-2">
              {error}
            </p>
          )}

          {chats.length === 0 ? (
            <p className="text-sm text-[#475569]">No active conversations available to report.</p>
          ) : (
            <>
              <div className="grid sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label htmlFor="rep-chat" className="block text-sm font-medium">Conversation</label>
                  <select
                    id="rep-chat"
                    value={selectedChat}
                    onChange={(e) => setSelectedChat(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-lg bg-[#F8FAFC] border border-[#E2E8F0] min-h-[44px]"
                  >
                    {chats.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.codename}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="space-y-1.5">
                  <label htmlFor="rep-reason" className="block text-sm font-medium">Reason</label>
                  <select
                    id="rep-reason"
                    value={reason}
                    onChange={(e) => setReason(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-lg bg-[#F8FAFC] border border-[#E2E8F0] min-h-[44px]"
                  >
                    <option>Pressuring for early reveal</option>
                    <option>Harassment or disrespectful language</option>
                    <option>Spam or commercial solicitation</option>
                    <option>Suspected fake profile</option>
                  </select>
                </div>
              </div>

              <div className="space-y-1.5">
                <label htmlFor="rep-details" className="block text-sm font-medium">Details (optional)</label>
                <textarea
                  id="rep-details"
                  rows={3}
                  value={details}
                  onChange={(e) => setDetails(e.target.value)}
                  placeholder="Share any context that helps our safety team..."
                  className="w-full px-3.5 py-2.5 rounded-lg bg-[#F8FAFC] border border-[#E2E8F0] text-sm"
                />
              </div>

              <label className="flex items-center gap-3 min-h-[40px]">
                <input
                  type="checkbox"
                  checked={includeEvidence}
                  onChange={(e) => setIncludeEvidence(e.target.checked)}
                  className="w-4 h-4 accent-[#0F172A]"
                />
                <span className="text-sm text-[#475569]">
                  Save the last 20 messages as evidence (kept even if the other person deletes their account)
                </span>
              </label>

              <label className="flex items-center gap-3 min-h-[40px]">
                <input
                  type="checkbox"
                  checked={alsoBlock}
                  onChange={(e) => setAlsoBlock(e.target.checked)}
                  className="w-4 h-4 accent-[#0F172A]"
                />
                <span className="text-sm text-[#475569]">Immediately block this person and hide the conversation</span>
              </label>

              <div className="flex items-center justify-between pt-2">
                {submitted ? (
                  <span role="status" className="text-sm font-medium text-[#166534]">Report submitted.</span>
                ) : (
                  <span />
                )}
                <button
                  type="submit"
                  className="px-6 py-2.5 rounded-lg bg-[#0F172A] hover:bg-[#1E293B] text-white font-medium text-sm min-h-[44px]"
                >
                  Submit Report
                </button>
              </div>
            </>
          )}
        </form>
      </div>
    </AppShell>
  );
}
