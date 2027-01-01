import { Link } from 'react-router-dom';
import { Heart, Users, Check } from 'lucide-react';
import AppShell from '../components/AppShell';
import { useApp, getPairKey } from '../context/AppContext';

export default function LikedPage() {
  const { user, likedProfiles, connectionsMap, toggleLikeProfile } = useApp();

  return (
    <AppShell>
      <div className="space-y-8">
        <div className="border-b border-[#E2E8F0] pb-5">
          <div className="flex items-center gap-2 text-pink-600 text-xs font-semibold uppercase tracking-wider">
            <Heart className="w-4 h-4 fill-pink-500 text-pink-500" aria-hidden="true" />
            <span>Liked</span>
          </div>
          <h1 className="font-display text-3xl sm:text-4xl font-semibold text-[#0F172A] mt-1">
            People you liked
          </h1>
          <p className="text-sm text-[#475569] mt-1">
            {likedProfiles.length > 0
              ? `${likedProfiles.length} ${likedProfiles.length === 1 ? 'person' : 'people'} you hearted on Home or Explore. Liking sends a connection request.`
              : 'Tap the heart on any profile card and that person will appear here, glowing pink.'}
          </p>
        </div>

        {likedProfiles.length === 0 ? (
          <div className="card-elevated rounded-xl p-12 text-center space-y-4">
            <div className="w-14 h-14 rounded-full bg-rose-50 border border-rose-200 flex items-center justify-center mx-auto">
              <Heart className="w-6 h-6 text-rose-400 fill-rose-100" aria-hidden="true" />
            </div>
            <div className="space-y-1">
              <h2 className="font-display text-2xl font-semibold text-[#0F172A]">No likes yet</h2>
              <p className="text-sm text-[#475569] max-w-md mx-auto">
                Open Home or Explore and tap the heart on someone whose personality you like. Their card will glow pink and they will be saved here.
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
          <div className="grid md:grid-cols-2 gap-6">
            {likedProfiles.map((item) => {
              const conn = connectionsMap[getPairKey(user.id, item.uid)];
              const isMatched = conn?.status === 'accepted';
              const statusLabel = isMatched
                ? 'Matched'
                : conn?.status === 'pending' && conn.fromUid === user.id
                  ? 'Request sent'
                  : 'Liked';
              return (
                <article
                  key={item.uid}
                  className="card-elevated liked-glow rounded-xl p-6 space-y-4 border"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <h2 className="font-display text-2xl font-semibold text-[#0F172A]">
                        {item.codename}, {item.age}
                      </h2>
                      <p className="text-xs text-[#64748B]">
                        {item.city || 'Nearby'} · Active {item.lastActive || 'recently'}
                      </p>
                    </div>
                    <span
                      className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-white text-[11px] font-semibold shadow-md flex-shrink-0 ${
                        isMatched ? 'bg-emerald-600 shadow-emerald-600/30' : 'bg-pink-500 shadow-pink-500/40'
                      }`}
                    >
                      {isMatched ? <Check className="w-3 h-3" aria-hidden="true" /> : <Heart className="w-3 h-3 fill-white" aria-hidden="true" />}
                      <span>{statusLabel}</span>
                    </span>
                  </div>

                  {item.bio && (
                    <p className="text-sm text-[#0F172A] bg-[#F8FAFC] border border-[#E2E8F0] rounded-lg p-4 leading-relaxed">
                      &ldquo;{item.bio}&rdquo;
                    </p>
                  )}

                  <div className="flex items-center gap-2.5">
                    <Link
                      to={`/profile/${item.uid}`}
                      className="flex-1 text-center py-2.5 rounded-lg bg-[#0F172A] hover:bg-[#1E293B] text-white text-sm font-medium min-h-[44px] flex items-center justify-center"
                    >
                      View Full Profile
                    </Link>
                    {!isMatched && (
                      <button
                        type="button"
                        onClick={() => toggleLikeProfile(item)}
                        aria-label={`Unlike ${item.codename}`}
                        className="h-11 px-4 rounded-full inline-flex items-center justify-center gap-1.5 text-xs font-semibold bg-gradient-to-r from-rose-500 to-pink-500 text-white shadow-md shadow-rose-500/25 transition-all"
                      >
                        <Heart className="w-4 h-4 fill-white" aria-hidden="true" />
                        <span>Liked</span>
                      </button>
                    )}
                    {isMatched && (
                      <Link
                        to={`/chat/${getPairKey(user.id, item.uid)}`}
                        className="h-11 px-4 rounded-full inline-flex items-center justify-center text-xs font-semibold bg-emerald-600 text-white min-h-[44px]"
                      >
                        <span>Open Chat</span>
                      </Link>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>
    </AppShell>
  );
}
