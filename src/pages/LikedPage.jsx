import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Heart, Users, Check, X, Flower2, MessageSquareHeart, Send, Sparkles } from 'lucide-react';
import AppShell from '../components/AppShell';
import { buildAvatarUrl } from '../components/ProfileAvatarPicker';
import { useApp, getPairKey } from '../context/AppContext';

export default function LikedPage() {
  const {
    user,
    chats,
    likedProfiles,
    pendingIncoming,
    connectionsMap,
    toggleLikeProfile,
    acceptConnection,
    unmatchConnection,
  } = useApp();

  const [filter, setFilter] = useState('all'); // 'all' | 'matched' | 'received' | 'sent'

  const matchedIds = new Set(chats.map((c) => c.otherUid));
  const sentProfiles = likedProfiles.filter((p) => !matchedIds.has(p.uid));

  const showMatched = filter === 'all' || filter === 'matched';
  const showReceived = filter === 'all' || filter === 'received';
  const showSent = filter === 'all' || filter === 'sent';

  return (
    <AppShell>
      <div className="space-y-8">
        <div className="border-b border-[#E2E8F0] pb-5 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 text-pink-600 text-xs font-semibold uppercase tracking-wider">
              <Heart className="w-4 h-4 fill-pink-500 text-pink-500" aria-hidden="true" />
              <span>Likes &amp; Matches</span>
            </div>
            <h1 className="font-display text-3xl sm:text-4xl font-semibold text-[#0F172A] mt-1">
              Connections
            </h1>
            <p className="text-sm text-[#475569] mt-1">
              See your mutual matches, requests received, and requests sent in one place.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {[
              { id: 'all', label: 'All' },
              { id: 'matched', label: `Matched (${chats.length})` },
              { id: 'received', label: `Received (${pendingIncoming.length})` },
              { id: 'sent', label: `Sent (${sentProfiles.length})` },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setFilter(tab.id)}
                className={`px-3.5 py-1.5 rounded-full text-xs font-semibold transition-colors ${
                  filter === tab.id
                    ? 'bg-[#0F172A] text-white'
                    : 'bg-white border border-[#E2E8F0] text-[#475569] hover:text-[#0F172A]'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        {/* 1. Mutual Matches (Both Accepted) */}
        {showMatched && (
          <section className="space-y-4">
            <div className="flex items-center gap-2">
              <Flower2 className="w-5 h-5 text-emerald-600" aria-hidden="true" />
              <h2 className="font-display text-2xl font-semibold text-[#0F172A]">
                Matched ({chats.length})
              </h2>
            </div>

            {chats.length === 0 ? (
              <div className="card-elevated rounded-2xl p-6 text-sm text-[#475569]">
                No mutual matches yet. When both of you accept, your match blooms here with an Open DM button.
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {chats.map((chat) => {
                  const p = chat.otherProfile || {};
                  const avatar =
                    p.profileAvatar ||
                    p.selectedAvatar ||
                    buildAvatarUrl('adventurer', chat.otherUid || chat.codename);
                  const archetype = p.psychologyProfile?.archetype || 'Mutual Match';
                  return (
                    <article
                      key={chat.pairKey}
                      className="relative overflow-hidden rounded-2xl p-4 space-y-3 border border-rose-200/90 ring-1 ring-emerald-200/70 bg-gradient-to-br from-rose-50/60 via-white to-emerald-50/60 shadow-xs"
                    >
                      <span aria-hidden="true" className="pointer-events-none absolute top-2 right-2.5 text-sm opacity-75 select-none">🌸</span>
                      <span aria-hidden="true" className="pointer-events-none absolute bottom-2 right-3 text-xs opacity-65 select-none">🌷</span>

                      <div className="flex items-center justify-between gap-2.5 pr-5">
                        <div className="flex items-center gap-3 min-w-0">
                          <div className="relative flex-shrink-0">
                            <img
                              src={avatar}
                              alt={chat.codename}
                              className="w-12 h-12 rounded-full object-cover border-2 border-emerald-300 ring-2 ring-rose-100 bg-white"
                            />
                            <span
                              aria-hidden="true"
                              className="absolute -bottom-0.5 -right-0.5 w-4 h-4 rounded-full bg-white border border-rose-200 flex items-center justify-center text-[9px]"
                            >
                              🌺
                            </span>
                          </div>
                          <div className="min-w-0">
                            <h3 className="font-display text-lg font-semibold text-[#0F172A] truncate">
                              {chat.codename}{chat.age ? `, ${chat.age}` : ''}
                            </h3>
                            <p className="text-xs text-[#64748B] truncate">
                              📍 {chat.city || 'Nearby'} · ✨ {archetype}
                            </p>
                          </div>
                        </div>
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-emerald-600 text-white text-[11px] font-semibold flex-shrink-0">
                          <Flower2 className="w-3 h-3" aria-hidden="true" />
                          <span>Matched</span>
                        </span>
                      </div>

                      {p.bio && (
                        <p className="text-xs text-[#0F172A] bg-white/85 border border-rose-100 rounded-xl px-3 py-2 leading-relaxed line-clamp-2">
                          &ldquo;{p.bio}&rdquo;
                        </p>
                      )}

                      <div className="flex items-center justify-between gap-2 pt-0.5">
                        <Link
                          to={`/chat/${chat.pairKey}`}
                          className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-full bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold min-h-[38px] shadow-sm shadow-emerald-600/20 transition-colors"
                        >
                          <Flower2 className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>Open DM 🌸</span>
                        </Link>
                        <Link
                          to={`/profile/${chat.otherUid}`}
                          className="px-3.5 py-2 rounded-full border border-[#E2E8F0] bg-white hover:bg-[#F8FAFC] text-xs font-semibold text-[#0F172A] min-h-[38px] inline-flex items-center"
                        >
                          Profile
                        </Link>
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </section>
        )}

        {/* 2. Requests Received (Who Liked You) */}
        {showReceived && (
          <section className="space-y-4">
            <div className="flex items-center gap-2">
              <MessageSquareHeart className="w-5 h-5 text-rose-500" aria-hidden="true" />
              <h2 className="font-display text-2xl font-semibold text-[#0F172A]">
                Requests Received ({pendingIncoming.length})
              </h2>
            </div>

            {pendingIncoming.length === 0 ? (
              <div className="card-elevated rounded-2xl p-6 text-sm text-[#475569]">
                No pending requests right now. When someone likes your profile, they appear here.
              </div>
            ) : (
              <div className="grid md:grid-cols-2 gap-4">
                {pendingIncoming.map((req) => {
                  const avatar = buildAvatarUrl('adventurer', req.fromUid || req.codename);
                  return (
                    <article
                      key={req.pairKey}
                      className="card-elevated rounded-2xl p-5 flex flex-col justify-between gap-4 border border-rose-200 bg-gradient-to-br from-rose-50/50 to-white"
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex items-center gap-3 min-w-0">
                          <img
                            src={avatar}
                            alt={req.codename}
                            className="w-12 h-12 rounded-full object-cover border-2 border-rose-200 bg-white flex-shrink-0"
                          />
                          <div className="min-w-0">
                            <h3 className="font-display text-xl font-semibold text-[#0F172A] truncate">
                              {req.codename}{req.age ? `, ${req.age}` : ''}
                            </h3>
                            <p className="text-xs text-[#64748B]">📍 {req.city || 'Nearby'}</p>
                          </div>
                        </div>
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-rose-100 text-rose-700 text-[11px] font-semibold flex-shrink-0">
                          💗 Liked you
                        </span>
                      </div>

                      {req.note && (
                        <p className="text-xs text-[#0F172A] bg-white border border-rose-200 rounded-xl px-3.5 py-2.5">
                          💬 &ldquo;{req.note}&rdquo;
                        </p>
                      )}

                      <div className="flex flex-wrap items-center gap-2">
                        <Link
                          to={`/profile/${req.fromUid}`}
                          className="px-4 py-2 rounded-full border border-[#E2E8F0] bg-white hover:bg-[#F8FAFC] text-xs font-semibold text-[#0F172A] min-h-[40px] inline-flex items-center"
                        >
                          View Profile
                        </Link>
                        <button
                          type="button"
                          onClick={() => acceptConnection(req.pairKey)}
                          className="px-4 py-2 rounded-full bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold min-h-[40px] inline-flex items-center gap-1.5"
                        >
                          <Check className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>Accept Match 🌸</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => unmatchConnection(req.pairKey)}
                          className="px-3.5 py-2 rounded-full border border-[#E2E8F0] bg-white hover:bg-red-50 text-xs font-medium text-[#475569] hover:text-red-700 min-h-[40px] inline-flex items-center gap-1"
                        >
                          <X className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>Decline</span>
                        </button>
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </section>
        )}

        {/* 3. Requests Sent (People You Liked) */}
        {showSent && (
          <section className="space-y-4">
            <div className="flex items-center gap-2">
              <Send className="w-5 h-5 text-pink-500" aria-hidden="true" />
              <h2 className="font-display text-2xl font-semibold text-[#0F172A]">
                Requests Sent ({sentProfiles.length})
              </h2>
            </div>

            {sentProfiles.length === 0 ? (
              <div className="card-elevated rounded-2xl p-10 text-center space-y-4">
                <div className="w-14 h-14 rounded-full bg-rose-50 border border-rose-200 flex items-center justify-center mx-auto">
                  <Heart className="w-6 h-6 text-rose-400 fill-rose-100" aria-hidden="true" />
                </div>
                <div className="space-y-1">
                  <h3 className="font-display text-2xl font-semibold text-[#0F172A]">No pending sent likes</h3>
                  <p className="text-sm text-[#475569] max-w-md mx-auto">
                    Browse Home or Explore and tap the heart on someone whose vibe you like.
                  </p>
                </div>
                <Link
                  to="/dashboard"
                  className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-full bg-[#0F172A] hover:bg-[#1E293B] text-white text-sm font-semibold min-h-[44px] transition-colors"
                >
                  <Users className="w-4 h-4" aria-hidden="true" />
                  <span>Browse Home</span>
                </Link>
              </div>
            ) : (
              <div className="grid md:grid-cols-2 gap-5">
                {sentProfiles.map((item) => {
                  const conn = connectionsMap[getPairKey(user.id, item.uid)];
                  const avatar =
                    item.profileAvatar ||
                    item.selectedAvatar ||
                    buildAvatarUrl('adventurer', item.uid || item.codename);
                  const archetype = item.psychologyProfile?.archetype || 'unblur Member';
                  return (
                    <article
                      key={item.uid}
                      className="card-elevated liked-glow rounded-2xl p-5 space-y-4 border border-pink-200 bg-gradient-to-br from-pink-50/40 via-white to-amber-50/20"
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex items-center gap-3 min-w-0">
                          <img
                            src={avatar}
                            alt={item.codename}
                            className="w-14 h-14 rounded-full object-cover border-2 border-pink-200 bg-white flex-shrink-0"
                          />
                          <div className="min-w-0">
                            <h3 className="font-display text-xl font-semibold text-[#0F172A] truncate">
                              {item.codename}{item.age ? `, ${item.age}` : ''}
                            </h3>
                            <p className="text-xs text-[#64748B] truncate">
                              📍 {item.city || 'Nearby'} · ✨ {archetype}
                            </p>
                          </div>
                        </div>
                        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-pink-500 text-white text-[11px] font-semibold shadow-sm flex-shrink-0">
                          <Sparkles className="w-3 h-3" aria-hidden="true" />
                          <span>{conn?.status === 'pending' ? 'Request Sent 💌' : 'Liked 💗'}</span>
                        </span>
                      </div>

                      {item.bio && (
                        <p className="text-xs text-[#0F172A] bg-white border border-pink-100 rounded-xl p-3.5 leading-relaxed line-clamp-2">
                          &ldquo;{item.bio}&rdquo;
                        </p>
                      )}

                      <div className="flex items-center gap-2.5">
                        <Link
                          to={`/profile/${item.uid}`}
                          className="flex-1 text-center py-2.5 rounded-full bg-[#0F172A] hover:bg-[#1E293B] text-white text-xs font-semibold min-h-[42px] flex items-center justify-center"
                        >
                          View Profile
                        </Link>
                        <button
                          type="button"
                          onClick={() => toggleLikeProfile(item)}
                          aria-label={`Unlike ${item.codename}`}
                          className="h-10 px-4 rounded-full inline-flex items-center justify-center gap-1.5 text-xs font-semibold bg-rose-50 border border-rose-200 text-rose-700 hover:bg-rose-100 transition-colors"
                        >
                          <Heart className="w-3.5 h-3.5 fill-rose-500 text-rose-500" aria-hidden="true" />
                          <span>Unlike</span>
                        </button>
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </section>
        )}
      </div>
    </AppShell>
  );
}
