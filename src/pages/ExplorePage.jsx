import { Link, useNavigate } from 'react-router-dom';
import { Compass } from 'lucide-react';
import AppShell from '../components/AppShell';
import { useApp } from '../context/AppContext';

export default function ExplorePage() {
  const { user, publicProfiles, discoverableProfiles } = useApp();
  const otherCount = publicProfiles.filter((p) => p.uid !== user.id).length;
  const navigate = useNavigate();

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
          <button
            type="button"
            onClick={() => navigate('/waiting-room')}
            className="px-5 py-2.5 rounded-lg bg-[#0F172A] hover:bg-[#1E293B] text-white font-medium text-sm min-h-[44px]"
          >
            Enter Waiting Room
          </button>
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
              <Link
                to="/waiting-room"
                className="inline-flex items-center justify-center px-5 py-2.5 rounded-lg bg-[#0F172A] hover:bg-[#1E293B] text-white text-sm font-medium min-h-[44px]"
              >
                Enter Waiting Room
              </Link>
            </div>
          </div>
        ) : (
          <div className="grid md:grid-cols-2 gap-6">
            {discoverableProfiles.map((item) => (
              <article key={item.uid} className="card-elevated rounded-xl p-6 space-y-4">
                <div>
                  <h2 className="font-display text-2xl font-semibold text-[#0F172A]">
                    {item.codename}, {item.age}
                  </h2>
                  <p className="text-xs text-[#64748B]">
                    {item.city || 'Nearby'} · Active {item.lastActive || 'recently'}
                  </p>
                </div>

                {item.bio && (
                  <p className="text-sm text-[#0F172A] bg-[#F8FAFC] border border-[#E2E8F0] rounded-lg p-4 leading-relaxed">
                    &ldquo;{item.bio}&rdquo;
                  </p>
                )}

                <Link
                  to={`/profile/${item.uid}`}
                  className="block w-full text-center py-2.5 rounded-lg bg-[#0F172A] hover:bg-[#1E293B] text-white text-sm font-medium min-h-[44px] flex items-center justify-center"
                >
                  View Full Profile
                </Link>
              </article>
            ))}
          </div>
        )}
      </div>
    </AppShell>
  );
}
