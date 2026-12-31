import { Link, useNavigate } from 'react-router-dom';
import { Compass, BadgeCheck } from 'lucide-react';
import AppShell from '../components/AppShell';
import { useApp } from '../context/AppContext';

export default function ExplorePage() {
  const { user, chats } = useApp();
  const navigate = useNavigate();

  const discoverable = chats.filter((c) => {
    if (user.interestedIn === 'Everyone') return true;
    if (user.interestedIn === 'Women') return c.gender === 'Woman';
    if (user.interestedIn === 'Men') return c.gender === 'Man';
    return true;
  });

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

        {discoverable.length === 0 ? (
          <div className="card-elevated rounded-xl p-12 text-center space-y-4">
            <Compass className="w-8 h-8 text-[#64748B] mx-auto" aria-hidden="true" />
            <div className="space-y-1">
              <h2 className="font-display text-2xl font-semibold text-[#0F172A]">
                No one in Explore right now
              </h2>
              <p className="text-sm text-[#475569] max-w-md mx-auto">
                There are no new profiles matching your preferences at this moment. Enter the waiting room to be paired when someone new joins.
              </p>
            </div>
            <Link
              to="/waiting-room"
              className="inline-flex items-center justify-center px-5 py-2.5 rounded-lg bg-[#0F172A] hover:bg-[#1E293B] text-white text-sm font-medium min-h-[44px]"
            >
              Enter Waiting Room
            </Link>
          </div>
        ) : (
          <div className="grid md:grid-cols-2 gap-6">
            {discoverable.map((item) => (
              <article key={item.id} className="card-elevated rounded-xl p-6 space-y-4">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="flex items-center gap-1.5">
                      <h2 className="font-display text-2xl font-semibold text-[#0F172A]">
                        {item.isRevealed ? `${item.realName}, ${item.age}` : `${item.codename}, ${item.age}`}
                      </h2>
                      <BadgeCheck className="w-4 h-4 text-[#166534]" aria-hidden="true" />
                    </div>
                    <p className="text-xs text-[#64748B]">{item.city} · {item.verificationLabel}</p>
                  </div>
                  <span className="px-2.5 py-0.5 rounded-full bg-[#DBEAFE] text-[#1D4ED8] text-xs font-medium">
                    {item.compatibilityScore}% match
                  </span>
                </div>

                <p className="text-sm text-[#0F172A] bg-[#F8FAFC] border border-[#E2E8F0] rounded-lg p-4 leading-relaxed">
                  &ldquo;{item.intro}&rdquo;
                </p>

                <div className="flex flex-wrap gap-2">
                  {item.sharedInterests.map((tag) => (
                    <span
                      key={tag}
                      className="text-xs px-2.5 py-1 rounded-full bg-[#F1F5F9] text-[#475569] font-medium"
                    >
                      {tag}
                    </span>
                  ))}
                </div>

                <div className="flex items-center gap-2.5">
                  <Link
                    to={`/profile/${item.id}`}
                    className="flex-1 text-center py-2.5 rounded-lg border border-[#E2E8F0] bg-white hover:bg-[#F8FAFC] text-[#0F172A] text-sm font-medium min-h-[44px] flex items-center justify-center"
                  >
                    View Details
                  </Link>
                  <Link
                    to={`/chat/${item.id}`}
                    className="flex-1 text-center py-2.5 rounded-lg bg-[#0F172A] hover:bg-[#1E293B] text-white text-sm font-medium min-h-[44px] flex items-center justify-center"
                  >
                    Start Chat
                  </Link>
                </div>
              </article>
            ))}
          </div>
        )}
      </div>
    </AppShell>
  );
}
