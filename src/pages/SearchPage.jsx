import { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Search as SearchIcon, MapPin, Heart } from 'lucide-react';
import AppShell from '../components/AppShell';
import { useApp, getPairKey } from '../context/AppContext';

const CITY_ALIASES = {
  bangalore: 'bengaluru',
  bengaluru: 'bangalore',
  bombay: 'mumbai',
  mumbai: 'bombay',
  calcutta: 'kolkata',
  kolkata: 'calcutta',
  gurgaon: 'gurugram',
  gurugram: 'gurgaon',
  madras: 'chennai',
  chennai: 'madras',
  poona: 'pune',
  pune: 'poona',
  dilli: 'delhi',
  delhi: 'dilli',
  newdelhi: 'delhi',
};

function editDistance(a, b) {
  if (a === b) return 0;
  const m = a.length;
  const n = b.length;
  if (m === 0) return n;
  if (n === 0) return m;
  const dp = Array.from({ length: m + 1 }, () => new Array(n + 1).fill(0));
  for (let i = 0; i <= m; i += 1) dp[i][0] = i;
  for (let j = 0; j <= n; j += 1) dp[0][j] = j;
  for (let i = 1; i <= m; i += 1) {
    for (let j = 1; j <= n; j += 1) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      dp[i][j] = Math.min(dp[i - 1][j] + 1, dp[i][j - 1] + 1, dp[i - 1][j - 1] + cost);
    }
  }
  return dp[m][n];
}

function scoreProfileMatch(profile, rawQuery) {
  const q = rawQuery.trim().toLowerCase();
  if (!q) return 1;

  const city = (profile.city || '').toLowerCase();
  const name = (profile.codename || '').toLowerCase();
  const interests = (profile.psychologyProfile?.vibe?.interests || []).join(' ').toLowerCase();
  const archetype = (profile.psychologyProfile?.archetype || '').toLowerCase();
  const haystack = [
    name,
    city,
    CITY_ALIASES[city.replace(/\s+/g, '')] || '',
    profile.bio || '',
    profile.likesSummary || '',
    profile.gender || '',
    profile.lookingFor || '',
    profile.occupation || '',
    profile.education || '',
    profile.college || '',
    interests,
    archetype,
  ]
    .join(' ')
    .toLowerCase();

  if (haystack.includes(q)) return 100;

  const words = haystack.split(/[^a-z0-9]+/).filter((w) => w.length >= 2);
  const tokens = q.split(/\s+/).filter(Boolean);
  let totalScore = 0;

  for (const token of tokens) {
    const expanded = [token, CITY_ALIASES[token]].filter(Boolean);
    let bestTokenScore = 0;

    for (const t of expanded) {
      if (haystack.includes(t)) {
        bestTokenScore = Math.max(bestTokenScore, 60);
        continue;
      }
      const maxDist = t.length <= 3 ? 1 : 2;
      for (const word of words) {
        if (Math.abs(word.length - t.length) > maxDist) continue;
        const dist = editDistance(t, word);
        if (dist <= maxDist) {
          bestTokenScore = Math.max(bestTokenScore, 40 - dist * 12);
        }
      }
    }

    if (bestTokenScore === 0) return 0;
    totalScore += bestTokenScore;
  }

  return totalScore;
}

export default function SearchPage() {
  const { user, discoverableProfiles, connectionsMap, likedIds } = useApp();
  const [searchParams] = useSearchParams();
  const paramQuery = searchParams.get('q') || '';
  const [query, setQuery] = useState(paramQuery);
  const [locationFilter, setLocationFilter] = useState('All');

  useEffect(() => {
    setQuery(paramQuery);
  }, [paramQuery]);

  const locations = ['All', ...Array.from(new Set(discoverableProfiles.map((c) => c.city).filter(Boolean)))];

  const filtered = useMemo(() => {
    return discoverableProfiles
      .filter((c) => locationFilter === 'All' || c.city === locationFilter)
      .map((c) => ({ profile: c, score: scoreProfileMatch(c, query) }))
      .filter((item) => item.score > 0)
      .sort((a, b) => b.score - a.score)
      .map((item) => item.profile);
  }, [discoverableProfiles, locationFilter, query]);

  return (
    <AppShell>
      <div className="max-w-3xl mx-auto space-y-6">
        <div className="space-y-1">
          <h1 className="font-display text-3xl font-semibold text-[#0F172A]">Search</h1>
          <p className="text-sm text-[#475569]">Filter live profiles by location, name, or bio.</p>
        </div>

        <div className="grid sm:grid-cols-12 gap-3">
          <div className="relative sm:col-span-8">
            <SearchIcon className="w-4 h-4 text-[#64748B] absolute left-4 top-1/2 -translate-y-1/2" aria-hidden="true" />
            <label htmlFor="search-input" className="sr-only">Search profiles</label>
            <input
              id="search-input"
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search by city, name, or bio..."
              className="w-full pl-11 pr-4 py-3 rounded-lg bg-white border border-[#E2E8F0] text-sm text-[#0F172A] placeholder:text-[#94A3B8] min-h-[44px]"
            />
          </div>

          <div className="relative sm:col-span-4">
            <MapPin className="w-4 h-4 text-[#64748B] absolute left-3.5 top-1/2 -translate-y-1/2" aria-hidden="true" />
            <label htmlFor="location-filter" className="sr-only">Filter by location</label>
            <select
              id="location-filter"
              value={locationFilter}
              onChange={(e) => setLocationFilter(e.target.value)}
              className="w-full pl-10 pr-4 py-3 rounded-lg bg-white border border-[#E2E8F0] text-sm text-[#0F172A] min-h-[44px]"
            >
              {locations.map((loc) => (
                <option key={loc} value={loc}>
                  {loc === 'All' ? 'All locations' : loc}
                </option>
              ))}
            </select>
          </div>
        </div>

        {filtered.length === 0 ? (
          <div className="card-elevated rounded-xl p-10 text-center space-y-2">
            <p className="font-display text-xl font-semibold text-[#0F172A]">No matching profiles found</p>
            <p className="text-sm text-[#475569]">
              Try clearing your search or wait for more members matching your preferences to join.
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            {filtered.map((profile) => {
              const conn = connectionsMap[getPairKey(user.id, profile.uid)];
              const isLiked = Boolean(likedIds[profile.uid] || (conn && conn.status !== 'unmatched'));
              return (
                <div
                  key={profile.uid}
                  className={`card-elevated rounded-xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 border transition-shadow ${
                    isLiked
                      ? 'liked-glow'
                      : 'border-[#E2E8F0]'
                  }`}
                >
                  <div>
                    <h2 className="font-display text-xl font-semibold text-[#0F172A]">
                      {profile.codename}, {profile.age}
                    </h2>
                    <p className="text-xs text-[#64748B] mt-0.5">
                      {profile.city || 'Nearby'} · Active {profile.lastActive || 'recently'}
                    </p>
                    {isLiked && (
                      <span className="inline-flex items-center gap-1 mt-2 px-2.5 py-1 rounded-full bg-pink-500 text-white text-[11px] font-semibold shadow-md shadow-pink-500/40">
                        <Heart className="w-3 h-3 fill-white" aria-hidden="true" />
                        <span>{conn?.status === 'accepted' ? 'Matched' : 'Liked'}</span>
                      </span>
                    )}
                  </div>

                  <Link
                    to={`/profile/${profile.uid}`}
                    className="px-4 py-2 rounded-lg bg-[#0F172A] hover:bg-[#1E293B] text-white text-xs font-medium min-h-[40px] flex items-center justify-center"
                  >
                    View Details
                  </Link>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </AppShell>
  );
}
