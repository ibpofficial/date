import { Link } from 'react-router-dom';
import { Lock, Unlock, MessageSquare, Check, X } from 'lucide-react';
import AppShell from '../components/AppShell';
import { useApp } from '../context/AppContext';

export default function DmsPage() {
  const { chats, pendingIncoming, acceptConnection, unmatchConnection } = useApp();

  return (
    <AppShell>
      <div className="space-y-8">
        <div className="border-b border-[#E2E8F0] pb-4 flex items-center justify-between">
          <div>
            <h1 className="font-display text-3xl font-semibold text-[#0F172A]">Direct Messages</h1>
            <p className="text-sm text-[#475569]">Connection requests and live conversations</p>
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
                      {req.codename}, {req.age}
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
          <div className="bg-white border border-[#E2E8F0] rounded-xl divide-y divide-[#E2E8F0] overflow-hidden shadow-[0_4px_12px_rgba(0,0,0,0.05)]">
            {chats.map((chat) => {
              const lastMsg = chat.messages[chat.messages.length - 1];
              return (
                <Link
                  key={chat.id}
                  to={`/chat/${chat.id}`}
                  className="block p-4 sm:p-5 hover:bg-[#F8FAFC] transition-colors"
                >
                  <div className="flex items-center justify-between gap-4">
                    <div className="flex items-center gap-3.5 min-w-0">
                      <div className="w-12 h-12 rounded-full flex-shrink-0 flex items-center justify-center text-sm font-semibold bg-[#F1F5F9] text-[#0F172A]">
                        {chat.isRevealed ? <Unlock className="w-4 h-4 text-[#166534]" /> : <Lock className="w-4 h-4 text-[#64748B]" />}
                      </div>
                      <div className="min-w-0">
                        <h2 className="font-display text-lg sm:text-xl font-semibold text-[#0F172A] truncate">
                          {chat.codename}{chat.age ? `, ${chat.age}` : ''}
                        </h2>
                        <p className="text-sm text-[#475569] truncate">
                          {lastMsg ? lastMsg.text : 'Say hello to start your conversation'}
                        </p>
                      </div>
                    </div>
                    <span className="text-xs text-[#64748B] flex-shrink-0">{chat.lastActive}</span>
                  </div>
                </Link>
              );
            })}
          </div>
        )}
      </div>
    </AppShell>
  );
}
