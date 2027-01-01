import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ShieldCheck, User, Sliders, Bell, Lock, LogOut, Download, Ban, Trash2, AlertTriangle, Loader2, Sparkles } from 'lucide-react';
import AppShell from '../components/AppShell';
import { useApp } from '../context/AppContext';
import { usePwaInstall } from '../hooks/usePwaInstall';
import { containsTenDigitNumber } from '../utils/safetyGuard';

function ToggleSwitch({ checked, onChange, label, description, highlight = false }) {
  return (
    <div
      className={`flex items-center justify-between gap-4 min-h-[48px] ${
        highlight
          ? 'p-3.5 rounded-xl bg-[#F8FAFC] border border-[#E2E8F0]'
          : 'py-2.5 border-t border-[#E2E8F0] first:border-t-0'
      }`}
    >
      <div>
        <span className="block text-sm font-medium text-[#0F172A]">{label}</span>
        {description && <span className="block text-xs text-[#64748B] mt-0.5">{description}</span>}
      </div>
      <button
        type="button"
        role="switch"
        aria-checked={Boolean(checked)}
        onClick={() => onChange(!checked)}
        className={`relative inline-flex h-7 w-12 flex-shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors ${
          checked ? 'bg-[#0F172A]' : 'bg-[#CBD5E1]'
        }`}
      >
        <span
          className={`pointer-events-none inline-block h-6 w-6 transform rounded-full bg-white shadow-sm transition-transform ${
            checked ? 'translate-x-5' : 'translate-x-0'
          }`}
        />
      </button>
    </div>
  );
}

