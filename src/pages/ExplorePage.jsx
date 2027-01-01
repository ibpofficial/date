import { Link } from 'react-router-dom';
import { Compass, Heart } from 'lucide-react';
import AppShell from '../components/AppShell';
import WaitingRoomButton from '../components/WaitingRoomButton';
import { useApp, getPairKey } from '../context/AppContext';

export default function ExplorePage() {
  const { user, publicProfiles, discoverableProfiles, connectionsMap, likedIds, toggleLikeProfile } = useApp();
  const otherCount = publicProfiles.filter((p) => p.uid !== user.id).length;

  return (
    <AppShell>
      <div className="space-y-8">
        <div className="border-b border-[#E2E8F0] pb-5 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 text-[#1D4ED8] text-xs font-semibold uppercase tracking-wider">
              <Compass className="w-4 h-4" aria-hidden="true" />
              <span>Explore</span>
            </div>
            <h1 className="font-display text-3xl sm:text-4xl font-semibold text-[#0F172A]">
              Discover by mindset, not photos
            </h1>
          </div>
          <WaitingRoomButton />
        </div>

        {discoverableProfiles.length === 0 ? (
          <div className="card-elevated rounded-xl p-12 text-center space-y-4">
            <Compass className="w-8 h-8 text-[#64748B] mx-auto" aria-hidden="true" />
            <div className="space-y-1">
              <h2 className="font-display text-2xl font-semibold text-[#0F172A]">
                No one in Explore right now
              </h2>
              <p className="text-sm text-[#475569] max-w-md mx-auto">
                {otherCount === 0
                  ? 'You are the only member here so far. A second account appears here as soon as that person finishes onboarding.'
                  : 'The other members are people you have blocked or who have hidden from Explore.'}
              </p>
            </div>
            <div className="flex items-center justify-center gap-3">
              <WaitingRoomButton />
            </div>
          </div>
        ) : (
          <div className="grid md:grid-cols-2 gap-6">
            {discoverableProfiles.map((item) => {
              const conn = connectionsMap[getPairKey(user.id, item.uid)];
              const isMatched = conn?.status === 'accepted';
              const isLiked = Boolean(likedIds[item.uid] || (conn && conn.status !== 'unmatched'));
              return (
                <article
                  key={item.uid}
                  className={`card-elevated rounded-xl p-6 space-y-4 border transition-shadow ${
                    isLiked
                      ? 'liked-glow'
                      : 'border-[#E2E8F0]'
                  }`}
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
                    {isLiked && (
                      <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-pink-500 text-white text-[11px] font-semibold shadow-md shadow-pink-500/40 flex-shrink-0">
                        <Heart className="w-3 h-3 fill-white" aria-hidden="true" />
                        <span>{isMatched ? 'Matched' : 'Liked'}</span>
                      </span>
                    )}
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
                    <button
                      type="button"
                      disabled={isMatched}
                      onClick={() => toggleLikeProfile(item)}
                      aria-label={isMatched ? 'Matched' : isLiked ? `Unlike ${item.codename}` : `Like ${item.codename}`}
                      className={`h-11 px-4 rounded-full inline-flex items-center justify-center gap-1.5 text-xs font-semibold transition-all ${
                        isMatched
                          ? 'bg-emerald-600 text-white'
                          : isLiked
                            ? 'bg-gradient-to-r from-rose-500 to-pink-500 text-white shadow-md shadow-rose-500/25'
                            : 'bg-rose-50 hover:bg-rose-100 text-rose-600 border border-rose-200'
                      }`}
                    >
                      <Heart className={`w-4 h-4 ${isLiked || isMatched ? 'fill-white' : 'fill-rose-500/15'}`} aria-hidden="true" />
                      <span>{isMatched ? 'Matched' : isLiked ? 'Liked' : 'Like'}</span>
                    </button>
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
