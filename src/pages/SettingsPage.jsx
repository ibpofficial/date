import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ShieldCheck, User, Sliders, Bell, Lock, LogOut, Download, Ban, Trash2, AlertTriangle, Loader2, Sparkles } from 'lucide-react';
import AppShell from '../components/AppShell';
import { reauthenticateWithPopup } from 'firebase/auth';
import { auth, googleProvider } from '../firebase';
import { useApp } from '../context/AppContext';
import { usePwaInstall } from '../hooks/usePwaInstall';
import { screen } from '../utils/safetyDetector';
import { getNotificationPermission } from '../utils/notifications';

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
  const { user, updateUser, logout, enablePushNotifications, blockedIds, unblockUser } = useApp();
  const { isInstalled, showInstructions, triggerInstall } = usePwaInstall();
  const navigate = useNavigate();

  const [name, setName] = useState(user.name || '');
  const [myAge, setMyAge] = useState(user.age ? String(user.age) : '');
  const [city, setCity] = useState(user.city || '');
  const [pronouns, setPronouns] = useState(user.pronouns || '');
  const [bio, setBio] = useState(user.bio || '');
  const [interestedIn, setInterestedIn] = useState(user.interestedIn || 'Women');
  const [minAge, setMinAge] = useState(Math.max(18, user.preferences?.ageRange?.[0] || 18));
  const [maxAge, setMaxAge] = useState(Math.min(35, user.preferences?.ageRange?.[1] || 35));
  const [lookingFor, setLookingFor] = useState(user.preferences.lookingFor);
  const [strictness, setStrictness] = useState(user.preferences.blindModeStrictness);
  const [maxDistance, setMaxDistance] = useState(user.preferences.maxDistanceKm || 25);
  const [isPaused, setIsPaused] = useState(user.isPaused);
  const [hideFromExplore, setHideFromExplore] = useState(Boolean(user.hideFromExplore));
  const [showLastOnline, setShowLastOnline] = useState(Boolean(user.showLastOnline));
  const [readReceipts, setReadReceipts] = useState(Boolean(user.readReceipts));
  const [onlyICanSendFirstMessage, setOnlyICanSendFirstMessage] = useState(Boolean(user.onlyICanSendFirstMessage));
  const [requireNoteWithRequest, setRequireNoteWithRequest] = useState(Boolean(user.requireNoteWithRequest));
  const [dailyRequestLimit, setDailyRequestLimit] = useState(Number(user.dailyRequestLimit || 10));
  const [blockPhoneNumbers, setBlockPhoneNumbers] = useState(user.blockPhoneNumbers !== false);
  const [strictNoHumanVibeCheck, setStrictNoHumanVibeCheck] = useState(user.strictNoHumanVibeCheck !== false);
  const [allowSparkSuggestions, setAllowSparkSuggestions] = useState(user.allowSparkSuggestions !== false);
  const [profileAvatarPublic, setProfileAvatarPublic] = useState(Boolean(user.profileAvatarPublic));
  const [hideCityFromPublic, setHideCityFromPublic] = useState(Boolean(user.hideCityFromPublic));
  const [showInterestedInPublic, setShowInterestedInPublic] = useState(Boolean(user.showInterestedInPublic));
  const [verifiedOnly, setVerifiedOnly] = useState(true);
  const [notifications, setNotifications] = useState(user.notifications);
  const [pushPerm, setPushPerm] = useState(() => getNotificationPermission());
  const [saved, setSaved] = useState(false);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState('');
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [deleteText, setDeleteText] = useState('');
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState('');
  const [deleteDone, setDeleteDone] = useState(false);

  const handleSave = async (e) => {
    e.preventDefault();
    setSaveError('');
    if ([name, city, pronouns, bio].some((field) => screen(field).category === 'number')) {
      setSaveError('Sharing a 10-digit mobile number is not permitted. Sharing your phone number with unknown users is not safe.');
      return;
    }
    const myAgeNum = myAge.trim() === '' ? null : Number(myAge);
    if (myAgeNum !== null && (!Number.isFinite(myAgeNum) || myAgeNum < 18 || myAgeNum > 35)) {
      setSaveError('Your age must be between 18 and 35 (same limit as onboarding).');
      return;
    }
    const min = Number(minAge);
    const max = Number(maxAge);
    if (!Number.isFinite(min) || !Number.isFinite(max) || min < 18 || max > 35 || min > max) {
      setSaveError('Partner age range must be between 18 and 35.');
      return;
    }
    if (auth?.currentUser) {
      try {
        const token = await auth.currentUser.getIdToken();
        const res = await fetch('/api/auth/validate-age', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
          body: JSON.stringify({ minAge: min, maxAge: max }),
        });
        const data = await res.json().catch(() => ({}));
        if (!res.ok || !data.valid) {
          setSaveError(data.error || 'Server rejected age range: must be between 18 and 35.');
          return;
        }
      } catch {
        // Proceed with clamped bounds
      }
    }
    setSaving(true);
    const savedOk = await updateUser({
      name: name.trim() || user.name,
      age: myAgeNum ?? user.age,
      city: city.trim() || user.city,
      pronouns: pronouns.trim(),
      bio,
      interestedIn,
      isPaused,
      hideFromExplore,
      showLastOnline,
      readReceipts,
      onlyICanSendFirstMessage,
      requireNoteWithRequest,
      dailyRequestLimit: Number(dailyRequestLimit),
      blockPhoneNumbers,
      strictNoHumanVibeCheck,
      allowSparkSuggestions,
      profileAvatarPublic,
      hideCityFromPublic,
      showInterestedInPublic,
      preferences: {
        ...user.preferences,
        ageRange: [Number(minAge), Math.max(Number(minAge), Number(maxAge))],
        lookingFor,
        blindModeStrictness: strictness,
        maxDistanceKm: Number(maxDistance),
      },
      notifications,
    });
    setSaving(false);
    if (savedOk === false) {
      setSaveError('Could not save changes. Check your connection and try again.');
      return;
    }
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
      if (auth?.currentUser && googleProvider) {
        await reauthenticateWithPopup(auth.currentUser, googleProvider);
      }
      await deleteAccount();
      setDeleteDone(true);
    } catch (err) {
      setDeleteError(err?.message || 'Could not delete account. Please retry.');
    } finally {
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
            {user.isAdmin && (
              <>
                <Link
                  to="/admin"
                  className="px-2.5 py-1 rounded-full bg-[#0F172A] text-white hover:bg-[#1E293B] text-[11px] font-semibold leading-tight"
                >
                  Admin Panel
                </Link>
                <Link
                  to="/onboarding"
                  className="px-2.5 py-1 rounded-full bg-[#DBEAFE] text-[#1D4ED8] hover:bg-[#BFDBFE] text-[11px] font-semibold leading-tight"
                >
                  Open Onboarding
                </Link>
              </>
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
                <label htmlFor="set-name" className="block text-sm font-medium mb-1">
                  Nickname (Permanent)
                </label>
                <input
                  id="set-name"
                  type="text"
                  disabled={user.onboardingComplete && !user.isAdmin}
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-lg bg-[#F1F5F9] border border-[#E2E8F0] text-[#64748B] min-h-[44px] disabled:cursor-not-allowed"
                />
              </div>
              <div>
                <label htmlFor="set-email" className="block text-sm font-medium mb-1">Google Account (Private)</label>
                <input id="set-email" type="email" disabled value={user.email || 'Signed in via Google'} className="w-full px-3.5 py-2.5 rounded-lg bg-[#F1F5F9] border border-[#E2E8F0] text-[#64748B] min-h-[44px]" />
              </div>
            </div>

            <div className="grid sm:grid-cols-3 gap-4">
              <div>
                <label htmlFor="set-age" className="block text-sm font-medium mb-1">Age (Permanent)</label>
                <input id="set-age" type="text" disabled value={user.age || '—'} className="w-full px-3.5 py-2.5 rounded-lg bg-[#F1F5F9] border border-[#E2E8F0] text-[#64748B] min-h-[44px]" />
              </div>
              <div>
                <label htmlFor="set-city" className="block text-sm font-medium mb-1">City (Permanent)</label>
                <input
                  id="set-city"
                  type="text"
                  disabled={user.onboardingComplete && !user.isAdmin}
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-lg bg-[#F1F5F9] border border-[#E2E8F0] text-[#64748B] min-h-[44px] disabled:cursor-not-allowed"
                />
              </div>
              <div>
                <label htmlFor="set-pronouns" className="block text-sm font-medium mb-1">Pronouns</label>
                <input id="set-pronouns" type="text" value={pronouns} onChange={(e) => setPronouns(e.target.value)} className="w-full px-3.5 py-2.5 rounded-lg bg-[#F8FAFC] border border-[#E2E8F0] min-h-[44px]" />
              </div>
            </div>

            <div className="grid sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="set-my-age" className="block text-sm font-medium mb-1">My Age (18–35)</label>
                <input id="set-my-age" type="number" min="18" max="35" value={myAge} onChange={(e) => setMyAge(e.target.value)} placeholder="25" className="w-full px-3.5 py-2.5 rounded-lg bg-[#F8FAFC] border border-[#E2E8F0] min-h-[44px]" />
              </div>
              <div className="flex items-end pb-1">
                <Link to="/profile?edit=about" className="text-sm font-semibold text-[#1D4ED8] hover:underline min-h-[44px] inline-flex items-center">
                  Edit all About details on your Profile →
                </Link>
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
                <label htmlFor="set-min-age" className="block text-sm font-medium mb-1">Min Age (18+)</label>
                <input id="set-min-age" type="number" min="18" max="35" value={minAge} onChange={(e) => setMinAge(e.target.value)} className="w-full px-3.5 py-2.5 rounded-lg bg-[#F8FAFC] border border-[#E2E8F0] min-h-[44px]" />
              </div>
              <div>
                <label htmlFor="set-max-age" className="block text-sm font-medium mb-1">Max Age (35 max)</label>
                <input id="set-max-age" type="number" min="18" max="35" value={maxAge} onChange={(e) => setMaxAge(e.target.value)} className="w-full px-3.5 py-2.5 rounded-lg bg-[#F8FAFC] border border-[#E2E8F0] min-h-[44px]" />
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

            <p className="text-xs text-[#475569] bg-[#F8FAFC] border border-[#E2E8F0] rounded-xl px-3.5 py-2.5">
              Abuse and harassment detection is always active on unblur to keep every conversation safe.
            </p>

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
              label="Automated no-human safety scan on Vibe Gallery"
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
              label="Pause discovery"
              description="Keep active chats open while pausing discovery."
            />

            <ToggleSwitch
              checked={onlyICanSendFirstMessage}
              onChange={(next) => {
                setOnlyICanSendFirstMessage(next);
                updateUser({ onlyICanSendFirstMessage: next });
              }}
              label="Only I can send the first message"
              description="New matches must wait for you to say hello first."
            />

            <ToggleSwitch
              checked={requireNoteWithRequest}
              onChange={(next) => {
                setRequireNoteWithRequest(next);
                updateUser({ requireNoteWithRequest: next });
              }}
              label="Require a note with requests"
              description="People must include a short intro note when sending you a request."
            />

            <div className="flex items-center justify-between gap-4 py-2.5 border-t border-[#E2E8F0]">
              <div>
                <span className="block text-sm font-medium text-[#0F172A]">Daily request limit</span>
                <span className="block text-xs text-[#64748B]">Max connection requests you can send per day.</span>
              </div>
              <select
                value={dailyRequestLimit}
                onChange={(e) => {
                  const val = Number(e.target.value);
                  setDailyRequestLimit(val);
                  updateUser({ dailyRequestLimit: val });
                }}
                className="px-3 py-1.5 rounded-lg bg-[#F8FAFC] border border-[#E2E8F0] text-sm"
              >
                <option value={5}>5 / day</option>
                <option value={10}>10 / day</option>
                <option value={20}>20 / day</option>
              </select>
            </div>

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
              checked={showInterestedInPublic}
              onChange={(next) => {
                setShowInterestedInPublic(next);
                updateUser({ showInterestedInPublic: next });
              }}
              label="Show 'Interested in' on my public profile"
              description="Off by default. Only shown to others if you turn this on."
            />

            <ToggleSwitch
              checked={showLastOnline}
              onChange={(next) => {
                setShowLastOnline(next);
                updateUser({ showLastOnline: next });
              }}
              label="Show online status"
              description="Off by default. Let matches see roughly when you were last active."
            />

            <ToggleSwitch
              checked={readReceipts}
              onChange={(next) => {
                setReadReceipts(next);
                updateUser({ readReceipts: next });
              }}
              label="Read receipts"
              description="Off by default. Show when you have read a message."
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
            <div className="flex flex-wrap items-center justify-between gap-2 pb-1">
              <div className="flex items-center gap-2 text-[#0F172A]">
                <Bell className="w-4 h-4" aria-hidden="true" />
                <h2 className="font-display text-2xl font-semibold">Notifications</h2>
              </div>
              {pushPerm !== 'unsupported' && (
                <button
                  type="button"
                  onClick={async () => {
                    const next = await enablePushNotifications();
                    setPushPerm(next);
                  }}
                  className={`px-3.5 py-1.5 rounded-full text-xs font-semibold ${
                    pushPerm === 'granted'
                      ? 'bg-[#DCFCE7] text-[#166534]'
                      : 'bg-[#0F172A] text-white hover:bg-[#1E293B]'
                  }`}
                >
                  {pushPerm === 'granted'
                    ? 'PWA Notifications Enabled'
                    : pushPerm === 'denied'
                      ? 'Notifications Blocked in Browser'
                      : 'Enable Mobile / PWA Notifications'}
                </button>
              )}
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
                disabled={saving}
                className="inline-flex items-center gap-2 px-6 py-2.5 rounded-full bg-[#0F172A] hover:bg-[#1E293B] text-white font-medium text-sm min-h-[44px] transition-colors disabled:opacity-60"
              >
                {saving && <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />}
                <span>{saving ? 'Saving…' : 'Save Changes'}</span>
              </button>
            </div>
          </div>
        </form>

        {/* Danger Zone: Permanent Account Deletion */}
        <section className="rounded-xl border border-red-200 bg-red-50/60 p-6 space-y-4">
          <div className="flex items-start gap-3">
            <AlertTriangle className="w-5 h-5 text-red-600 flex-shrink-0 mt-0.5" aria-hidden="true" />
            <div className="space-y-1.5">
              <h2 className="font-display text-xl font-semibold text-red-950">Permanently Delete Account</h2>
              <p className="text-xs text-red-900 leading-relaxed">
                Deleting your account permanently removes your Supabase original &amp; blurred photos, profile, public profile, verification, likes, blocks, connections, chats, reveals, consents, waiting-room messages, feedback, and Firebase Auth account.
              </p>
              <p className="text-xs font-semibold text-red-950">
                Only safety reports made against your account are retained for community safety.
              </p>
            </div>
          </div>

          {deleteDone ? (
            <div role="status" className="rounded-xl bg-white border border-emerald-200 p-4 space-y-2 text-xs text-[#166534]">
              <p className="font-semibold">Your account and all personal data have been permanently deleted and verified gone.</p>
              <p>Only safety reports made against your account (if any) are retained.</p>
              <button
                type="button"
                onClick={() => navigate('/')}
                className="px-4 py-2 rounded-full bg-[#0F172A] text-white font-semibold"
              >
                Return to Home
              </button>
            </div>
          ) : !showDeleteConfirm ? (
            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() => setShowDeleteConfirm(true)}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-full border border-red-300 bg-white hover:bg-red-100 text-red-700 text-xs font-semibold min-h-[42px]"
              >
                <Trash2 className="w-4 h-4" aria-hidden="true" />
                <span>Delete my account permanently</span>
              </button>
              <Link
                to="/delete-account"
                className="text-xs font-medium text-red-800 underline"
              >
                Open guided exit flow
              </Link>
            </div>
          ) : (
            <div className="space-y-3 bg-white border border-red-200 rounded-xl p-4">
              <label htmlFor="delete-confirm-input" className="block text-xs font-semibold text-[#0F172A]">
                Type DELETE to confirm, then sign in with Google again:
              </label>
              <input
                id="delete-confirm-input"
                type="text"
                value={deleteText}
                onChange={(e) => {
                  setDeleteText(e.target.value);
                  if (deleteError) setDeleteError('');
                }}
                placeholder="Type DELETE"
                className="w-full px-3.5 py-2 rounded-lg bg-[#F8FAFC] border border-[#E2E8F0] text-sm"
              />
              {deleteError && (
                <p role="alert" className="text-xs text-red-700 font-medium">
                  {deleteError}
                </p>
              )}
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  disabled={deleting}
                  onClick={handleDeleteAccount}
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-red-600 hover:bg-red-700 disabled:opacity-60 text-white text-xs font-semibold min-h-[40px]"
                >
                  {deleting && <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />}
                  <span>{deleting ? 'Deleting & verifying...' : 'Sign in again & Delete Account'}</span>
                </button>
                <button
                  type="button"
                  disabled={deleting}
                  onClick={() => {
                    setShowDeleteConfirm(false);
                    setDeleteError('');
                  }}
                  className="px-4 py-2 rounded-full border border-[#E2E8F0] text-xs font-medium text-[#475569]"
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