export default function SettingsPage() {
  const { user, updateUser, logout, deleteAccount, blockedIds, unblockUser } = useApp();
  const { isInstalled, showInstructions, triggerInstall } = usePwaInstall();
  const navigate = useNavigate();

  const [name, setName] = useState(user.name || '');
  const [city, setCity] = useState(user.city || '');
  const [pronouns, setPronouns] = useState(user.pronouns || '');
  const [bio, setBio] = useState(user.bio || '');
  const [interestedIn, setInterestedIn] = useState(user.interestedIn || 'Women');
  const [minAge, setMinAge] = useState(user.preferences?.ageRange?.[0] || 21);
  const [maxAge, setMaxAge] = useState(user.preferences?.ageRange?.[1] || 35);
  const [lookingFor, setLookingFor] = useState(user.preferences.lookingFor);
  const [strictness, setStrictness] = useState(user.preferences.blindModeStrictness);
  const [maxDistance, setMaxDistance] = useState(user.preferences.maxDistanceKm || 25);
  const [isPaused, setIsPaused] = useState(user.isPaused);
  const [hideFromExplore, setHideFromExplore] = useState(Boolean(user.hideFromExplore));
  const [showLastOnline, setShowLastOnline] = useState(user.showLastOnline !== false);
  const [detectAbuseAndFoulPlay, setDetectAbuseAndFoulPlay] = useState(user.detectAbuseAndFoulPlay !== false);
  const [blockPhoneNumbers, setBlockPhoneNumbers] = useState(user.blockPhoneNumbers !== false);
  const [strictNoHumanVibeCheck, setStrictNoHumanVibeCheck] = useState(user.strictNoHumanVibeCheck !== false);
  const [allowSparkSuggestions, setAllowSparkSuggestions] = useState(user.allowSparkSuggestions !== false);
  const [profileAvatarPublic, setProfileAvatarPublic] = useState(Boolean(user.profileAvatarPublic));
  const [hideCityFromPublic, setHideCityFromPublic] = useState(Boolean(user.hideCityFromPublic));
  const [verifiedOnly, setVerifiedOnly] = useState(true);
  const [notifications, setNotifications] = useState(user.notifications);
  const [saved, setSaved] = useState(false);
  const [saveError, setSaveError] = useState('');
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [deleteText, setDeleteText] = useState('');
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState('');

  const handleSave = async (e) => {
    e.preventDefault();
    setSaveError('');
    if ([name, city, pronouns, bio].some((field) => containsTenDigitNumber(field))) {
      setSaveError('Sharing a 10-digit mobile number is not permitted. Sharing your phone number with unknown users is not safe.');
      return;
    }
    await updateUser({
      name: name.trim() || user.name,
      city: city.trim() || user.city,
      pronouns: pronouns.trim(),
      bio,
      interestedIn,
      isPaused,
      hideFromExplore,
      showLastOnline,
      detectAbuseAndFoulPlay,
      blockPhoneNumbers,
      strictNoHumanVibeCheck,
      allowSparkSuggestions,
      profileAvatarPublic,
      hideCityFromPublic,
      preferences: {
        ...user.preferences,
        ageRange: [Number(minAge), Math.max(Number(minAge), Number(maxAge))],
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

  const handleDeleteAccount = async () => {
    if (deleteText.trim().toUpperCase() !== 'DELETE') {
      setDeleteError('Type DELETE to confirm permanent account removal.');
      return;
    }
    setDeleteError('');
    setDeleting(true);
    try {
      await deleteAccount();
      navigate('/');
    } catch (err) {
      setDeleteError(err?.message || 'Could not delete account. Please sign out, sign back in, and try again.');
      setDeleting(false);
    }
  };

  return (
    <AppShell>
      <div className="max-w-3xl mx-auto space-y-8">
        <div className="border-b border-[#E2E8F0] pb-5 flex flex-col sm:flex-row sm:items-end justify-between gap-3">
          <div>
            <h1 className="font-display text-3xl sm:text-4xl font-semibold text-[#0F172A]">Settings</h1>
            <p className="text-sm text-[#475569] mt-1">
              Manage your identity, matching filters, blocked users, and notifications.
            </p>
          </div>
          <div className="flex items-center gap-2">
            {user.isAdmin && import.meta.env.DEV && (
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
          {/* Profile */}
          <section className="card-elevated rounded-xl p-6 space-y-5">
            <div className="flex items-center gap-2 text-[#0F172A]">
              <User className="w-4 h-4" aria-hidden="true" />
              <h2 className="font-display text-2xl font-semibold">Profile &amp; Identity</h2>
            </div>

            <div className="grid sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="set-name" className="block text-sm font-medium mb-1">Nickname (Public)</label>
                <input id="set-name" type="text" value={name} onChange={(e) => setName(e.target.value)} className="w-full px-3.5 py-2.5 rounded-lg bg-[#F8FAFC] border border-[#E2E8F0] min-h-[44px]" />
              </div>
              <div>
                <label htmlFor="set-email" className="block text-sm font-medium mb-1">Google Account (Private)</label>
                <input id="set-email" type="email" disabled value={user.email || 'Signed in via Google'} className="w-full px-3.5 py-2.5 rounded-lg bg-[#F1F5F9] border border-[#E2E8F0] text-[#64748B] min-h-[44px]" />
              </div>
            </div>

            <div className="grid sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="set-city" className="block text-sm font-medium mb-1">Approximate City</label>
                <input id="set-city" type="text" value={city} onChange={(e) => setCity(e.target.value)} className="w-full px-3.5 py-2.5 rounded-lg bg-[#F8FAFC] border border-[#E2E8F0] min-h-[44px]" />
              </div>
              <div>
                <label htmlFor="set-pronouns" className="block text-sm font-medium mb-1">Pronouns</label>
                <input id="set-pronouns" type="text" value={pronouns} onChange={(e) => setPronouns(e.target.value)} className="w-full px-3.5 py-2.5 rounded-lg bg-[#F8FAFC] border border-[#E2E8F0] min-h-[44px]" />
              </div>
            </div>

            <div>
              <label htmlFor="set-bio" className="block text-sm font-medium mb-1">About You</label>
              <textarea id="set-bio" rows={3} value={bio} onChange={(e) => setBio(e.target.value)} className="w-full px-3.5 py-2.5 rounded-lg bg-[#F8FAFC] border border-[#E2E8F0] text-sm" />
            </div>
          </section>

          {/* Discovery & Age Range */}
          <section className="card-elevated rounded-xl p-6 space-y-5">
            <div className="flex items-center gap-2 text-[#0F172A]">
              <Sliders className="w-4 h-4" aria-hidden="true" />
              <h2 className="font-display text-2xl font-semibold">Discovery &amp; Matching</h2>
            </div>

            <div className="grid sm:grid-cols-3 gap-4">
              <div>
                <label htmlFor="set-show" className="block text-sm font-medium mb-1">Show me</label>
                <select id="set-show" value={interestedIn} onChange={(e) => setInterestedIn(e.target.value)} className="w-full px-3.5 py-2.5 rounded-lg bg-[#F8FAFC] border border-[#E2E8F0] min-h-[44px]">
                  <option value="Women">Women</option>
                  <option value="Men">Men</option>
                  <option value="Everyone">Everyone</option>
                </select>
              </div>
              <div>
                <label htmlFor="set-min-age" className="block text-sm font-medium mb-1">Min Age</label>
                <input id="set-min-age" type="number" min="18" max="99" value={minAge} onChange={(e) => setMinAge(e.target.value)} className="w-full px-3.5 py-2.5 rounded-lg bg-[#F8FAFC] border border-[#E2E8F0] min-h-[44px]" />
              </div>
              <div>
                <label htmlFor="set-max-age" className="block text-sm font-medium mb-1">Max Age</label>
                <input id="set-max-age" type="number" min="18" max="99" value={maxAge} onChange={(e) => setMaxAge(e.target.value)} className="w-full px-3.5 py-2.5 rounded-lg bg-[#F8FAFC] border border-[#E2E8F0] min-h-[44px]" />
              </div>
            </div>

            <div className="grid sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="set-goal" className="block text-sm font-medium mb-1">Relationship Goal</label>
                <select id="set-goal" value={lookingFor} onChange={(e) => setLookingFor(e.target.value)} className="w-full px-3.5 py-2.5 rounded-lg bg-[#F8FAFC] border border-[#E2E8F0] min-h-[44px]">
                  <option>Long-term relationship</option>
                  <option>Getting to know someone first</option>
                  <option>Friendship that may develop into a relationship</option>
                  <option>Still figuring it out</option>
                </select>
              </div>
              <div>
                <label htmlFor="set-dist" className="block text-sm font-medium mb-1">Maximum distance ({maxDistance} km)</label>
                <input id="set-dist" type="range" min="5" max="100" value={maxDistance} onChange={(e) => setMaxDistance(e.target.value)} className="w-full accent-[#0F172A] mt-3" />
              </div>
            </div>
          </section>

          {/* AI Detection & Chat Safety */}
          <section className="card-elevated rounded-xl p-6 space-y-3">
            <div className="flex items-center gap-2 text-[#0F172A]">
              <Sparkles className="w-4 h-4 text-[#1D4ED8]" aria-hidden="true" />
              <h2 className="font-display text-2xl font-semibold">AI Detection &amp; Chat Safety</h2>
            </div>

            <ToggleSwitch
              highlight
              checked={detectAbuseAndFoulPlay}
              onChange={(next) => {
                setDetectAbuseAndFoulPlay(next);
                updateUser({ detectAbuseAndFoulPlay: next });
              }}
              label="Auto-detect abusive language & foul play"
              description="On by default: blocks abusive words and suspicious scam messages in chat."
            />

            <ToggleSwitch
              checked={blockPhoneNumbers}
              onChange={(next) => {
                setBlockPhoneNumbers(next);
                updateUser({ blockPhoneNumbers: next });
              }}
              label="Block 10-digit mobile numbers"
              description="Prevents sharing phone numbers in chats and profile fields with unknown users."
            />

            <ToggleSwitch
              checked={strictNoHumanVibeCheck}
              onChange={(next) => {
                setStrictNoHumanVibeCheck(next);
                updateUser({ strictNoHumanVibeCheck: next });
              }}
              label="AI & Python no-human scan on Vibe Gallery"
              description="Rejects any imported lifestyle image if a face or person is detected."
            />

            <ToggleSwitch
              checked={allowSparkSuggestions}
              onChange={(next) => {
                setAllowSparkSuggestions(next);
                updateUser({ allowSparkSuggestions: next });
              }}
              label="Enable Spark AI conversation helper"
              description="Suggests openers and topics only when both people opt in inside a chat."
            />
          </section>

          {/* Privacy & Visibility */}
          <section className="card-elevated rounded-xl p-6 space-y-2">
            <div className="flex items-center gap-2 text-[#0F172A] pb-1">
              <Lock className="w-4 h-4" aria-hidden="true" />
              <h2 className="font-display text-2xl font-semibold">Privacy &amp; Visibility</h2>
            </div>

            <ToggleSwitch
              checked={profileAvatarPublic}
              onChange={(next) => {
                setProfileAvatarPublic(next);
                updateUser({ profileAvatarPublic: next });
              }}
              label="Allow public view of my profile picture"
              description="When off, your profile image stays private to you only."
            />

            <ToggleSwitch
              checked={isPaused}
              onChange={(next) => {
                setIsPaused(next);
                updateUser({ isPaused: next });
              }}
              label="Pause new pairings"
              description="Keep active chats open while pausing discovery."
            />

            <ToggleSwitch
              checked={hideFromExplore}
              onChange={(next) => {
                setHideFromExplore(next);
                updateUser({ hideFromExplore: next });
              }}
              label="Hide from Explore & Search"
              description="Temporarily hide your public profile from discovery."
            />

            <ToggleSwitch
              checked={hideCityFromPublic}
              onChange={(next) => {
                setHideCityFromPublic(next);
                updateUser({ hideCityFromPublic: next });
              }}
              label="Hide approximate city"
              description="Show only 'Nearby' instead of your city name on public cards."
            />

            <ToggleSwitch
              checked={showLastOnline}
              onChange={(next) => {
                setShowLastOnline(next);
                updateUser({ showLastOnline: next });
              }}
              label="Show last online status"
              description="Let matches see roughly when you were last active."
            />

            <ToggleSwitch
              checked={verifiedOnly}
              onChange={setVerifiedOnly}
              label="Verified connections only"
              description="Require Level 2 photo check for incoming requests."
            />
          </section>

          {/* Blocked Users */}
          <section className="card-elevated rounded-xl p-6 space-y-3">
            <div className="flex items-center gap-2 text-[#0F172A]">
              <Ban className="w-4 h-4" aria-hidden="true" />
              <h2 className="font-display text-2xl font-semibold">Blocked Users</h2>
            </div>
            {blockedIds.length === 0 ? (
              <p className="text-xs text-[#64748B]">You have not blocked anyone.</p>
            ) : (
              <div className="space-y-2">
                {blockedIds.map((uid) => (
                  <div key={uid} className="flex items-center justify-between p-3 rounded-lg bg-[#F8FAFC] border border-[#E2E8F0]">
                    <span className="text-xs font-mono text-[#475569]">{uid}</span>
                    <button
                      type="button"
                      onClick={() => unblockUser(uid)}
                      className="text-xs font-semibold text-[#1D4ED8] hover:underline"
                    >
                      Unblock
                    </button>
                  </div>
                ))}
              </div>
            )}
          </section>

          {/* Notifications */}
          <section className="card-elevated rounded-xl p-6 space-y-2">
            <div className="flex items-center gap-2 text-[#0F172A] pb-1">
              <Bell className="w-4 h-4" aria-hidden="true" />
              <h2 className="font-display text-2xl font-semibold">Notifications</h2>
            </div>

            {[
              { key: 'newMatch', label: 'New connection request' },
              { key: 'messages', label: 'New message received' },
              { key: 'revealReady', label: 'Mutual reveal unlocked' },
              { key: 'weeklyDigest', label: 'Weekly compatibility digest' },
            ].map(({ key, label }) => (
              <ToggleSwitch
                key={key}
                checked={notifications[key]}
                onChange={() => toggleNotif(key)}
                label={label}
              />
            ))}
          </section>

          {/* App Download (Mobile & PC) */}
          {!isInstalled && (
            <section className="card-elevated rounded-xl p-6 space-y-3">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <h2 className="font-display text-2xl font-semibold text-[#0F172A]">Download unblur App</h2>
                  <p className="text-xs text-[#64748B] mt-0.5">
                    Install as a standalone app on Android, iOS, Windows, or macOS.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={triggerInstall}
                  className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-full bg-[#0F172A] hover:bg-[#1E293B] text-white text-sm font-medium min-h-[44px]"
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
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-full border border-[#E2E8F0] hover:bg-[#F1F5F9] text-sm font-medium text-[#475569] min-h-[44px]"
            >
              <LogOut className="w-4 h-4" aria-hidden="true" />
              <span>Sign out</span>
            </button>

            <div className="flex items-center gap-4">
              {saveError && (
                <span role="alert" className="text-xs font-medium text-red-700">
                  {saveError}
                </span>
              )}
              {saved && (
                <span role="status" className="text-sm font-medium text-[#166534]">
                  Settings saved.
                </span>
              )}
              <button
                type="submit"
                className="px-6 py-2.5 rounded-full bg-[#0F172A] hover:bg-[#1E293B] text-white font-medium text-sm min-h-[44px] transition-colors"
              >
                Save Changes
              </button>
            </div>
          </div>
        </form>

        {/* Danger Zone: Permanent Account Deletion */}
        <section className="rounded-xl border border-red-200 bg-red-50/60 p-6 space-y-4">
          <div className="flex items-start gap-3">
            <AlertTriangle className="w-5 h-5 text-red-600 flex-shrink-0 mt-0.5" aria-hidden="true" />
            <div className="space-y-1">
              <h2 className="font-display text-xl font-semibold text-red-950">Permanently Delete Account</h2>
              <p className="text-xs text-red-800 leading-relaxed">
                This permanently removes your profile, onboarding answers, photos, connections, and chat history from unblur and its database. This action cannot be undone.
              </p>
            </div>
          </div>

          {!showDeleteConfirm ? (
            <button
              type="button"
              onClick={() => setShowDeleteConfirm(true)}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-full border border-red-300 bg-white hover:bg-red-100 text-red-700 text-xs font-semibold min-h-[42px]"
            >
              <Trash2 className="w-4 h-4" aria-hidden="true" />
              <span>Delete my account permanently</span>
            </button>
          ) : (
            <div className="space-y-3 pt-2 border-t border-red-200">
              <label htmlFor="confirm-delete-input" className="block text-xs font-semibold text-red-900">
                Type <span className="font-mono bg-white px-1.5 py-0.5 rounded border border-red-200">DELETE</span> to wipe all your data:
              </label>
              <input
                id="confirm-delete-input"
                type="text"
                value={deleteText}
                onChange={(e) => setDeleteText(e.target.value)}
                placeholder="Type DELETE"
                className="w-full sm:max-w-xs px-3.5 py-2.5 rounded-lg bg-white border border-red-300 text-sm text-[#0F172A] min-h-[44px]"
              />
              {deleteError && (
                <p role="alert" className="text-xs font-medium text-red-700">
                  {deleteError}
                </p>
              )}
              <div className="flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  disabled={deleting}
                  onClick={handleDeleteAccount}
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-red-600 hover:bg-red-700 disabled:opacity-60 text-white text-xs font-semibold min-h-[44px]"
                >
                  {deleting ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                      <span>Deleting all data...</span>
                    </>
                  ) : (
                    <>
                      <Trash2 className="w-4 h-4" aria-hidden="true" />
                      <span>Confirm Permanent Delete</span>
                    </>
                  )}
                </button>
                <button
                  type="button"
                  disabled={deleting}
                  onClick={() => {
                    setShowDeleteConfirm(false);
                    setDeleteText('');
                    setDeleteError('');
                  }}
                  className="px-4 py-2.5 rounded-full border border-[#E2E8F0] bg-white hover:bg-[#F8FAFC] text-xs font-medium text-[#475569] min-h-[44px]"
                >
                  Cancel
                </button>
              </div>
            </div>
          )}
        </section>
      </div>
    </AppShell>
  );
}
