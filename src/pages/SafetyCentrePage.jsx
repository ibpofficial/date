import { useState } from 'react';
import { ShieldCheck } from 'lucide-react';
import AppShell from '../components/AppShell';
import { useApp } from '../context/AppContext';
import { SAFETY_GUIDELINES } from '../data/demoData';

export default function SafetyCentrePage() {
  const { chats, blockChat, submitReport } = useApp();
  const [selectedChat, setSelectedChat] = useState(chats[0]?.id || '');
  const [reason, setReason] = useState('Pressuring for early reveal');
  const [details, setDetails] = useState('');
  const [alsoBlock, setAlsoBlock] = useState(true);
  const [submitted, setSubmitted] = useState(false);

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!selectedChat) return;
    submitReport({ chatId: selectedChat, reason, details });
    if (alsoBlock) {
      blockChat(selectedChat);
    }
    setDetails('');
    setSubmitted(true);
    setTimeout(() => setSubmitted(false), 3000);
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
                        {c.isRevealed ? c.realName : c.codename}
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

              <label className="flex items-center gap-3 min-h-[44px]">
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
