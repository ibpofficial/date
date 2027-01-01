import { useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Lock, ShieldCheck, Sparkles, Check, Users, Heart } from 'lucide-react';
import AppShell from '../components/AppShell';
import AmbientHeartsBg from '../components/AmbientHeartsBg';
import WaitingRoomButton from '../components/WaitingRoomButton';
import { buildAvatarUrl } from '../components/ProfileAvatarPicker';
import { useApp, getPairKey, isAdminEmail } from '../context/AppContext';
import { DAILY_QUESTION, SPARK_PROMPTS } from '../data/demoData';

export default function DashboardPage() {
  const {
    user,
    publicProfiles,
    discoverableProfiles,
    dbError,
    connectionsMap,
    likedIds,
    toggleLikeProfile,
  } = useApp();
  const [dailyAnswer, setDailyAnswer] = useState('');
  const [sparkIdx, setSparkIdx] = useState(0);
  const otherProfilesCount = publicProfiles.filter((p) => p.uid !== user.id).length;

  const selfProfileFromDb = publicProfiles.find((p) => p.uid === user.id);
  const selfProfile =
    selfProfileFromDb ||
    (user.onboardingComplete
      ? {
          uid: user.id,
          codename: user.name || 'You',
          age: user.age || '',
          city: user.city || '',
          bio: user.bio || '',
          profileAvatar: user.profileAvatar || '',
          selectedAvatar: user.selectedAvatar || '',
          psychologyProfile: user.psychologyProfile || {},
          lastActive: 'Just now',
        }
      : null);

  const homeProfiles = selfProfile
    ? [{ ...selfProfile, isSelf: true }, ...discoverableProfiles]
    : discoverableProfiles;

  return (
    <AppShell>
      {/* Hearts & animations run only while user is on the Home screen */}
      <AmbientHeartsBg />

      <div className="space-y-8 relative z-10">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-[#E2E8F0] pb-6">
          <div className="space-y-1">
            <span className="inline-block px-2.5 py-0.5 rounded-full bg-[#DCFCE7] text-[#166534] text-xs font-medium">
              Local discovery active · {user.city || 'Your area'}
            </span>
            <h1 className="font-display text-3xl sm:text-4xl font-semibold tracking-tight text-[#0F172A]">
              Discover people
            </h1>
            <p className="text-sm text-[#475569]">
              Select any profile card to view their full personality details.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2.5 flex-shrink-0">
            {(user.isAdmin || isAdminEmail(user.email)) && (
              <Link
                to="/admin"
                className="px-3 py-1.5 rounded-lg bg-[#DBEAFE] text-[#1D4ED8] hover:bg-[#BFDBFE] text-xs font-semibold min-h-[32px] inline-flex items-center"
              >
                Admin Panel
              </Link>
            )}
            <Link
              to="/profile"
              className="px-4 py-2.5 rounded-lg border border-[#E2E8F0] bg-white hover:bg-[#F1F5F9] text-sm font-medium text-[#0F172A] min-h-[44px] inline-flex items-center"
            >
              My Profile
            </Link>
            <WaitingRoomButton />
          </div>
        </div>

        {/* Live Profiles from Realtime Database */}
        <section className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="font-display text-2xl font-semibold text-[#0F172A]">
              People Near You
            </h2>
            <span className="inline-flex items-center gap-1.5 text-xs text-[#475569]">
              <ShieldCheck className="w-4 h-4 text-[#166534]" aria-hidden="true" />
              <span>Photos stay hidden until mutual reveal</span>
            </span>
          </div>

          {dbError && (
            <div role="alert" className="rounded-xl bg-red-50 border border-red-200 px-4 py-3 text-sm text-red-700">
              Firebase database error: {dbError}
            </div>
          )}

          {homeProfiles.length === 0 ? (
            <div className="card-elevated rounded-xl p-10 text-center space-y-3">
              <Users className="w-8 h-8 text-[#64748B] mx-auto" aria-hidden="true" />
              <h3 className="font-display text-xl font-semibold text-[#0F172A]">
                No other profiles yet
              </h3>
              <p className="text-sm text-[#475569] max-w-md mx-auto">
                {user.id === 'user-self'
                  ? 'You are in Admin Preview mode without a Google sign-in. Sign in with a Google account to see live profiles from Firebase.'
                  : otherProfilesCount === 0
                    ? 'Your profile is saved, and you are the only member here so far. A second Google account appears here as soon as that person finishes onboarding.'
                    : `The other ${otherProfilesCount === 1 ? 'member is' : 'members are'} hidden because you blocked ${otherProfilesCount === 1 ? 'them' : 'them'}, or they hid from Explore in Settings.`}
              </p>
              <div className="pt-2 flex items-center justify-center gap-3">
                {otherProfilesCount > 0 && (
                  <Link
                    to="/settings"
                    className="inline-flex items-center justify-center px-5 py-2.5 rounded-lg border border-[#E2E8F0] bg-white hover:bg-[#F8FAFC] text-[#0F172A] text-sm font-medium min-h-[44px]"
                  >
                    Open Settings
                  </Link>
                )}
                <Link
                  to="/explore"
                  className="inline-flex items-center justify-center px-5 py-2.5 rounded-lg bg-[#0F172A] hover:bg-[#1E293B] text-white text-sm font-medium min-h-[44px]"
                >
                  Open Explore
                </Link>
              </div>
            </div>
          ) : (
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {homeProfiles.map((profile, idx) => {
                const archetype = profile.psychologyProfile?.archetype || 'New Member';
                const interests = (profile.psychologyProfile?.vibe?.interests || []).slice(0, 3);
                const hasPublicPhoto = Boolean(
                  (profile.isSelf && (user.profileAvatar || profile.profileAvatar)) ||
                    (!profile.isSelf && profile.profileAvatar)
                );
                const cardImage =
                  (profile.isSelf && (user.profileAvatar || profile.profileAvatar || user.selectedAvatar || profile.selectedAvatar)) ||
                  (!profile.isSelf && (profile.profileAvatar || profile.selectedAvatar)) ||
                  buildAvatarUrl('adventurer', profile.uid || profile.codename || 'unblur');
                const pairKey = getPairKey(user.id, profile.uid);
                const conn = connectionsMap[pairKey];
                const isMatched = conn?.status === 'accepted';
                const isLiked = Boolean(likedIds[profile.uid] || (conn && conn.status !== 'unmatched'));

                const handleHeartToggle = async () => {
                  if (profile.isSelf || isMatched) return;
                  await toggleLikeProfile(profile);
                };

                return (
                  <motion.article
                    key={profile.uid}
                    initial={{ opacity: 0, y: 12 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.25, delay: idx * 0.05 }}
                    whileHover={{ y: -4 }}
                    className={`card-elevated rounded-3xl overflow-hidden flex flex-col justify-between transition-shadow bg-white border ${isLiked && !profile.isSelf ? 'liked-glow' : 'border-[#E2E8F0] hover:shadow-xl'}`}
                  >
                    {/* Large Hero Image / Character Cover */}
                    <div className="relative h-64 w-full overflow-hidden bg-gradient-to-br from-rose-100 via-indigo-100 to-sky-100">
                      <img
                        src={cardImage}
                        alt={profile.codename}
                        className="w-full h-full object-cover transition-transform duration-500 hover:scale-105"
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-slate-950/80 via-slate-950/20 to-transparent" />

                      <div className="absolute top-3.5 left-3.5 right-3.5 flex items-center justify-between gap-2">
                        {profile.isSelf ? (
                          <span className="px-3 py-1 rounded-full bg-[#0F172A]/85 backdrop-blur-md text-white text-[11px] font-semibold">
                            Your Profile
                          </span>
                        ) : (
                          <span className="px-3 py-1 rounded-full bg-white/90 backdrop-blur-md text-[#0F172A] text-[11px] font-semibold shadow-2xs">
                            {archetype.split('·')[0].trim()}
                          </span>
                        )}

                        <span className="px-2.5 py-1 rounded-full bg-white/90 backdrop-blur-md text-[11px] font-medium text-[#0F172A] inline-flex items-center gap-1 shadow-2xs">
                          <Lock className="w-3 h-3 text-[#475569]" aria-hidden="true" />
                          <span>{hasPublicPhoto ? 'Photo Public' : 'Character'}</span>
                        </span>
                      </div>

                      {isLiked && !profile.isSelf && (
                        <span className="absolute left-3.5 top-12 inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-pink-500 text-white text-[11px] font-semibold shadow-md shadow-pink-500/40">
                          <Heart className="w-3 h-3 fill-white" aria-hidden="true" />
                          <span>{isMatched ? 'Matched' : conn?.status === 'pending' ? 'Liked · Request sent' : 'Liked'}</span>
                        </span>
                      )}

                      <div className="absolute bottom-3.5 left-4 right-4 text-white">
                        <h3 className="font-display text-2xl font-semibold tracking-tight leading-tight drop-shadow-xs">
                          {profile.codename}{profile.age ? `, ${profile.age}` : ''}
                        </h3>
                        <p className="text-xs text-white/85 mt-0.5">
                          {profile.city || 'Nearby'} · Active {profile.lastActive || 'recently'}
                        </p>
                      </div>
                    </div>

                    {/* Card Body */}
                    <div className="p-4 sm:p-5 space-y-3.5 flex-1 flex flex-col justify-between">
                      <div className="space-y-2.5">
                        <p className="text-xs font-medium text-[#1D4ED8] bg-[#EFF6FF] px-2.5 py-1 rounded-lg inline-block">
                          {archetype}
                        </p>

                        {profile.bio && (
                          <p className="text-sm text-[#475569] line-clamp-2 leading-relaxed">
                            &ldquo;{profile.bio}&rdquo;
                          </p>
                        )}

                        {interests.length > 0 && (
                          <div className="flex flex-wrap gap-1.5">
                            {interests.map((tag) => (
                              <span
                                key={tag}
                                className="px-2.5 py-0.5 rounded-full bg-[#F8FAFC] border border-[#E2E8F0] text-[11px] font-medium text-[#475569]"
                              >
                                {tag}
                              </span>
                            ))}
                          </div>
                        )}
                      </div>

                      <div className="flex items-center gap-2.5 pt-1">
                        <Link
                          to={profile.isSelf ? '/profile' : `/profile/${profile.uid}`}
                          className="flex-1 text-center py-2.5 rounded-full border border-[#E2E8F0] bg-white hover:bg-[#F8FAFC] text-sm font-semibold text-[#0F172A] min-h-[44px] flex items-center justify-center transition-colors"
                        >
                          {profile.isSelf ? 'View My Profile' : 'View Details'}
                        </Link>
                        {!profile.isSelf && (
                          <motion.button
                            type="button"
                            whileTap={{ scale: 0.84 }}
                            whileHover={{ scale: 1.05 }}
                            onClick={handleHeartToggle}
                            aria-label={isMatched ? 'Matched' : isLiked ? `Unlike ${profile.codename}` : `Like ${profile.codename}`}
                            className={`h-11 px-4 rounded-full inline-flex items-center justify-center gap-1.5 text-xs font-semibold transition-all cursor-pointer ${
                              isMatched
                                ? 'bg-emerald-600 text-white shadow-sm'
                                : isLiked
                                  ? 'bg-gradient-to-r from-rose-500 to-pink-500 text-white shadow-md shadow-rose-500/25'
                                  : 'bg-rose-50 hover:bg-rose-100 text-rose-600 border border-rose-200'
                            }`}
                          >
                            <motion.span
                              animate={isLiked ? { scale: [1, 1.3, 1] } : { scale: 1 }}
                              transition={{ duration: 0.3 }}
                              className="inline-flex"
                            >
                              <Heart
                                className={`w-4 h-4 ${isLiked || isMatched ? 'fill-white' : 'fill-rose-500/15'}`}
                                aria-hidden="true"
                              />
                            </motion.span>
                            <span>{isMatched ? 'Matched' : isLiked ? 'Liked' : 'Like'}</span>
                          </motion.button>
                        )}
                      </div>
                    </div>
                  </motion.article>
                );
              })}
            </div>
          )}
        </section>

        {/* Daily Question + Spark */}
        <div className="grid lg:grid-cols-12 gap-6">
          <section className="lg:col-span-7 card-elevated rounded-xl p-6 space-y-4">
            <span className="inline-block px-2.5 py-0.5 rounded-full bg-[#DBEAFE] text-[#1D4ED8] text-xs font-medium">
              Daily Personality Question
            </span>
            <h2 className="font-display text-2xl font-semibold text-[#0F172A]">
              {DAILY_QUESTION.question}
            </h2>
            <div className="grid sm:grid-cols-2 gap-2.5">
              {DAILY_QUESTION.options.map((opt) => {
                const selected = dailyAnswer === opt;
                return (
                  <button
                    key={opt}
                    type="button"
                    onClick={() => setDailyAnswer(opt)}
                    className={`text-left px-4 py-3 rounded-lg text-sm border transition-colors min-h-[44px] flex items-center justify-between ${
                      selected
                        ? 'bg-[#0F172A] text-white border-[#0F172A] font-medium'
                        : 'bg-[#F8FAFC] text-[#0F172A] border-[#E2E8F0] hover:border-[#0F172A]'
                    }`}
                  >
                    <span>{opt}</span>
                    {selected && <Check className="w-4 h-4 flex-shrink-0" aria-hidden="true" />}
                  </button>
                );
              })}
            </div>
          </section>

          <section className="lg:col-span-5 card-elevated rounded-xl p-6 space-y-4 flex flex-col justify-between">
            <div className="space-y-2">
              <div className="flex items-center gap-2 text-[#1D4ED8] text-xs font-semibold uppercase tracking-wider">
                <Sparkles className="w-4 h-4" aria-hidden="true" />
                <span>Spark — Conversation Prompt</span>
              </div>
              <p className="font-display text-xl font-medium text-[#0F172A] leading-snug">
                &ldquo;{SPARK_PROMPTS[sparkIdx]}&rdquo;
              </p>
            </div>
            <button
              type="button"
              onClick={() => setSparkIdx((i) => (i + 1) % SPARK_PROMPTS.length)}
              className="self-start px-4 py-2.5 rounded-lg border border-[#E2E8F0] bg-white hover:bg-[#F8FAFC] text-xs font-medium text-[#0F172A] min-h-[44px]"
            >
              Next Prompt
            </button>
          </section>
        </div>
      </div>
    </AppShell>
  );
}
