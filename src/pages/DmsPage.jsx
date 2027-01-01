import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Lock, Unlock, MessageSquare, Check, X, Search, Sparkles } from 'lucide-react';
import AppShell from '../components/AppShell';
import { useApp } from '../context/AppContext';
import { loadLastReadMap } from '../data/chatEmojis';

function formatRelativeTime(createdAt, fallback = '') {
  if (!createdAt) return fallback;
  const diffSec = Math.max(0, Math.floor((Date.now() - createdAt) / 1000));
  if (diffSec < 60) return 'Just now';
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `${diffMin}m`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `${diffHr}h`;
  const diffDays = Math.floor(diffHr / 24);
  if (diffDays === 1) return 'Yesterday';
  if (diffDays < 7) return `${diffDays}d`;
  return new Date(createdAt).toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
}

export default function DmsPage() {
  const { chats, pendingIncoming, acceptConnection, unmatchConnection } = useApp();
  const [query, setQuery] = useState('');
  const lastReadMap = loadLastReadMap();

  const enrichedChats = useMemo(() => {
    const q = query.trim().toLowerCase();
    return chats
      .map((chat) => {
        const lastMsg = chat.messages[chat.messages.length - 1] || null;
        const lastReadAt = lastReadMap[chat.pairKey] || 0;
        const unreadCount = chat.messages.filter(
          (m) => m.sender === 'match' && Number(m.createdAt || 0) > lastReadAt
        ).length;
        const sortTs = Number(lastMsg?.createdAt || 0);
        return { chat, lastMsg, unreadCount, sortTs };
      })
      .filter(({ chat, lastMsg }) => {
        if (!q) return true;
        return (
          (chat.codename || '').toLowerCase().includes(q) ||
          (chat.city || '').toLowerCase().includes(q) ||
          (lastMsg?.text || '').toLowerCase().includes(q)
        );
      })
      .sort((a, b) => b.sortTs - a.sortTs);
  }, [chats, lastReadMap, query]);

  return (
    <AppShell>
      <div className="space-y-8">
        <div className="border-b border-[#E2E8F0] pb-4 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="font-display text-3xl font-semibold text-[#0F172A]">Direct Messages</h1>
            <p className="text-sm text-[#475569]">
              {chats.length > 0
                ? `${chats.length} active ${chats.length === 1 ? 'conversation' : 'conversations'}`
                : 'Connection requests and live conversations'}
            </p>
          </div>
          <Link
            to="/explore"
            className="px-4 py-2.5 rounded-full bg-[#0F172A] hover:bg-[#1E293B] text-white text-sm font-medium min-h-[44px] flex items-center"
          >
            Discover
          </Link>
        </div>

        {/* Incoming Connection Requests */}
        {pendingIncoming.length > 0 && (
          <section className="space-y-3">
            <h2 className="text-xs font-semibold uppercase tracking-wider text-[#1D4ED8]">
              Connection Requests ({pendingIncoming.length})
            </h2>
            <div className="space-y-2.5">
              {pendingIncoming.map((req) => (
                <div
                  key={req.pairKey}
                  className="card-elevated rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                >
                  <div>
                    <Link to={`/profile/${req.fromUid}`} className="font-display text-lg font-semibold text-[#0F172A] hover:underline">
                      {req.codename}{req.age ? `, ${req.age}` : ''}
                    </Link>
                    <p className="text-xs text-[#64748B]">{req.city || 'Nearby'}</p>
                    {req.note && (
                      <p className="text-xs text-[#0F172A] mt-1">&ldquo;{req.note}&rdquo;</p>
                    )}
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => acceptConnection(req.pairKey)}
                      className="px-4 py-2 rounded-full bg-[#0F172A] hover:bg-[#1E293B] text-white text-xs font-medium inline-flex items-center gap-1.5 min-h-[40px]"
                    >
                      <Check className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Accept</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => unmatchConnection(req.pairKey)}
                      className="px-4 py-2 rounded-full border border-[#E2E8F0] bg-white hover:bg-[#F1F5F9] text-xs font-medium text-[#475569] inline-flex items-center gap-1.5 min-h-[40px]"
                    >
                      <X className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Decline</span>
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </section>
        )}

        {/* Active Accepted Chats */}
        {chats.length === 0 ? (
          <div className="card-elevated rounded-xl p-10 text-center space-y-3">
            <MessageSquare className="w-8 h-8 text-[#64748B] mx-auto" aria-hidden="true" />
            <h2 className="font-display text-2xl font-semibold text-[#0F172A]">No active DMs yet</h2>
            <p className="text-sm text-[#475569] max-w-md mx-auto">
              Send a connection request from Discover or Explore. Once accepted, your live private chat opens here.
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            {chats.length > 2 && (
              <div className="relative">
                <Search className="w-4 h-4 text-[#64748B] absolute left-3.5 top-1/2 -translate-y-1/2" aria-hidden="true" />
                <input
                  type="text"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Search DMs by name, city, or message..."
                  className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-white border border-[#E2E8F0] text-sm text-[#0F172A] placeholder:text-[#94A3B8]"
                />
              </div>
            )}

            <div className="bg-white border border-[#E2E8F0] rounded-xl divide-y divide-[#E2E8F0] overflow-hidden shadow-[0_4px_12px_rgba(0,0,0,0.05)]">
              {enrichedChats.length === 0 ? (
                <p className="p-6 text-center text-sm text-[#64748B]">No conversations match &ldquo;{query}&rdquo;.</p>
              ) : (
                enrichedChats.map(({ chat, lastMsg, unreadCount }) => {
                  const initial = (chat.codename || 'M').charAt(0).toUpperCase();
                  const isYourTurn = lastMsg && lastMsg.sender === 'match';
                  const previewText = lastMsg
                    ? `${lastMsg.sender === 'self' ? 'You: ' : ''}${lastMsg.text.replace(/^↩ "[^"\n]+"\n/, '')}`
                    : 'Say hello to start your conversation';

                  return (
                    <Link
                      key={chat.id}
                      to={`/chat/${chat.id}`}
                      className="block p-4 sm:p-5 hover:bg-[#F8FAFC] transition-colors"
                    >
                      <div className="flex items-center justify-between gap-4">
                        <div className="flex items-center gap-3.5 min-w-0">
                          <div className="relative w-12 h-12 rounded-full flex-shrink-0 flex items-center justify-center text-base font-semibold bg-[#F1F5F9] text-[#0F172A]">
                            <span>{initial}</span>
                            <span
                              className={`absolute -bottom-0.5 -right-0.5 w-5 h-5 rounded-full flex items-center justify-center border-2 border-white ${
                                chat.isRevealed ? 'bg-[#DCFCE7] text-[#166534]' : 'bg-[#E2E8F0] text-[#475569]'
                              }`}
                              title={chat.isRevealed ? 'Photo revealed' : 'Blind mode'}
                            >
                              {chat.isRevealed ? <Unlock className="w-2.5 h-2.5" /> : <Lock className="w-2.5 h-2.5" />}
                            </span>
                          </div>
                          <div className="min-w-0 space-y-0.5">
                            <div className="flex items-center gap-2 flex-wrap">
                              <h2 className={`font-display text-lg sm:text-xl text-[#0F172A] truncate ${unreadCount > 0 ? 'font-bold' : 'font-semibold'}`}>
                                {chat.codename}{chat.age ? `, ${chat.age}` : ''}
                              </h2>
                              {chat.userConsentedSpark && (
                                <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-full bg-[#DBEAFE] text-[#1D4ED8] text-[10px] font-semibold">
                                  <Sparkles className="w-2.5 h-2.5" aria-hidden="true" />
                                  Spark
                                </span>
                              )}
                              {isYourTurn && unreadCount === 0 && (
                                <span className="px-2 py-0.5 rounded-full bg-[#F1F5F9] text-[#475569] text-[10px] font-medium">
                                  Your turn
                                </span>
                              )}
                            </div>
                            <p className={`text-sm truncate ${unreadCount > 0 ? 'text-[#0F172A] font-medium' : 'text-[#475569]'}`}>
                              {previewText}
                            </p>
                          </div>
                        </div>

                        <div className="flex flex-col items-end gap-1.5 flex-shrink-0">
                          <span className="text-xs text-[#64748B]">
                            {formatRelativeTime(lastMsg?.createdAt, chat.lastActive)}
                          </span>
                          {unreadCount > 0 && (
                            <span className="min-w-[20px] h-5 px-1.5 rounded-full bg-[#2563EB] text-white text-[11px] font-semibold flex items-center justify-center">
                              {unreadCount > 99 ? '99+' : unreadCount}
                            </span>
                          )}
                        </div>
                      </div>
                    </Link>
                  );
                })
              )}
            </div>
          </div>
        )}
      </div>
    </AppShell>
  );
}
