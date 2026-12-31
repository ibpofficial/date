import { Link } from 'react-router-dom';
import { Lock, Unlock, MessageSquare } from 'lucide-react';
import AppShell from '../components/AppShell';
import { useApp } from '../context/AppContext';

export default function DmsPage() {
  const { chats } = useApp();

  return (
    <AppShell>
      <div className="space-y-6">
        <div className="border-b border-[#E2E8F0] pb-4 flex items-center justify-between">
          <div>
            <h1 className="font-display text-3xl font-semibold text-[#0F172A]">Direct Messages</h1>
            <p className="text-sm text-[#475569]">Your active blind conversations</p>
          </div>
          <Link
            to="/explore"
            className="px-4 py-2.5 rounded-lg bg-[#0F172A] hover:bg-[#1E293B] text-white text-sm font-medium min-h-[44px] flex items-center"
          >
            New Match
          </Link>
        </div>

        {chats.length === 0 ? (
          <div className="card-elevated rounded-xl p-10 text-center space-y-3">
            <MessageSquare className="w-8 h-8 text-[#64748B] mx-auto" aria-hidden="true" />
            <h2 className="font-display text-2xl font-semibold text-[#0F172A]">No DMs yet</h2>
            <p className="text-sm text-[#475569]">Head to Explore to start a blind conversation.</p>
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
                      <div
                        className="w-12 h-12 rounded-full flex-shrink-0 flex items-center justify-center text-sm font-semibold"
                        style={{
                          backgroundColor: chat.isRevealed ? '#0F172A' : '#F1F5F9',
                          color: chat.isRevealed ? '#FFFFFF' : '#0F172A',
                        }}
                      >
                        {chat.isRevealed ? chat.avatarInitials : '#'}
                      </div>
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <h2 className="font-display text-lg sm:text-xl font-semibold text-[#0F172A] truncate">
                            {chat.isRevealed ? `${chat.realName}, ${chat.age}` : `${chat.codename}, ${chat.age}`}
                          </h2>
                          {chat.isRevealed ? (
                            <Unlock className="w-3.5 h-3.5 text-[#166534] flex-shrink-0" aria-hidden="true" />
                          ) : (
                            <Lock className="w-3.5 h-3.5 text-[#64748B] flex-shrink-0" aria-hidden="true" />
                          )}
                        </div>
                        <p className="text-sm text-[#475569] truncate">
                          {lastMsg ? lastMsg.text : chat.compatibilityNote}
                        </p>
                      </div>
                    </div>
                    <div className="text-right flex-shrink-0 space-y-1">
                      <span className="block text-xs text-[#64748B]">{chat.lastActive}</span>
                      <span className="inline-block px-2 py-0.5 rounded-full bg-[#DBEAFE] text-[#1D4ED8] text-xs font-medium">
                        {chat.revealProgress}%
                      </span>
                    </div>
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
