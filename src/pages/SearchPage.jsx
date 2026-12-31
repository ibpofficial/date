import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Search as SearchIcon, MapPin } from 'lucide-react';
import AppShell from '../components/AppShell';
import { useApp } from '../context/AppContext';

export default function SearchPage() {
  const { chats } = useApp();
  const [query, setQuery] = useState('');
  const [locationFilter, setLocationFilter] = useState('All');

  const locations = ['All', ...Array.from(new Set(chats.map((c) => c.city).filter(Boolean)))];

  const q = query.trim().toLowerCase();
  const filtered = chats.filter((c) => {
    const matchesLocation = locationFilter === 'All' || c.city === locationFilter;
    if (!matchesLocation) return false;
    if (!q) return true;
    return (
      c.codename.toLowerCase().includes(q) ||
      c.city.toLowerCase().includes(q) ||
      c.sharedInterests.some((i) => i.toLowerCase().includes(q)) ||
      (c.isRevealed && c.realName.toLowerCase().includes(q))
    );
  });

  return (
    <AppShell>
      <div className="max-w-3xl mx-auto space-y-6">
        <div className="space-y-1">
          <h1 className="font-display text-3xl font-semibold text-[#0F172A]">Search</h1>
          <p className="text-sm text-[#475569]">Filter by location, codename, or shared interest.</p>
        </div>

        <div className="grid sm:grid-cols-12 gap-3">
          <div className="relative sm:col-span-8">
            <SearchIcon className="w-4 h-4 text-[#64748B] absolute left-4 top-1/2 -translate-y-1/2" aria-hidden="true" />
            <label htmlFor="search-input" className="sr-only">Search conversations</label>
            <input
              id="search-input"
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search interests (e.g. Jazz, Sketchbooks)..."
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
            <p className="font-display text-xl font-semibold text-[#0F172A]">No matches found</p>
            <p className="text-sm text-[#475569]">
              Try clearing your search or switching the location filter.
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            {filtered.map((chat) => (
              <div
                key={chat.id}
                className="card-elevated rounded-xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
              >
                <div>
                  <div className="flex items-center gap-2">
                    <h2 className="font-display text-xl font-semibold text-[#0F172A]">
                      {chat.isRevealed ? `${chat.realName}, ${chat.age}` : `${chat.codename}, ${chat.age}`}
                    </h2>
                    <span className="px-2 py-0.5 rounded-full bg-[#DBEAFE] text-[#1D4ED8] text-xs font-medium">
                      {chat.compatibilityScore}%
                    </span>
                  </div>
                  <p className="text-xs text-[#64748B] mt-0.5">
                    {chat.city} · {chat.sharedInterests.join(', ')}
                  </p>
                </div>

                <div className="flex items-center gap-2">
                  <Link
                    to={`/profile/${chat.id}`}
                    className="px-3.5 py-2 rounded-lg border border-[#E2E8F0] bg-white hover:bg-[#F8FAFC] text-xs font-medium text-[#0F172A] min-h-[40px] flex items-center"
                  >
                    View Details
                  </Link>
                  <Link
                    to={`/chat/${chat.id}`}
                    className="px-3.5 py-2 rounded-lg bg-[#0F172A] hover:bg-[#1E293B] text-white text-xs font-medium min-h-[40px] flex items-center"
                  >
                    Chat
                  </Link>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </AppShell>
  );
}
