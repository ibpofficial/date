import { useEffect, useState } from 'react';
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
} from 'lucide-react';
import { get, ref } from 'firebase/database';
import { auth, db } from '../firebase';
import { useApp, getPairKey } from '../context/AppContext';
import { formatProfileSections } from '../utils/profileFormatters';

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

  const [activeTab, setActiveTab] = useState('all');
  const [blurredUrls, setBlurredUrls] = useState([]);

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
  const hidden = profile.hiddenSections || {};
  const sections = formatProfileSections(profile);

  const handleBlock = async () => {
    await blockUser(profile.uid);
    navigate('/dashboard');
  };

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

      <div className="relative w-full h-56 sm:h-72 bg-[#E2E8F0] border-b border-[#E2E8F0] flex items-center justify-center overflow-hidden">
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
        ) : profile.profileAvatar ? (
          <img
            src={profile.profileAvatar}
            alt={sections.about.nickname}
            className="w-28 h-28 rounded-full object-cover border-4 border-white shadow-md"
          />
        ) : (
          <div className="w-20 h-20 rounded-full bg-white border border-[#E2E8F0] flex items-center justify-center text-[#475569]">
            <Lock className="w-8 h-8" aria-hidden="true" />
          </div>
        )}
        <div className="absolute top-4 right-4 sm:right-8 px-3 py-1.5 rounded-full bg-white/95 border border-[#E2E8F0] text-xs font-medium text-[#0F172A] flex items-center gap-1.5 shadow-sm">
          <Lock className="w-3.5 h-3.5 text-[#475569]" aria-hidden="true" />
          <span>Photos Hidden Until Mutual Reveal</span>
        </div>
      </div>

      <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-8 py-8 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-5 border-b border-[#E2E8F0] pb-6">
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
              <button
                type="button"
                onClick={() => sendConnectionRequest(profile)}
                className="px-6 py-2.5 rounded-full bg-[#0F172A] hover:bg-[#1E293B] text-white text-sm font-medium min-h-[44px] inline-flex items-center gap-2"
              >
                <UserPlus className="w-4 h-4" aria-hidden="true" />
                <span>Connect</span>
              </button>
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
                className="px-6 py-2.5 rounded-full bg-[#0F172A] hover:bg-[#1E293B] text-white text-sm font-medium min-h-[44px] inline-flex items-center gap-2"
              >
                <MessageSquare className="w-4 h-4" aria-hidden="true" />
                <span>Open DM</span>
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
        </div>

        {/* Interactive Section Tabs */}
        <div className="flex items-center gap-2 overflow-x-auto pb-1">
          {[
            { id: 'all', label: 'All Details', icon: Sparkles },
            { id: 'about', label: 'Identity & Looks', icon: User },
            { id: 'vibe', label: 'Vibe & Interests', icon: BatteryCharging },
            { id: 'situations', label: 'Situations', icon: Compass },
            { id: 'emotional', label: 'Emotional DNA', icon: Heart },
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
            className="space-y-8"
          >
            {/* About & Identity */}
            {!hidden.about && (activeTab === 'all' || activeTab === 'about') && (
              <section className="space-y-4">
                <h2 className="font-display text-2xl font-semibold text-[#0F172A]">Identity &amp; Basics</h2>
                {sections.about.bio && (
                  <p className="text-base text-[#0F172A] bg-white border border-[#E2E8F0] rounded-2xl p-5 leading-relaxed shadow-2xs">
                    &ldquo;{sections.about.bio}&rdquo;
                  </p>
                )}
                {profile.likesSummary && (
                  <div className="bg-white border border-[#E2E8F0] rounded-2xl p-5 space-y-1.5">
                    <p className="text-xs font-semibold uppercase tracking-wider text-[#64748B]">What They Like</p>
                    <p className="text-sm text-[#0F172A] leading-relaxed">{profile.likesSummary}</p>
                  </div>
                )}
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
                <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
                  {[
                    { label: 'Gender', value: sections.about.gender },
                    { label: 'Interested In', value: sections.about.interestedIn },
                    { label: 'Looking For', value: sections.about.lookingFor },
                    { label: 'City', value: sections.about.city },
                    { label: 'Height', value: sections.about.height },
                    { label: 'Build', value: sections.about.build },
                    { label: 'Style', value: sections.about.style },
                    { label: 'Look Description', value: sections.about.lookDescription || 'Not specified' },
                  ].map((item) => (
                    <div key={item.label} className="bg-white border border-[#E2E8F0] rounded-xl p-4 hover:border-slate-300 transition-colors">
                      <p className="text-xs text-[#64748B]">{item.label}</p>
                      <p className="text-sm font-semibold text-[#0F172A] mt-0.5">{item.value}</p>
                    </div>
                  ))}
                </div>
              </section>
            )}

            {/* Vibe & Interests */}
            {!hidden.vibe && (activeTab === 'all' || activeTab === 'vibe') && (
              <section className="space-y-4">
                <h2 className="font-display text-2xl font-semibold text-[#0F172A]">Vibe &amp; Interests</h2>
                <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3">
                  <div className="bg-white border border-[#E2E8F0] rounded-xl p-4">
                    <p className="text-xs text-[#64748B]">Friday 9:30 PM Scene</p>
                    <p className="text-sm font-semibold text-[#0F172A] mt-0.5">{sections.vibe.fridayScene}</p>
                  </div>
                  <div className="bg-white border border-[#E2E8F0] rounded-xl p-4 space-y-2">
                    <div className="flex items-center justify-between">
                      <p className="text-xs text-[#64748B]">Social Battery</p>
                      <p className="text-sm font-semibold text-[#0F172A]">{sections.vibe.socialBattery}</p>
                    </div>
                    {sections.vibe.socialBatteryNum !== null && (
                      <div className="h-2 w-full bg-[#F1F5F9] rounded-full overflow-hidden">
                        <div
                          className="h-full bg-gradient-to-r from-[#3B82F6] to-[#E11D48] rounded-full"
                          style={{ width: `${sections.vibe.socialBatteryNum}%` }}
                        />
                      </div>
                    )}
                  </div>
                  <div className="bg-white border border-[#E2E8F0] rounded-xl p-4">
                    <p className="text-xs text-[#64748B]">Texting Rhythm</p>
                    <p className="text-sm font-semibold text-[#0F172A] mt-0.5">{sections.vibe.textingRhythm}</p>
                  </div>
                  <div className="bg-white border border-[#E2E8F0] rounded-xl p-4">
                    <p className="text-xs text-[#64748B]">Humour Style</p>
                    <p className="text-sm font-semibold text-[#0F172A] mt-0.5">{sections.vibe.humor}</p>
                  </div>
                </div>

                {(sections.vibe.interests.length > 0 || sections.vibe.greenFlags.length > 0 || sections.vibe.thisOrThat.length > 0) && (
                  <div className="bg-white border border-[#E2E8F0] rounded-2xl p-5 space-y-4">
                    {sections.vibe.interests.length > 0 && (
                      <div className="space-y-2">
                        <p className="text-xs font-semibold uppercase tracking-wider text-[#64748B]">Interests</p>
                        <div className="flex flex-wrap gap-2">
                          {sections.vibe.interests.map((i) => (
                            <span key={i} className="px-3 py-1.5 rounded-full bg-[#F8FAFC] border border-[#E2E8F0] text-[#0F172A] text-xs font-medium">{i}</span>
                          ))}
                        </div>
                      </div>
                    )}
                    {sections.vibe.greenFlags.length > 0 && (
                      <div className="space-y-2">
                        <p className="text-xs font-semibold uppercase tracking-wider text-[#64748B]">Green Flags They Notice</p>
                        <div className="flex flex-wrap gap-2">
                          {sections.vibe.greenFlags.map((g) => (
                            <span key={g} className="px-3 py-1.5 rounded-full bg-[#DCFCE7] text-[#166534] text-xs font-medium">{g}</span>
                          ))}
                        </div>
                      </div>
                    )}
                    {sections.vibe.thisOrThat.length > 0 && (
                      <div className="space-y-2">
                        <p className="text-xs font-semibold uppercase tracking-wider text-[#64748B]">This or That</p>
                        <div className="flex flex-wrap gap-2">
                          {sections.vibe.thisOrThat.map((t) => (
                            <span key={t} className="px-3 py-1.5 rounded-full bg-[#DBEAFE] text-[#1D4ED8] text-xs font-medium">{t}</span>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </section>
            )}

            {/* Situations */}
            {!hidden.situations && (activeTab === 'all' || activeTab === 'situations') && (
              <section className="space-y-4">
                <h2 className="font-display text-2xl font-semibold text-[#0F172A]">Real-Life Situations</h2>
                <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3">
                  <div className="bg-white border border-[#E2E8F0] rounded-xl p-4">
                    <p className="text-xs text-[#64748B]">Raincheck Move</p>
                    <p className="text-sm font-semibold text-[#0F172A] mt-0.5">{sections.situations.raincheck}</p>
                  </div>
                  <div className="bg-white border border-[#E2E8F0] rounded-xl p-4">
                    <p className="text-xs text-[#64748B]">1-Hr After Argument</p>
                    <p className="text-sm font-semibold text-[#0F172A] mt-0.5">{sections.situations.argumentResponse}</p>
                  </div>
                  <div className="bg-white border border-[#E2E8F0] rounded-xl p-4">
                    <p className="text-xs text-[#64748B]">Awkward Silence</p>
                    <p className="text-sm font-semibold text-[#0F172A] mt-0.5">{sections.situations.awkwardSilence}</p>
                  </div>
                  <div className="bg-white border border-[#E2E8F0] rounded-xl p-4">
                    <p className="text-xs text-[#64748B]">1:30 AM Topic</p>
                    <p className="text-sm font-semibold text-[#0F172A] mt-0.5">{sections.situations.midnightTopic}</p>
                  </div>
                </div>
                {sections.situations.deepQuestions.length > 0 && (
                  <div className="grid sm:grid-cols-2 gap-3">
                    {sections.situations.deepQuestions.map((dq, idx) => (
                      <div key={idx} className="bg-white border border-[#E2E8F0] rounded-xl p-4">
                        <p className="text-xs text-[#64748B]">{dq.question}</p>
                        <p className="text-sm font-semibold text-[#0F172A] mt-1">{dq.answer}</p>
                      </div>
                    ))}
                  </div>
                )}
              </section>
            )}

            {/* Emotional DNA */}
            {!hidden.emotional && (activeTab === 'all' || activeTab === 'emotional') && (
              <section className="space-y-4">
                <h2 className="font-display text-2xl font-semibold text-[#0F172A]">Emotional DNA</h2>
                <div className="grid sm:grid-cols-3 gap-3">
                  <div className="bg-white border border-[#E2E8F0] rounded-xl p-4">
                    <p className="text-xs text-[#64748B]">Emotional Reflex</p>
                    <p className="text-sm font-semibold text-[#0F172A] mt-0.5">{sections.emotional.emotionalReflex}</p>
                  </div>
                  <div className="bg-white border border-[#E2E8F0] rounded-xl p-4">
                    <p className="text-xs text-[#64748B]">Trust Pace</p>
                    <p className="text-sm font-semibold text-[#0F172A] mt-0.5">{sections.emotional.trustPace}</p>
                  </div>
                  <div className="bg-white border border-[#E2E8F0] rounded-xl p-4 flex items-center justify-between gap-3">
                    <div>
                      <p className="text-xs text-[#64748B]">Life Compass</p>
                      <p className="text-sm font-semibold text-[#0F172A] mt-0.5">{sections.emotional.lifeCompass}</p>
                    </div>
                    <div className="relative w-12 h-12 rounded-lg bg-[#F8FAFC] border border-[#E2E8F0] flex-shrink-0">
                      <div className="absolute inset-x-0 top-1/2 h-px bg-[#E2E8F0]" />
                      <div className="absolute inset-y-0 left-1/2 w-px bg-[#E2E8F0]" />
                      <span
                        className="absolute w-2.5 h-2.5 rounded-full bg-[#E11D48] -translate-x-1/2 -translate-y-1/2"
                        style={{
                          left: `${sections.emotional.lifeCompassCoords.x}%`,
                          top: `${sections.emotional.lifeCompassCoords.y}%`,
                        }}
                      />
                    </div>
                  </div>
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
                {sections.emotional.dealbreakers.length > 0 && (
                  <div className="grid sm:grid-cols-3 gap-3">
                    {sections.emotional.dealbreakers.map((d, idx) => (
                      <div key={idx} className="bg-white border border-[#E2E8F0] rounded-xl p-4">
                        <p className="text-xs text-[#64748B]">{d.prompt}</p>
                        <p className="text-sm font-semibold text-[#0F172A] mt-1">{d.verdict}</p>
                      </div>
                    ))}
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
    </div>
  );
}
