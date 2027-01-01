import { useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Lock, Clock, ShieldCheck, Sparkles, Check, Users } from 'lucide-react';
import AppShell from '../components/AppShell';
import AmbientHeartsBg from '../components/AmbientHeartsBg';
import { useApp, isAdminEmail } from '../context/AppContext';
import { DAILY_QUESTION, SPARK_PROMPTS } from '../data/demoData';

export default function DashboardPage() {
  const { user, publicProfiles, discoverableProfiles, dbError } = useApp();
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
                className="px-4 py-2.5 rounded-lg bg-[#DBEAFE] text-[#1D4ED8] hover:bg-[#BFDBFE] text-sm font-semibold min-h-[44px] inline-flex items-center"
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
            <Link
              to="/waiting-room"
              className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-[#0F172A] hover:bg-[#1E293B] text-white font-medium text-sm min-h-[44px] transition-colors"
            >
              <Clock className="w-4 h-4" aria-hidden="true" />
              <span>Waiting Room</span>
            </Link>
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
                return (
                  <motion.article
                    key={profile.uid}
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.25, delay: idx * 0.05 }}
                    whileHover={{ y: -3 }}
                    className="card-elevated rounded-xl overflow-hidden flex flex-col justify-between transition-shadow hover:shadow-md"
                  >
                    <div className="relative h-36 bg-[#F1F5F9] border-b border-[#E2E8F0] flex items-center justify-center">
                      {((profile.isSelf && (user.profileAvatar || profile.profileAvatar)) || (!profile.isSelf && profile.profileAvatar)) ? (
                        <img
                          src={profile.isSelf ? (user.profileAvatar || profile.profileAvatar) : profile.profileAvatar}
                          alt={profile.codename}
                          className="w-20 h-20 rounded-full object-cover border-2 border-white shadow-sm"
                        />
                      ) : (
                        <div className="w-16 h-16 rounded-full bg-white border border-[#E2E8F0] flex items-center justify-center text-[#475569]">
                          <Lock className="w-6 h-6" aria-hidden="true" />
                        </div>
                      )}
                      {profile.isSelf && (
                        <div className="absolute top-3 left-3 px-2.5 py-0.5 rounded-full bg-[#0F172A] text-white text-xs font-medium">
                          Your Profile
                        </div>
                      )}
                      <div className="absolute top-3 right-3 px-2.5 py-0.5 rounded-full bg-white border border-[#E2E8F0] text-xs font-medium text-[#0F172A] flex items-center gap-1">
                        <Lock className="w-3 h-3 text-[#475569]" aria-hidden="true" />
                        <span>Blind</span>
                      </div>
                    </div>

                    <div className="p-5 space-y-4">
                      <div>
                        <h3 className="font-display text-xl font-semibold text-[#0F172A]">
                          {profile.codename}{profile.age ? `, ${profile.age}` : ''}
                        </h3>
                        <p className="text-xs text-[#64748B] mt-0.5">
                          {profile.city || 'Nearby'} · Active {profile.lastActive || 'recently'}
                        </p>
                      </div>

                      <p className="text-xs font-medium text-[#1D4ED8] bg-[#EFF6FF] px-2.5 py-1 rounded-lg inline-block">
                        {archetype}
                      </p>

                      {profile.bio && (
                        <p className="text-sm text-[#475569] line-clamp-2">&ldquo;{profile.bio}&rdquo;</p>
                      )}

                      <Link
                        to={profile.isSelf ? '/profile' : `/profile/${profile.uid}`}
                        className="w-full text-center py-2.5 rounded-lg border border-[#E2E8F0] bg-white hover:bg-[#F8FAFC] text-sm font-medium text-[#0F172A] min-h-[44px] flex items-center justify-center"
                      >
                        {profile.isSelf ? 'View My Profile' : 'View Details'}
                      </Link>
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
