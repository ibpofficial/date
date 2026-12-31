import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ShieldCheck, User, Sliders, Bell, Lock, LogOut, Download } from 'lucide-react';
import AppShell from '../components/AppShell';
import { useApp } from '../context/AppContext';
import { usePwaInstall } from '../hooks/usePwaInstall';

export default function SettingsPage() {
  const { user, updateUser, logout } = useApp();
  const { isInstalled, showInstructions, triggerInstall } = usePwaInstall();
  const navigate = useNavigate();

  const [name, setName] = useState(user.name || '');
  const [city, setCity] = useState(user.city || '');
  const [pronouns, setPronouns] = useState(user.pronouns || '');
  const [bio, setBio] = useState(user.bio || '');
  const [interestedIn, setInterestedIn] = useState(user.interestedIn || 'Women');
  const [lookingFor, setLookingFor] = useState(user.preferences.lookingFor);
  const [strictness, setStrictness] = useState(user.preferences.blindModeStrictness);
  const [maxDistance, setMaxDistance] = useState(user.preferences.maxDistanceKm || 25);
  const [isPaused, setIsPaused] = useState(user.isPaused);
  const [verifiedOnly, setVerifiedOnly] = useState(true);
  const [hideFromSearch, setHideFromSearch] = useState(false);
  const [notifications, setNotifications] = useState(user.notifications);
  const [saved, setSaved] = useState(false);

  const handleSave = (e) => {
    e.preventDefault();
    updateUser({
      name: name.trim() || user.name,
      city: city.trim() || user.city,
      pronouns: pronouns.trim(),
      bio,
      interestedIn,
      isPaused,
      preferences: {
        ...user.preferences,
        lookingFor,
        blindModeStrictness: strictness,
        maxDistanceKm: Number(maxDistance),
      },
      notifications,
    });
    setSaved(true);
    setTimeout(() => setSaved(false), 2500);
  };

  const toggleNotif = (key) => {
    setNotifications((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const handleSignOut = async () => {
    await logout();
    navigate('/');
  };

  return (
    <AppShell>
      <div className="max-w-3xl mx-auto space-y-8">
        <div className="border-b border-[#E2E8F0] pb-5 flex flex-col sm:flex-row sm:items-end justify-between gap-3">
          <div>
            <h1 className="font-display text-3xl sm:text-4xl font-semibold text-[#0F172A]">Settings</h1>
            <p className="text-sm text-[#475569] mt-1">
              Manage your identity, matching filters, privacy controls, and notifications.
            </p>
          </div>
          <div className="flex items-center gap-2">
            {user.isAdmin && (
              <Link
                to="/onboarding"
                className="px-3 py-1.5 rounded-full bg-[#DBEAFE] text-[#1D4ED8] hover:bg-[#BFDBFE] text-xs font-semibold"
              >
                Open Onboarding
              </Link>
            )}
            <span className="inline-flex items-center gap-1.5 text-xs font-medium px-3 py-1.5 rounded-full bg-[#DCFCE7] text-[#166534]">
              <ShieldCheck className="w-4 h-4" aria-hidden="true" />
              {user.verificationLevel}
            </span>
          </div>
        </div>

        <form onSubmit={handleSave} className="space-y-6">
          {/* Profile Section */}
          <section className="card-elevated rounded-3xl p-6 sm:p-7 space-y-5">
            <div className="flex items-center gap-2 text-[#171219]">
              <User className="w-4 h-4 text-[#E26D5C]" aria-hidden="true" />
              <h2 className="font-display text-2xl font-semibold">Profile & Identity</h2>
            </div>

            <div className="grid sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label htmlFor="set-name" className="block text-sm font-medium">Display Name</label>
                <input
                  id="set-name"
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#F7F4F0] border border-black/15 min-h-[44px]"
                />
              </div>
              <div className="space-y-1.5">
                <label htmlFor="set-email" className="block text-sm font-medium">Google Account</label>
                <input
                  id="set-email"
                  type="email"
                  disabled
                  value={user.email || 'Signed in via Google'}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#EFEAE4] border border-black/10 text-[#5B5260] min-h-[44px]"
                />
              </div>
            </div>

            <div className="grid sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label htmlFor="set-city" className="block text-sm font-medium">Approximate City</label>
                <input
                  id="set-city"
                  type="text"
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#F7F4F0] border border-black/15 min-h-[44px]"
                />
              </div>
              <div className="space-y-1.5">
                <label htmlFor="set-pronouns" className="block text-sm font-medium">Pronouns</label>
                <input
                  id="set-pronouns"
                  type="text"
                  value={pronouns}
                  onChange={(e) => setPronouns(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#F7F4F0] border border-black/15 min-h-[44px]"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <label htmlFor="set-bio" className="block text-sm font-medium">Personal Introduction</label>
              <textarea
                id="set-bio"
                rows={3}
                value={bio}
                onChange={(e) => setBio(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#F7F4F0] border border-black/15 text-sm"
              />
            </div>
          </section>

          {/* Discovery & Matching */}
          <section className="card-elevated rounded-3xl p-6 sm:p-7 space-y-5">
            <div className="flex items-center gap-2 text-[#171219]">
              <Sliders className="w-4 h-4 text-[#E26D5C]" aria-hidden="true" />
              <h2 className="font-display text-2xl font-semibold">Discovery & Matching</h2>
            </div>

            <div className="grid sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label htmlFor="set-show" className="block text-sm font-medium">Show me</label>
                <select
                  id="set-show"
                  value={interestedIn}
                  onChange={(e) => setInterestedIn(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#F7F4F0] border border-black/15 min-h-[44px]"
                >
                  <option value="Women">Women</option>
                  <option value="Men">Men</option>
                  <option value="Everyone">Everyone</option>
                </select>
              </div>
              <div className="space-y-1.5">
                <label htmlFor="set-dist" className="block text-sm font-medium">
                  Maximum distance ({maxDistance} km)
                </label>
                <input
                  id="set-dist"
                  type="range"
                  min="5"
                  max="100"
                  value={maxDistance}
                  onChange={(e) => setMaxDistance(e.target.value)}
                  className="w-full accent-[#E26D5C] mt-3"
                />
              </div>
            </div>

            <div className="grid sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label htmlFor="set-goal" className="block text-sm font-medium">Relationship Goal</label>
                <select
                  id="set-goal"
                  value={lookingFor}
                  onChange={(e) => setLookingFor(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#F7F4F0] border border-black/15 min-h-[44px]"
                >
                  <option>Long-term relationship</option>
                  <option>Getting to know someone first</option>
                  <option>Friendship that may develop into a relationship</option>
                  <option>Still figuring it out</option>
                </select>
              </div>
              <div className="space-y-1.5">
                <label htmlFor="set-strict" className="block text-sm font-medium">Reveal Threshold</label>
                <select
                  id="set-strict"
                  value={strictness}
                  onChange={(e) => setStrictness(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#F7F4F0] border border-black/15 min-h-[44px]"
                >
                  <option>Reveal after 10 messages</option>
                  <option>Reveal after 15 messages</option>
                  <option>Reveal after 25 messages</option>
                </select>
              </div>
            </div>
          </section>

          {/* Privacy & Safety Controls */}
          <section className="card-elevated rounded-3xl p-6 sm:p-7 space-y-4">
            <div className="flex items-center gap-2 text-[#171219]">
              <Lock className="w-4 h-4 text-[#B87D3B]" aria-hidden="true" />
              <h2 className="font-display text-2xl font-semibold">Privacy & Safety</h2>
            </div>

            <label className="flex items-center justify-between gap-4 py-2 min-h-[44px]">
              <div>
                <span className="block text-sm font-medium">Pause new pairings</span>
                <span className="block text-xs text-[#5B5260]">Hide your profile from discovery while keeping active chats open.</span>
              </div>
              <input type="checkbox" checked={isPaused} onChange={(e) => setIsPaused(e.target.checked)} className="w-5 h-5 accent-[#E26D5C]" />
            </label>

            <label className="flex items-center justify-between gap-4 py-2 border-t border-black/5 min-h-[44px]">
              <div>
                <span className="block text-sm font-medium">Only connect with Identity Checked users</span>
                <span className="block text-xs text-[#5B5260]">Require Level 2 selfie & age verification for incoming requests.</span>
              </div>
              <input type="checkbox" checked={verifiedOnly} onChange={(e) => setVerifiedOnly(e.target.checked)} className="w-5 h-5 accent-[#E26D5C]" />
            </label>

            <label className="flex items-center justify-between gap-4 py-2 border-t border-black/5 min-h-[44px]">
              <div>
                <span className="block text-sm font-medium">Hide profile from Search</span>
                <span className="block text-xs text-[#5B5260]">Only appear in curated Mystery Match pairings.</span>
              </div>
              <input type="checkbox" checked={hideFromSearch} onChange={(e) => setHideFromSearch(e.target.checked)} className="w-5 h-5 accent-[#E26D5C]" />
            </label>
          </section>

          {/* Notifications */}
          <section className="card-elevated rounded-3xl p-6 sm:p-7 space-y-4">
            <div className="flex items-center gap-2 text-[#171219]">
              <Bell className="w-4 h-4 text-[#E26D5C]" aria-hidden="true" />
              <h2 className="font-display text-2xl font-semibold">Notifications</h2>
            </div>

            {[
              { key: 'newMatch', label: 'New mystery match paired' },
              { key: 'messages', label: 'New message received' },
              { key: 'revealReady', label: 'Mutual reveal unlocked' },
              { key: 'weeklyDigest', label: 'Weekly compatibility digest' },
            ].map(({ key, label }) => (
              <label key={key} className="flex items-center justify-between gap-4 py-2 border-t border-black/5 first:border-t-0 min-h-[44px]">
                <span className="text-sm">{label}</span>
                <input
                  type="checkbox"
                  checked={notifications[key]}
                  onChange={() => toggleNotif(key)}
                  className="w-5 h-5 accent-[#E26D5C]"
                />
              </label>
            ))}
          </section>

          {/* App Download (Mobile & PC) */}
          {!isInstalled && (
            <section className="card-elevated rounded-3xl p-6 sm:p-7 space-y-3">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <h2 className="font-display text-2xl font-semibold text-[#0F172A]">Download unblur App</h2>
                  <p className="text-xs text-[#475569] mt-0.5">
                    Install as a standalone app on Android, iOS, Windows, or macOS.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={triggerInstall}
                  className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-lg bg-[#0F172A] hover:bg-[#1E293B] text-white text-sm font-medium min-h-[44px]"
                >
                  <Download className="w-4 h-4" aria-hidden="true" />
                  <span>Install App</span>
                </button>
              </div>
              {showInstructions && (
                <p className="text-xs text-[#475569] bg-[#F8FAFC] border border-[#E2E8F0] rounded-lg p-3">
                  In Chrome/Edge on PC, click the install icon in the address bar. On Android Chrome, tap <strong>⋮ → Install app</strong>. On iPhone Safari, tap <strong>Share → Add to Home Screen</strong>.
                </p>
              )}
            </section>
          )}

          <div className="flex flex-wrap items-center justify-between gap-4">
            <button
              type="button"
              onClick={handleSignOut}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-black/15 hover:bg-black/5 text-sm font-medium text-[#5B5260] min-h-[44px]"
            >
              <LogOut className="w-4 h-4" aria-hidden="true" />
              <span>Sign out</span>
            </button>

            <div className="flex items-center gap-4">
              {saved && (
                <span role="status" className="text-sm font-medium text-[#B87D3B]">
                  Settings saved.
                </span>
              )}
              <button
                type="submit"
                className="px-6 py-2.5 rounded-lg bg-[#0F172A] hover:bg-[#1E293B] text-white font-medium text-sm min-h-[44px] transition-colors"
              >
                Save Changes
              </button>
            </div>
          </div>
        </form>
      </div>
    </AppShell>
  );
}
