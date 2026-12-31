import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, BadgeCheck, Lock, Unlock, ShieldCheck, Heart, MessageSquare, Clock, Sparkles } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { getCompassLabel } from '../components/vibe-onboarding/vibeData';

export default function MatchDetailPage() {
  const { id } = useParams();
  const { chats, toggleLike } = useApp();
  const profile = chats.find((c) => c.id === id) || chats[0];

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

  const vd = profile.vibeDetails;

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-[#0F172A] flex flex-col">
      {/* Full-Width Sticky Header */}
      <header className="sticky top-0 z-30 border-b border-[#E2E8F0] bg-white/95 backdrop-blur-sm">
        <div className="max-w-6xl mx-auto px-4 sm:px-8 h-16 flex items-center justify-between gap-3">
          <Link
            to="/dashboard"
            className="inline-flex items-center gap-2 text-sm font-medium text-[#475569] hover:text-[#0F172A] min-h-[44px]"
          >
            <ArrowLeft className="w-4 h-4" aria-hidden="true" />
            <span>Back to Discover</span>
          </Link>

          <div className="flex items-center gap-2">
            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#F1F5F9] text-[#475569] text-xs font-medium">
              <Clock className="w-3.5 h-3.5" aria-hidden="true" />
              Last online {profile.lastActive}
            </span>
            <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-[#DBEAFE] text-[#1D4ED8] text-xs font-semibold">
              <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
              {profile.compatibilityScore}% Vibe Match
            </span>
          </div>
        </div>
      </header>

      {/* Full-Width Blurred Silhouette Hero Banner */}
      <div className="relative w-full h-64 sm:h-80 bg-[#E2E8F0] border-b border-[#E2E8F0] overflow-hidden">
        {profile.isRevealed ? (
          <div className="w-full h-full flex items-center justify-center text-6xl font-display font-semibold text-white bg-[#0F172A]">
            {profile.avatarInitials}
          </div>
        ) : (
          <img
            src={profile.blurredImageUrl}
            alt={`Server-blurred silhouette for ${profile.codename}`}
            width="1200"
            height="320"
            className="w-full h-full object-cover select-none pointer-events-none"
          />
        )}
        <div className="absolute top-4 right-4 sm:right-8 px-3 py-1.5 rounded-full bg-white/95 border border-[#E2E8F0] text-xs font-medium text-[#0F172A] flex items-center gap-1.5 shadow-sm">
          {profile.isRevealed ? (
            <>
              <Unlock className="w-3.5 h-3.5 text-[#166534]" aria-hidden="true" />
              <span>Photos Revealed</span>
            </>
          ) : (
            <>
              <Lock className="w-3.5 h-3.5 text-[#475569]" aria-hidden="true" />
              <span>Server-Blurred Until Mutual Consent</span>
            </>
          )}
        </div>
      </div>

      {/* Full-Screen Content (No outer card box) */}
      <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-8 py-8 space-y-10">
        {/* Identity & Actions */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-5 border-b border-[#E2E8F0] pb-6">
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center gap-2.5">
              <h1 className="font-display text-3xl sm:text-5xl font-semibold text-[#0F172A]">
                {profile.isRevealed
                  ? `${profile.realName}, ${profile.age}`
                  : `${profile.codename}, ${profile.age}`}
              </h1>
              <span className="inline-flex items-center gap-1 text-xs font-medium text-[#166534] bg-[#DCFCE7] px-2.5 py-1 rounded-full">
                <BadgeCheck className="w-3.5 h-3.5" aria-hidden="true" />
                {profile.verificationLabel}
              </span>
            </div>
            <p className="text-sm text-[#475569]">
              {profile.city} · {profile.isRevealed ? profile.occupation : 'Occupation hidden until mutual reveal'}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => toggleLike(profile.id)}
              className={`px-5 py-2.5 rounded-lg border text-sm font-medium min-h-[44px] inline-flex items-center gap-2 transition-colors ${
                profile.liked
                  ? 'bg-rose-50 border-rose-300 text-rose-700'
                  : 'bg-white border-[#E2E8F0] hover:bg-[#F1F5F9] text-[#0F172A]'
              }`}
            >
              <Heart className={`w-4 h-4 ${profile.liked ? 'fill-rose-600 text-rose-600' : ''}`} aria-hidden="true" />
              <span>{profile.liked ? 'Liked' : 'Like'}</span>
            </button>
            <Link
              to={`/chat/${profile.id}`}
              className="px-6 py-2.5 rounded-lg bg-[#0F172A] hover:bg-[#1E293B] text-white text-sm font-medium min-h-[44px] inline-flex items-center gap-2"
            >
              <MessageSquare className="w-4 h-4" aria-hidden="true" />
              <span>DM</span>
            </Link>
          </div>
        </div>

        {/* Intro & Traits */}
        <section className="space-y-4">
          <p className="text-lg text-[#0F172A] bg-white border border-[#E2E8F0] rounded-xl p-6 leading-relaxed">
            &ldquo;{profile.intro}&rdquo;
          </p>
          <div className="flex flex-wrap gap-2">
            {profile.traits.map((t) => (
              <span key={t} className="text-xs font-medium px-3 py-1.5 rounded-full bg-white border border-[#E2E8F0] text-[#475569]">
                {t}
              </span>
            ))}
            {profile.sharedInterests.map((interest) => (
              <span key={interest} className="text-xs font-medium px-3 py-1.5 rounded-full bg-[#DBEAFE] text-[#1D4ED8]">
                {interest}
              </span>
            ))}
          </div>
        </section>

        {/* Appearance & Height Description */}
        {profile.looks && (
          <section className="space-y-3">
            <h2 className="font-display text-2xl font-semibold text-[#0F172A]">Appearance &amp; Vibe</h2>
            <div className="grid sm:grid-cols-4 gap-3">
              <div className="bg-white border border-[#E2E8F0] rounded-xl p-4">
                <p className="text-xs text-[#64748B]">Height</p>
                <p className="text-sm font-semibold text-[#0F172A] mt-0.5">{profile.looks.height}</p>
              </div>
              <div className="bg-white border border-[#E2E8F0] rounded-xl p-4">
                <p className="text-xs text-[#64748B]">Build</p>
                <p className="text-sm font-semibold text-[#0F172A] mt-0.5">{profile.looks.build}</p>
              </div>
              <div className="bg-white border border-[#E2E8F0] rounded-xl p-4">
                <p className="text-xs text-[#64748B]">Dressing Style</p>
                <p className="text-sm font-semibold text-[#0F172A] mt-0.5">{profile.looks.style}</p>
              </div>
              <div className="bg-white border border-[#E2E8F0] rounded-xl p-4 sm:col-span-1">
                <p className="text-xs text-[#64748B]">Look Note</p>
                <p className="text-xs font-medium text-[#0F172A] mt-0.5 leading-snug">{profile.looks.lookDescription}</p>
              </div>
            </div>
          </section>
        )}

        {/* Full Onboarding Personality & Scenario Answers */}
        {vd && (
          <section className="space-y-3">
            <h2 className="font-display text-2xl font-semibold text-[#0F172A]">Personality &amp; Scenario Answers</h2>
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
              <div className="bg-white border border-[#E2E8F0] rounded-xl p-4">
                <p className="text-xs text-[#64748B]">Friday 9:30 PM</p>
                <p className="text-sm font-semibold text-[#0F172A] mt-0.5">{vd.fridayScene}</p>
              </div>
              <div className="bg-white border border-[#E2E8F0] rounded-xl p-4">
                <p className="text-xs text-[#64748B]">Social Battery</p>
                <p className="text-sm font-semibold text-[#0F172A] mt-0.5">{vd.socialBattery}%</p>
              </div>
              <div className="bg-white border border-[#E2E8F0] rounded-xl p-4">
                <p className="text-xs text-[#64748B]">Emotional Reflex</p>
                <p className="text-sm font-semibold text-[#0F172A] mt-0.5">{vd.emotionalReflex}</p>
              </div>
              <div className="bg-white border border-[#E2E8F0] rounded-xl p-4">
                <p className="text-xs text-[#64748B]">Texting Rhythm</p>
                <p className="text-sm font-semibold text-[#0F172A] mt-0.5">{vd.textingRhythm}</p>
              </div>
              <div className="bg-white border border-[#E2E8F0] rounded-xl p-4">
                <p className="text-xs text-[#64748B]">Humor Style</p>
                <p className="text-sm font-semibold text-[#0F172A] mt-0.5">{vd.humor}</p>
              </div>
              <div className="bg-white border border-[#E2E8F0] rounded-xl p-4">
                <p className="text-xs text-[#64748B]">Raincheck Move</p>
                <p className="text-sm font-semibold text-[#0F172A] mt-0.5">{vd.raincheck}</p>
              </div>
              <div className="bg-white border border-[#E2E8F0] rounded-xl p-4">
                <p className="text-xs text-[#64748B]">1-Hr After Argument</p>
                <p className="text-sm font-semibold text-[#0F172A] mt-0.5">{vd.argumentResponse}</p>
              </div>
              <div className="bg-white border border-[#E2E8F0] rounded-xl p-4">
                <p className="text-xs text-[#64748B]">Trust Pace</p>
                <p className="text-sm font-semibold text-[#0F172A] mt-0.5">{vd.trustPace}</p>
              </div>
              <div className="bg-white border border-[#E2E8F0] rounded-xl p-4">
                <p className="text-xs text-[#64748B]">1:30 AM Topic</p>
                <p className="text-sm font-semibold text-[#0F172A] mt-0.5">{vd.midnightTopic}</p>
              </div>
            </div>

            {vd.lifeCompass && (
              <div className="p-4 rounded-xl bg-white border border-[#E2E8F0] text-sm text-[#0F172A]">
                <span className="font-semibold">Life Compass:</span> {getCompassLabel(vd.lifeCompass.x, vd.lifeCompass.y)}
              </div>
            )}

            {vd.affection?.length > 0 && (
              <div className="flex flex-wrap items-center gap-2 pt-1">
                <span className="text-xs font-medium text-[#64748B]">Affection that hits:</span>
                {vd.affection.map((a) => (
                  <span key={a} className="px-3 py-1 rounded-full bg-[#DCFCE7] text-[#166534] text-xs font-medium">
                    {a}
                  </span>
                ))}
              </div>
            )}
          </section>
        )}

        {/* Vibe Match Breakdown */}
        {profile.compatibilityBreakdown && (
          <section className="space-y-3">
            <h2 className="font-display text-2xl font-semibold text-[#0F172A]">
              Vibe Match Breakdown ({profile.compatibilityScore}%)
            </h2>
            <div className="grid sm:grid-cols-2 gap-3">
              {[
                { label: 'Relationship goals', val: profile.compatibilityBreakdown.relationshipGoals },
                { label: 'Communication style', val: profile.compatibilityBreakdown.communicationStyle },
                { label: 'Core values', val: profile.compatibilityBreakdown.coreValues },
                { label: 'Conflict handling', val: profile.compatibilityBreakdown.conflictHandling },
              ].map((row) => (
                <div key={row.label} className="bg-white border border-[#E2E8F0] rounded-xl p-4 space-y-2">
                  <div className="flex justify-between text-xs font-semibold text-[#0F172A]">
                    <span>{row.label}</span>
                    <span>{row.val}%</span>
                  </div>
                  <div className="h-2 w-full bg-[#E2E8F0] rounded-full overflow-hidden">
                    <div className="h-full bg-[#0F172A] rounded-full" style={{ width: `${row.val}%` }} />
                  </div>
                </div>
              ))}
            </div>
          </section>
        )}

        {/* Why You Might Connect + Prompt Highlight */}
        <section className="grid sm:grid-cols-2 gap-6 pt-4 border-t border-[#E2E8F0]">
          {profile.whyConnect && (
            <div className="space-y-2">
              <h2 className="font-display text-xl font-semibold text-[#0F172A]">Why you might connect</h2>
              <ul className="text-sm text-[#475569] space-y-1.5 list-disc list-inside">
                {profile.whyConnect.map((reason) => (
                  <li key={reason}>{reason}</li>
                ))}
              </ul>
            </div>
          )}

          <div className="space-y-2">
            <h2 className="font-display text-xl font-semibold text-[#0F172A]">Prompt highlight</h2>
            <p className="text-sm text-[#475569] bg-white border border-[#E2E8F0] rounded-xl p-4">
              {profile.promptAnswer}
            </p>
          </div>
        </section>

        <div className="flex items-center gap-2 text-xs text-[#64748B] pt-4 border-t border-[#E2E8F0]">
          <ShieldCheck className="w-4 h-4 text-[#166534]" aria-hidden="true" />
          <span>Exact location, workplace, and original photos remain hidden until mutual consent.</span>
        </div>
      </main>
    </div>
  );
}
