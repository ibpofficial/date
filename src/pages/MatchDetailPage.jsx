import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
  ArrowLeft,
  Lock,
  ShieldCheck,
  MessageSquare,
  Clock,
  UserPlus,
  Check,
  Ban,
  Sparkles,
  Heart,
  Compass,
  BatteryCharging,
  User,
  Flower2,
} from 'lucide-react';
import { get, ref } from 'firebase/database';
import { auth, db } from '../firebase';
import { useApp, getPairKey } from '../context/AppContext';
import { formatProfileSections } from '../utils/profileFormatters';
import { buildAvatarUrl } from '../components/ProfileAvatarPicker';
import InteractiveSituationsSection from '../components/InteractiveSituationsSection';

export default function MatchDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const {
    user,
    publicProfiles,
    discoverableProfiles,
    blockedIds,
    connectionsMap,
    sendConnectionRequest,
    acceptConnection,
    unmatchConnection,
    blockUser,
  } = useApp();

  // Discoverable first; fall back to any non-blocked public profile so a
  // preferences change cannot lock you out of someone you already connected with.
  const profile =
    discoverableProfiles.find((p) => p.uid === id) ||
    publicProfiles.find((p) => p.uid === id && !blockedIds.includes(p.uid));

  const [activeTab, setActiveTab] = useState('about');
  const [blurredUrls, setBlurredUrls] = useState([]);
  const [requestNote, setRequestNote] = useState('');
  const [connectError, setConnectError] = useState('');
  const noteInputRef = useRef(null);

  useEffect(() => {
    if (!profile?.uid) return undefined;
    let active = true;
    const loadBlurred = async () => {
      const photoIds = profile.photoIds || [];
      let urls = [];
      if (photoIds.length && auth?.currentUser) {
        try {
          const token = await auth.currentUser.getIdToken();
          const res = await fetch('/api/photos/blurred', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
            body: JSON.stringify({ targetUid: profile.uid, photoIds }),
          });
          if (res.ok) {
            const data = await res.json();
            urls = photoIds.map((pid) => data?.urlsByPhotoId?.[pid]).filter(Boolean);
          }
        } catch {
          // Fall back to RTDB
        }
      }
      if (urls.length === 0 && db) {
        try {
          const snap = await get(ref(db, `blurredPhotos/${profile.uid}`));
          if (snap.exists()) {
            const val = snap.val() || {};
            urls = Object.values(val).filter(Boolean);
          }
        } catch {
          // Ignore RTDB fallback error
        }
      }
      if (active) setBlurredUrls(urls);
    };
    loadBlurred();
    return () => {
      active = false;
    };
  }, [profile?.uid, profile?.photoIds]);

  if (!profile) {
    return (
      <div className="min-h-screen bg-[#F8FAFC] text-[#0F172A] flex flex-col items-center justify-center p-6 space-y-4">
        <h1 className="font-display text-3xl font-semibold">Profile not found</h1>
        <Link to="/dashboard" className="text-sm font-medium text-[#1D4ED8] underline">
          Back to Discover
        </Link>
      </div>
    );
  }

  const pairKey = getPairKey(user.id, profile.uid);
  const conn = connectionsMap[pairKey];
  const isMatched = conn?.status === 'accepted';
  const hidden = profile.hiddenSections || {};
  const sections = formatProfileSections(profile);
  const viewerSections = formatProfileSections(user);

  const handleBlock = async () => {
    await blockUser(profile.uid);
    navigate('/dashboard');
  };

  const handleAskAbout = (promptText) => {
    if (conn?.status === 'accepted') {
      navigate(`/chat/${pairKey}?draft=${encodeURIComponent(promptText)}`);
      return;
    }
    setRequestNote(promptText.slice(0, 240));
    noteInputRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    setTimeout(() => noteInputRef.current?.focus(), 250);
  };

  const isPresent = (val) =>
    Boolean(val && val !== 'Not specified' && val !== '—');

  const aboutChips = [
    isPresent(sections.about.gender) ? sections.about.gender : null,
    isPresent(sections.about.age) ? `${sections.about.age} yrs` : null,
    isPresent(sections.about.city) ? sections.about.city : null,
    isPresent(sections.about.pronouns) ? sections.about.pronouns : null,
    isPresent(sections.about.height) ? sections.about.height : null,
    isPresent(sections.about.build) ? sections.about.build : null,
    isPresent(sections.about.style) ? sections.about.style : null,
  ].filter(Boolean);

  const sharedInterests = sections.vibe.interests.filter((i) =>
    viewerSections.vibe.interests.includes(i)
  );
  const sharedGreenFlags = sections.vibe.greenFlags.filter((g) =>
    viewerSections.vibe.greenFlags.includes(g)
  );

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-[#0F172A] flex flex-col">
      <header className="sticky top-0 z-30 border-b border-[#E2E8F0] bg-white/95 backdrop-blur-sm">
        <div className="max-w-6xl mx-auto px-4 sm:px-8 h-16 flex items-center justify-between gap-3">
          <Link
            to="/dashboard"
            className="inline-flex items-center gap-2 text-sm font-medium text-[#475569] hover:text-[#0F172A] min-h-[44px]"
          >
            <ArrowLeft className="w-4 h-4" aria-hidden="true" />
            <span>Back to Discover</span>
          </Link>

          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#F1F5F9] text-[#475569] text-xs font-medium">
            <Clock className="w-3.5 h-3.5" aria-hidden="true" />
            Last online {profile.lastActive || 'recently'}
          </span>
        </div>
      </header>

      <div
        className={`relative w-full h-48 sm:h-60 border-b flex items-center justify-center overflow-hidden ${
          isMatched
            ? 'bg-gradient-to-br from-rose-50 via-amber-50/40 to-emerald-50 border-b-2 border-emerald-300'
            : 'bg-gradient-to-br from-slate-100 via-rose-50/40 to-sky-50/60 border-[#E2E8F0]'
        }`}
      >
        {/* Soft floral & sparkle backdrop */}
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden select-none">
          <span className="absolute top-4 left-6 text-2xl opacity-75 rotate-[-12deg]">🌸</span>
          <span className="absolute top-10 left-[22%] text-lg opacity-55 rotate-[15deg] hidden sm:inline">🌼</span>
          <span className="absolute bottom-5 left-8 text-xl opacity-70 rotate-[8deg]">🌷</span>
          <span className="absolute bottom-4 left-[28%] text-base opacity-50 hidden sm:inline">🪷</span>
          <span className="absolute top-12 right-[22%] text-lg opacity-55 rotate-[-10deg] hidden sm:inline">🌺</span>
          <span className="absolute bottom-5 right-8 text-2xl opacity-75 rotate-[12deg]">🌺</span>
          <span className="absolute bottom-12 right-[14%] text-base opacity-60">✨</span>
        </div>

        {blurredUrls.length > 0 ? (
          <div className="w-full h-full grid grid-cols-3 gap-1">
            {blurredUrls.slice(0, 3).map((url, idx) => (
              <img
                key={idx}
                src={url}
                alt={`Blurred photo ${idx + 1}`}
                className={`w-full h-full object-cover ${blurredUrls.length === 1 ? 'col-span-3' : blurredUrls.length === 2 && idx === 0 ? 'col-span-2' : ''}`}
              />
            ))}
          </div>
        ) : (
          <div className="relative z-10 flex items-center justify-center gap-3 sm:gap-5 px-4">
            <img
              src={buildAvatarUrl('lorelei', `${profile.uid || profile.codename}-a`)}
              alt=""
              aria-hidden="true"
              className="w-12 h-12 sm:w-14 sm:h-14 rounded-full object-cover border-2 border-white/90 bg-rose-50 shadow-sm opacity-85 -rotate-6"
            />
            <div className="relative">
              <img
                src={profile.profileAvatar || profile.selectedAvatar || buildAvatarUrl('adventurer', profile.uid || 'unblur')}
                alt={sections.about.nickname}
                className={`w-24 h-24 sm:w-28 sm:h-28 rounded-full object-cover border-4 bg-white shadow-lg ${
                  isMatched ? 'border-emerald-400 ring-4 ring-rose-200/80' : 'border-white ring-4 ring-rose-100/70'
                }`}
              />
              <span
                aria-hidden="true"
                className="absolute -bottom-1 -right-1 w-7 h-7 rounded-full bg-white border border-rose-200 shadow-sm flex items-center justify-center text-sm"
              >
                {isMatched ? '🌸' : '🌷'}
              </span>
            </div>
            <img
              src={buildAvatarUrl('notionists', `${profile.uid || profile.codename}-b`)}
              alt=""
              aria-hidden="true"
              className="w-12 h-12 sm:w-14 sm:h-14 rounded-full object-cover border-2 border-white/90 bg-emerald-50 shadow-sm opacity-85 rotate-6"
            />
          </div>
        )}
        <div className="absolute top-3 right-3 sm:right-6 z-10 px-2.5 py-1 rounded-full bg-white/95 border border-[#E2E8F0] text-[11px] font-medium text-[#0F172A] flex items-center gap-1.5 shadow-sm">
          <Lock className="w-3 h-3 text-[#475569]" aria-hidden="true" />
          <span>Photos Hidden Until Timed Access</span>
        </div>
      </div>

      <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-8 py-6 sm:py-8 pb-28 md:pb-10 space-y-6">
        <div
          className={`flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 ${
            isMatched
              ? 'relative overflow-hidden rounded-2xl border border-emerald-300 ring-2 ring-rose-100 bg-gradient-to-br from-emerald-50/40 via-white to-rose-50/50 p-4 sm:p-5'
              : 'border-b border-[#E2E8F0]'
          }`}
        >
          {isMatched && (
            <>
              <span aria-hidden="true" className="absolute top-2 right-2.5 text-base opacity-80 select-none">🌸</span>
              <span aria-hidden="true" className="absolute bottom-2 right-3 text-sm opacity-70 select-none">🌷</span>
            </>
          )}
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center gap-2">
              <span className="px-2.5 py-0.5 rounded-full bg-[#EFF6FF] text-[#1D4ED8] text-xs font-semibold">
                {profile.psychologyProfile?.archetype || 'unblur Member'}
              </span>
              {sections.about.gender !== 'Not specified' && (
                <span className="px-2.5 py-0.5 rounded-full bg-white border border-[#E2E8F0] text-[#475569] text-xs font-medium">
                  {sections.about.gender}
                </span>
              )}
            </div>
            <h1 className="font-display text-3xl sm:text-5xl font-semibold text-[#0F172A]">
              {sections.about.nickname}, {sections.about.age}
            </h1>
            <p className="text-sm text-[#475569]">
              {sections.about.city} · {sections.about.pronouns}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {!conn && (
              <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
                <input
                  ref={noteInputRef}
                  type="text"
                  value={requestNote}
                  onChange={(e) => {
                    setRequestNote(e.target.value);
                    if (connectError) setConnectError('');
                  }}
                  placeholder={profile.requireNoteWithRequest ? 'Add a required intro note...' : 'Optional intro note...'}
                  maxLength={240}
                  className="px-3.5 py-2 rounded-full bg-white border border-[#E2E8F0] text-sm min-h-[44px]"
                />
                <button
                  type="button"
                  onClick={async () => {
                    setConnectError('');
                    try {
                      await sendConnectionRequest(profile, requestNote);
                    } catch (err) {
                      setConnectError(err?.message || 'Could not send request.');
                    }
                  }}
                  className="px-6 py-2.5 rounded-full bg-[#0F172A] hover:bg-[#1E293B] text-white text-sm font-medium min-h-[44px] inline-flex items-center justify-center gap-2"
                >
                  <UserPlus className="w-4 h-4" aria-hidden="true" />
                  <span>Connect</span>
                </button>
              </div>
            )}

            {conn?.status === 'pending' && conn.fromUid === user.id && (
              <span className="px-5 py-2.5 rounded-full bg-[#F1F5F9] text-[#475569] text-sm font-medium min-h-[44px] inline-flex items-center">
                Request Sent
              </span>
            )}

            {conn?.status === 'pending' && conn.toUid === user.id && (
              <>
                <button
                  type="button"
                  onClick={() => acceptConnection(pairKey)}
                  className="px-5 py-2.5 rounded-full bg-[#0F172A] hover:bg-[#1E293B] text-white text-sm font-medium min-h-[44px] inline-flex items-center gap-2"
                >
                  <Check className="w-4 h-4" aria-hidden="true" />
                  <span>Accept Request</span>
                </button>
                <button
                  type="button"
                  onClick={() => unmatchConnection(pairKey)}
                  className="px-4 py-2.5 rounded-full border border-[#E2E8F0] bg-white hover:bg-[#F1F5F9] text-sm font-medium text-[#475569] min-h-[44px]"
                >
                  Decline
                </button>
              </>
            )}

            {conn?.status === 'accepted' && (
              <Link
                to={`/chat/${pairKey}`}
                className="px-6 py-2.5 rounded-full bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-semibold min-h-[44px] inline-flex items-center gap-2 shadow-md shadow-emerald-600/20"
              >
                <Flower2 className="w-4 h-4" aria-hidden="true" />
                <span>Open DM 🌸</span>
              </Link>
            )}

            <button
              type="button"
              onClick={handleBlock}
              className="px-4 py-2.5 rounded-full border border-[#E2E8F0] bg-white hover:bg-red-50 hover:text-red-700 text-sm font-medium text-[#475569] min-h-[44px] inline-flex items-center gap-1.5"
            >
              <Ban className="w-4 h-4" aria-hidden="true" />
              <span>Block</span>
            </button>
          </div>
          {connectError && (
            <p role="alert" className="text-xs text-red-700 bg-red-50 border border-red-200 rounded-lg px-3 py-2">
              {connectError}
            </p>
          )}
        </div>

        {/* 5 Interactive Section Tabs */}
        <div className="flex items-center gap-2 overflow-x-auto pb-1">
          {[
            { id: 'about', label: 'About', icon: User },
            { id: 'interests', label: 'Interests', icon: Sparkles },
            { id: 'personality', label: 'Personality', icon: BatteryCharging },
            { id: 'situations', label: 'Situations', icon: Compass },
            { id: 'compatibility', label: 'Compatibility', icon: Heart },
          ].map(({ id: tabId, label, icon: Icon }) => {
            const active = activeTab === tabId;
            return (
              <button
                key={tabId}
                type="button"
                onClick={() => setActiveTab(tabId)}
                className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-xs font-semibold whitespace-nowrap transition-all min-h-[38px] ${
                  active
                    ? 'bg-[#0F172A] text-white shadow-xs'
                    : 'bg-white border border-[#E2E8F0] text-[#475569] hover:text-[#0F172A]'
                }`}
              >
                <Icon className="w-3.5 h-3.5" aria-hidden="true" />
                <span>{label}</span>
              </button>
            );
          })}
        </div>

        <AnimatePresence mode="wait">
          <motion.div
            key={activeTab}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.2 }}
            className="space-y-6"
          >
            {/* Tab 1: About (Identity & Basics) */}
            {!hidden.about && activeTab === 'about' && (
              <section className="space-y-5">
                <div className="rounded-2xl border border-[#E2E8F0] bg-gradient-to-br from-rose-50/60 via-white to-sky-50/60 p-5 sm:p-6 space-y-4">
                  <div className="flex items-center justify-between gap-2">
                    <h2 className="font-display text-2xl font-semibold text-[#0F172A]">Identity &amp; Basics ✨</h2>
                    {isMatched && (
                      <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-emerald-100 text-emerald-800 text-xs font-semibold">
                        <Flower2 className="w-3.5 h-3.5" aria-hidden="true" />
                        Matched
                      </span>
                    )}
                  </div>

                  {aboutChips.length > 0 && (
                    <div className="flex flex-wrap gap-2">
                      {aboutChips.map((chip) => (
                        <span
                          key={chip}
                          className="px-3.5 py-1.5 rounded-full bg-white/95 border border-[#E2E8F0] text-xs font-semibold text-[#0F172A] shadow-2xs"
                        >
                          {chip}
                        </span>
                      ))}
                    </div>
                  )}
                </div>

                <div className="grid sm:grid-cols-2 gap-4">
                  {[
                    { title: 'Bio', emoji: '💭', tint: 'border-rose-200 bg-rose-50/25', text: sections.about.bio },
                    { title: 'What They Like', emoji: '💖', tint: 'border-pink-200 bg-pink-50/25', text: profile.likesSummary },
                    { title: 'Describe Yourself', emoji: '✨', tint: 'border-amber-200 bg-amber-50/25', text: sections.about.describeYourself },
                    { title: 'Their Perfect Day', emoji: '☀️', tint: 'border-sky-200 bg-sky-50/25', text: sections.about.perfectDay },
                    { title: "What They're Looking For", emoji: '🧭', tint: 'border-emerald-200 bg-emerald-50/25', text: sections.about.lookingForNote },
                    { title: 'Look Description', emoji: '🪞', tint: 'border-violet-200 bg-violet-50/25', text: sections.about.lookDescription },
                  ]
                    .filter((item) => Boolean(item.text))
                    .map((item) => (
                      <div key={item.title} className={`border rounded-2xl p-5 space-y-2.5 ${item.tint}`}>
                        <div className="flex items-center justify-between gap-2">
                          <p className="text-xs font-semibold uppercase tracking-wider text-[#475569]">
                            {item.emoji} {item.title}
                          </p>
                          <button
                            type="button"
                            onClick={() => handleAskAbout(`I loved what you wrote under ${item.title} — tell me more!`)}
                            className="px-3 py-1 rounded-full bg-white border border-[#E2E8F0] hover:bg-[#0F172A] hover:text-white text-[11px] font-semibold text-[#0F172A] transition-colors"
                          >
                            Ask about this
                          </button>
                        </div>
                        <p className="text-sm text-[#0F172A] leading-relaxed">{item.text}</p>
                      </div>
                    ))}
                </div>

                {Array.isArray(profile.vibeImages) && profile.vibeImages.length > 0 && (
                  <div className="space-y-2.5">
                    <p className="text-xs font-semibold uppercase tracking-wider text-[#64748B]">
                      Their World (No-Human Vibe Gallery)
                    </p>
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                      {profile.vibeImages.map((img, idx) => (
                        <div key={img.id || idx} className="aspect-square rounded-xl overflow-hidden border border-[#E2E8F0] bg-white">
                          <img src={img.dataUrl} alt={`Vibe ${idx + 1}`} className="w-full h-full object-cover" />
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {(() => {
                  const aboutDetails = [
                    ...(profile.interestedIn && isPresent(sections.about.interestedIn)
                      ? [{ label: '💕 Interested In', value: sections.about.interestedIn }]
                      : []),
                    ...(isPresent(sections.about.lookingFor)
                      ? [{ label: '🎯 Looking For', value: sections.about.lookingFor }]
                      : []),
                    ...(isPresent(sections.about.religion)
                      ? [{ label: '🙏 Religion', value: sections.about.religion }]
                      : []),
                    ...(isPresent(sections.about.pets)
                      ? [{ label: '🐾 Pets', value: sections.about.pets }]
                      : []),
                    ...(isPresent(sections.about.gym)
                      ? [{ label: '💪 Gym & Fitness', value: sections.about.gym }]
                      : []),
                    ...(isPresent(sections.about.introvertExtrovert)
                      ? [{ label: '⚡ Social Energy', value: sections.about.introvertExtrovert }]
                      : []),
                    ...(isPresent(sections.about.diet)
                      ? [{ label: '🥗 Diet', value: sections.about.diet }]
                      : []),
                    ...(isPresent(sections.about.sleepSchedule)
                      ? [{ label: '🌙 Sleep Rhythm', value: sections.about.sleepSchedule }]
                      : []),
                    ...(isPresent(sections.about.education)
                      ? [{ label: '🎓 Education', value: sections.about.education }]
                      : []),
                    ...(isPresent(sections.about.languages)
                      ? [{ label: '🗣️ Languages', value: sections.about.languages }]
                      : []),
                  ];
                  if (aboutDetails.length === 0) return null;
                  return (
                    <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
                      {aboutDetails.map((item) => (
                        <div key={item.label} className="bg-white border border-[#E2E8F0] rounded-xl p-4 hover:border-slate-300 transition-colors">
                          <p className="text-xs text-[#64748B]">{item.label}</p>
                          <p className="text-sm font-semibold text-[#0F172A] mt-0.5">{item.value}</p>
                        </div>
                      ))}
                    </div>
                  );
                })()}
              </section>
            )}

            {/* Tab 2: Interests */}
            {!hidden.vibe && activeTab === 'interests' && (
              <section className="space-y-4">
                <h2 className="font-display text-2xl font-semibold text-[#0F172A]">Interests</h2>
                {sections.vibe.interests.length > 0 ? (
                  <div className="bg-white border border-[#E2E8F0] rounded-2xl p-5 space-y-3">
                    <div className="flex flex-wrap gap-2">
                      {sections.vibe.interests.map((interest) => {
                        const isShared = sharedInterests.includes(interest);
                        return (
                          <button
                            key={interest}
                            type="button"
                            onClick={() => handleAskAbout(`I saw we're into "${interest}" — what got you into it?`)}
                            className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-semibold border transition-colors ${
                              isShared
                                ? 'bg-rose-50 border-rose-300 text-rose-800 hover:bg-rose-100'
                                : 'bg-[#F8FAFC] border-[#E2E8F0] text-[#0F172A] hover:bg-[#F1F5F9]'
                            }`}
                          >
                            <span>{interest}</span>
                            {isShared && (
                              <span className="px-1.5 py-0.5 rounded-full bg-rose-600 text-white text-[10px]">
                                You both like
                              </span>
                            )}
                          </button>
                        );
                      })}
                    </div>
                    <p className="text-[11px] text-[#64748B]">Tap any interest to ask about it.</p>
                  </div>
                ) : (
                  <p className="text-sm text-[#64748B] bg-white border border-[#E2E8F0] rounded-2xl p-5">
                    No interests listed yet.
                  </p>
                )}

                {sections.vibe.thisOrThat.length > 0 && (
                  <div className="bg-white border border-[#E2E8F0] rounded-2xl p-5 space-y-2.5">
                    <p className="text-xs font-semibold uppercase tracking-wider text-[#64748B]">This or That</p>
                    <div className="flex flex-wrap gap-2">
                      {sections.vibe.thisOrThat.map((t) => (
                        <button
                          key={t}
                          type="button"
                          onClick={() => handleAskAbout(`I noticed you picked "${t}" — tell me more!`)}
                          className="px-3 py-1.5 rounded-full bg-[#DBEAFE] text-[#1D4ED8] text-xs font-semibold hover:bg-blue-200"
                        >
                          {t}
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {sections.vibe.greenFlags.length > 0 && (
                  <div className="bg-white border border-[#E2E8F0] rounded-2xl p-5 space-y-2.5">
                    <p className="text-xs font-semibold uppercase tracking-wider text-[#64748B]">Green Flags They Notice</p>
                    <div className="flex flex-wrap gap-2">
                      {sections.vibe.greenFlags.map((g) => (
                        <span key={g} className="px-3 py-1.5 rounded-full bg-[#DCFCE7] text-[#166534] text-xs font-medium">{g}</span>
                      ))}
                    </div>
                  </div>
                )}
              </section>
            )}

            {/* Tab 3: Personality */}
            {!hidden.emotional && activeTab === 'personality' && (
              <section className="space-y-4">
                <h2 className="font-display text-2xl font-semibold text-[#0F172A]">Personality</h2>

                <div className="grid sm:grid-cols-2 gap-4">
                  {sections.vibe.socialBatteryNum !== null && (
                    <div className="bg-white border border-[#E2E8F0] rounded-2xl p-5 space-y-3">
                      <div className="flex items-center justify-between">
                        <p className="text-xs font-semibold uppercase tracking-wider text-[#64748B]">Social Battery Meter</p>
                        <span className="text-sm font-bold text-[#0F172A]">{sections.vibe.socialBattery}</span>
                      </div>
                      <div className="h-3 w-full bg-[#F1F5F9] rounded-full overflow-hidden">
                        <div
                          className="h-full bg-gradient-to-r from-[#3B82F6] to-[#E11D48] rounded-full transition-all"
                          style={{ width: `${sections.vibe.socialBatteryNum}%` }}
                        />
                      </div>
                      <div className="flex justify-between text-[11px] text-[#64748B]">
                        <span>Quiet Recharge</span>
                        <span>High Social Energy</span>
                      </div>
                    </div>
                  )}

                  <div className="bg-white border border-[#E2E8F0] rounded-2xl p-5 flex items-center justify-between gap-4">
                    <div className="space-y-1">
                      <p className="text-xs font-semibold uppercase tracking-wider text-[#64748B]">Life Compass Chart</p>
                      <p className="text-sm font-semibold text-[#0F172A]">{sections.emotional.lifeCompass}</p>
                      <button
                        type="button"
                        onClick={() => handleAskAbout(`Your Life Compass says "${sections.emotional.lifeCompass}" — how does that show up in your week?`)}
                        className="mt-1 px-3 py-1 rounded-full bg-[#F8FAFC] border border-[#E2E8F0] hover:bg-[#0F172A] hover:text-white text-[11px] font-semibold text-[#0F172A] transition-colors"
                      >
                        Ask about this
                      </button>
                    </div>
                    <div className="relative w-24 h-24 rounded-xl bg-[#F8FAFC] border border-[#E2E8F0] flex-shrink-0">
                      <div className="absolute inset-x-0 top-1/2 h-px bg-[#CBD5E1]" />
                      <div className="absolute inset-y-0 left-1/2 w-px bg-[#CBD5E1]" />
                      <span
                        className="absolute w-3.5 h-3.5 rounded-full bg-[#E11D48] ring-4 ring-rose-200 -translate-x-1/2 -translate-y-1/2"
                        style={{
                          left: `${sections.emotional.lifeCompassCoords.x}%`,
                          top: `${sections.emotional.lifeCompassCoords.y}%`,
                        }}
                      />
                    </div>
                  </div>
                </div>

                <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
                  {[
                    { label: 'Friday 9:30 PM Scene', value: sections.vibe.fridayScene },
                    { label: 'Texting Rhythm', value: sections.vibe.textingRhythm },
                    { label: 'Humour Style', value: sections.vibe.humor },
                    { label: 'Emotional Reflex', value: sections.emotional.emotionalReflex },
                    { label: 'Trust Pace', value: sections.emotional.trustPace },
                  ]
                    .filter((item) => isPresent(item.value))
                    .map((item) => (
                      <div key={item.label} className="bg-white border border-[#E2E8F0] rounded-xl p-4 flex flex-col justify-between gap-2">
                        <div>
                          <p className="text-xs text-[#64748B]">{item.label}</p>
                          <p className="text-sm font-semibold text-[#0F172A] mt-0.5">{item.value}</p>
                        </div>
                        <button
                          type="button"
                          onClick={() => handleAskAbout(`Curious about your "${item.label}" (${item.value}) — tell me more!`)}
                          className="self-start px-2.5 py-1 rounded-full bg-[#F8FAFC] border border-[#E2E8F0] hover:bg-[#0F172A] hover:text-white text-[11px] font-semibold text-[#0F172A] transition-colors"
                        >
                          Ask about this
                        </button>
                      </div>
                    ))}
                </div>

                {sections.emotional.affection.length > 0 && (
                  <div className="bg-white border border-[#E2E8F0] rounded-xl p-4 space-y-2">
                    <p className="text-xs font-semibold uppercase tracking-wider text-[#64748B]">Affection Style</p>
                    <div className="flex flex-wrap gap-2">
                      {sections.emotional.affection.map((a) => (
                        <span key={a} className="px-3 py-1 rounded-full bg-[#DCFCE7] text-[#166534] text-xs font-medium">{a}</span>
                      ))}
                    </div>
                  </div>
                )}
              </section>
            )}

            {/* Tab 4: Situations */}
            {!hidden.situations && activeTab === 'situations' && (
              <InteractiveSituationsSection
                situations={sections.situations}
                viewerSituations={viewerSections.situations}
                onAskAbout={handleAskAbout}
              />
            )}

            {/* Tab 5: Compatibility */}
            {activeTab === 'compatibility' && (
              <section className="space-y-4">
                <h2 className="font-display text-2xl font-semibold text-[#0F172A]">Compatibility</h2>
                <div className="grid sm:grid-cols-2 gap-4">
                  <div className="bg-white border border-[#E2E8F0] rounded-2xl p-5 space-y-2">
                    <p className="text-xs font-semibold uppercase tracking-wider text-[#64748B]">
                      You Both Like ({sharedInterests.length})
                    </p>
                    {sharedInterests.length > 0 ? (
                      <div className="flex flex-wrap gap-2">
                        {sharedInterests.map((i) => (
                          <span key={i} className="px-3 py-1 rounded-full bg-rose-50 border border-rose-200 text-rose-800 text-xs font-semibold">
                            {i}
                          </span>
                        ))}
                      </div>
                    ) : (
                      <p className="text-xs text-[#64748B]">Different interests — plenty to learn from each other.</p>
                    )}
                  </div>

                  <div className="bg-white border border-[#E2E8F0] rounded-2xl p-5 space-y-2">
                    <p className="text-xs font-semibold uppercase tracking-wider text-[#64748B]">
                      Shared Green Flags ({sharedGreenFlags.length})
                    </p>
                    {sharedGreenFlags.length > 0 ? (
                      <div className="flex flex-wrap gap-2">
                        {sharedGreenFlags.map((g) => (
                          <span key={g} className="px-3 py-1 rounded-full bg-[#DCFCE7] text-[#166534] text-xs font-semibold">
                            {g}
                          </span>
                        ))}
                      </div>
                    ) : (
                      <p className="text-xs text-[#64748B]">Compare green flags in their Interests tab.</p>
                    )}
                  </div>
                </div>

                {sections.emotional.dealbreakers.length > 0 && (
                  <div className="bg-white border border-[#E2E8F0] rounded-2xl p-5 space-y-2.5">
                    <p className="text-xs font-semibold uppercase tracking-wider text-[#64748B]">Boundaries &amp; Dealbreakers</p>
                    <div className="grid sm:grid-cols-2 gap-2">
                      {sections.emotional.dealbreakers.map((d) => (
                        <div key={d.prompt} className="flex items-center justify-between gap-2 px-3.5 py-2.5 rounded-xl bg-[#F8FAFC] border border-[#E2E8F0] text-xs">
                          <span className="text-[#0F172A] font-medium">{d.prompt}</span>
                          <span className="font-semibold text-[#475569] flex-shrink-0">{d.verdict}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </section>
            )}
          </motion.div>
        </AnimatePresence>

        <div className="flex items-center gap-2 text-xs text-[#64748B] pt-4 border-t border-[#E2E8F0]">
          <ShieldCheck className="w-4 h-4 text-[#166534]" aria-hidden="true" />
          <span>Email, real name, original photos, ID/selfie, and exact location are never public.</span>
        </div>
      </main>

      {/* Fixed Bottom Connect Bar on Mobile */}
      <div className="fixed bottom-0 inset-x-0 z-30 md:hidden bg-white/95 backdrop-blur-md border-t border-[#E2E8F0] px-4 py-3 flex items-center justify-between gap-3">
        {!conn && (
          <button
            type="button"
            onClick={async () => {
              setConnectError('');
              try {
                await sendConnectionRequest(profile, requestNote);
              } catch (err) {
                setConnectError(err?.message || 'Could not send request.');
              }
            }}
            className="flex-1 py-2.5 rounded-full bg-[#0F172A] hover:bg-[#1E293B] text-white text-sm font-semibold min-h-[44px] inline-flex items-center justify-center gap-2"
          >
            <UserPlus className="w-4 h-4" aria-hidden="true" />
            <span>Connect</span>
          </button>
        )}
        {conn?.status === 'pending' && conn.fromUid === user.id && (
          <span className="flex-1 py-2.5 rounded-full bg-[#F1F5F9] text-[#475569] text-sm font-semibold text-center min-h-[44px] flex items-center justify-center">
            Request Sent
          </span>
        )}
        {conn?.status === 'pending' && conn.toUid === user.id && (
          <button
            type="button"
            onClick={() => acceptConnection(pairKey)}
            className="flex-1 py-2.5 rounded-full bg-[#0F172A] text-white text-sm font-semibold min-h-[44px] inline-flex items-center justify-center gap-2"
          >
            <Check className="w-4 h-4" aria-hidden="true" />
            <span>Accept Request</span>
          </button>
        )}
        {conn?.status === 'accepted' && (
          <Link
            to={`/chat/${pairKey}`}
            className="flex-1 py-2.5 rounded-full bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-semibold min-h-[44px] inline-flex items-center justify-center gap-2"
          >
            <Flower2 className="w-4 h-4" aria-hidden="true" />
            <span>Open DM 🌸</span>
          </Link>
        )}
      </div>
    </div>
  );
}
