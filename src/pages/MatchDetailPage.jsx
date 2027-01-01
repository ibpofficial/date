import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, Lock, ShieldCheck, Heart, MessageSquare, Clock } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { formatProfileSections } from '../utils/profileFormatters';

export default function MatchDetailPage() {
  const { id } = useParams();
  const { discoverableProfiles, chats, toggleLike } = useApp();
  const profile =
    discoverableProfiles.find((p) => p.uid === id) ||
    chats.find((c) => c.id === id);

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

  const hidden = profile.hiddenSections || {};
  const sections = formatProfileSections(profile);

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

      <div className="relative w-full h-56 sm:h-72 bg-[#E2E8F0] border-b border-[#E2E8F0] flex items-center justify-center">
        <div className="w-20 h-20 rounded-full bg-white border border-[#E2E8F0] flex items-center justify-center text-[#475569]">
          <Lock className="w-8 h-8" aria-hidden="true" />
        </div>
        <div className="absolute top-4 right-4 sm:right-8 px-3 py-1.5 rounded-full bg-white/95 border border-[#E2E8F0] text-xs font-medium text-[#0F172A] flex items-center gap-1.5 shadow-sm">
          <Lock className="w-3.5 h-3.5 text-[#475569]" aria-hidden="true" />
          <span>Photos Hidden Until Mutual Reveal</span>
        </div>
      </div>

      <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-8 py-8 space-y-8">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-5 border-b border-[#E2E8F0] pb-6">
          <div>
            <h1 className="font-display text-3xl sm:text-5xl font-semibold text-[#0F172A]">
              {sections.about.nickname}, {sections.about.age}
            </h1>
            <p className="text-sm text-[#475569] mt-1">
              {sections.about.city} · {sections.about.pronouns}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => toggleLike(profile.uid || profile.id)}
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
              to={`/chat/${profile.uid || profile.id}`}
              className="px-6 py-2.5 rounded-lg bg-[#0F172A] hover:bg-[#1E293B] text-white text-sm font-medium min-h-[44px] inline-flex items-center gap-2"
            >
              <MessageSquare className="w-4 h-4" aria-hidden="true" />
              <span>DM</span>
            </Link>
          </div>
        </div>

        {/* About */}
        {!hidden.about && (
          <section className="space-y-3">
            <h2 className="font-display text-2xl font-semibold text-[#0F172A]">About</h2>
            {sections.about.bio && (
              <p className="text-base text-[#0F172A] bg-white border border-[#E2E8F0] rounded-xl p-5 leading-relaxed">
                &ldquo;{sections.about.bio}&rdquo;
              </p>
            )}
            <div className="grid sm:grid-cols-4 gap-3">
              <div className="bg-white border border-[#E2E8F0] rounded-xl p-4">
                <p className="text-xs text-[#64748B]">Height</p>
                <p className="text-sm font-semibold text-[#0F172A]">{sections.about.height}</p>
              </div>
              <div className="bg-white border border-[#E2E8F0] rounded-xl p-4">
                <p className="text-xs text-[#64748B]">Build</p>
                <p className="text-sm font-semibold text-[#0F172A]">{sections.about.build}</p>
              </div>
              <div className="bg-white border border-[#E2E8F0] rounded-xl p-4">
                <p className="text-xs text-[#64748B]">Style</p>
                <p className="text-sm font-semibold text-[#0F172A]">{sections.about.style}</p>
              </div>
              <div className="bg-white border border-[#E2E8F0] rounded-xl p-4">
                <p className="text-xs text-[#64748B]">Look Description</p>
                <p className="text-xs font-medium text-[#0F172A]">{sections.about.lookDescription || 'Not specified'}</p>
              </div>
            </div>
          </section>
        )}

        {/* Vibe */}
        {!hidden.vibe && (
          <section className="space-y-3">
            <h2 className="font-display text-2xl font-semibold text-[#0F172A]">Vibe</h2>
            <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3">
              <div className="bg-white border border-[#E2E8F0] rounded-xl p-4">
                <p className="text-xs text-[#64748B]">Friday Scene</p>
                <p className="text-sm font-semibold text-[#0F172A]">{sections.vibe.fridayScene}</p>
              </div>
              <div className="bg-white border border-[#E2E8F0] rounded-xl p-4">
                <p className="text-xs text-[#64748B]">Social Battery</p>
                <p className="text-sm font-semibold text-[#0F172A]">{sections.vibe.socialBattery}</p>
              </div>
              <div className="bg-white border border-[#E2E8F0] rounded-xl p-4">
                <p className="text-xs text-[#64748B]">Texting Rhythm</p>
                <p className="text-sm font-semibold text-[#0F172A]">{sections.vibe.textingRhythm}</p>
              </div>
              <div className="bg-white border border-[#E2E8F0] rounded-xl p-4">
                <p className="text-xs text-[#64748B]">Humour</p>
                <p className="text-sm font-semibold text-[#0F172A]">{sections.vibe.humor}</p>
              </div>
            </div>
            <div className="flex flex-wrap gap-2">
              {sections.vibe.thisOrThat.map((t) => (
                <span key={t} className="px-3 py-1 rounded-full bg-[#DBEAFE] text-[#1D4ED8] text-xs font-medium">{t}</span>
              ))}
              {sections.vibe.interests.map((i) => (
                <span key={i} className="px-3 py-1 rounded-full bg-white border border-[#E2E8F0] text-[#475569] text-xs font-medium">{i}</span>
              ))}
              {sections.vibe.greenFlags.map((g) => (
                <span key={g} className="px-3 py-1 rounded-full bg-[#DCFCE7] text-[#166534] text-xs font-medium">{g}</span>
              ))}
            </div>
          </section>
        )}

        {/* Situations */}
        {!hidden.situations && (
          <section className="space-y-3">
            <h2 className="font-display text-2xl font-semibold text-[#0F172A]">Situations</h2>
            <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3">
              <div className="bg-white border border-[#E2E8F0] rounded-xl p-4">
                <p className="text-xs text-[#64748B]">Raincheck Move</p>
                <p className="text-sm font-semibold text-[#0F172A]">{sections.situations.raincheck}</p>
              </div>
              <div className="bg-white border border-[#E2E8F0] rounded-xl p-4">
                <p className="text-xs text-[#64748B]">1-Hr After Argument</p>
                <p className="text-sm font-semibold text-[#0F172A]">{sections.situations.argumentResponse}</p>
              </div>
              <div className="bg-white border border-[#E2E8F0] rounded-xl p-4">
                <p className="text-xs text-[#64748B]">Awkward Silence</p>
                <p className="text-sm font-semibold text-[#0F172A]">{sections.situations.awkwardSilence}</p>
              </div>
              <div className="bg-white border border-[#E2E8F0] rounded-xl p-4">
                <p className="text-xs text-[#64748B]">1:30 AM Topic</p>
                <p className="text-sm font-semibold text-[#0F172A]">{sections.situations.midnightTopic}</p>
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

        {/* Emotional */}
        {!hidden.emotional && (
          <section className="space-y-3">
            <h2 className="font-display text-2xl font-semibold text-[#0F172A]">Emotional</h2>
            <div className="grid sm:grid-cols-3 gap-3">
              <div className="bg-white border border-[#E2E8F0] rounded-xl p-4">
                <p className="text-xs text-[#64748B]">Emotional Reflex</p>
                <p className="text-sm font-semibold text-[#0F172A]">{sections.emotional.emotionalReflex}</p>
              </div>
              <div className="bg-white border border-[#E2E8F0] rounded-xl p-4">
                <p className="text-xs text-[#64748B]">Trust Pace</p>
                <p className="text-sm font-semibold text-[#0F172A]">{sections.emotional.trustPace}</p>
              </div>
              <div className="bg-white border border-[#E2E8F0] rounded-xl p-4">
                <p className="text-xs text-[#64748B]">Life Compass</p>
                <p className="text-sm font-semibold text-[#0F172A]">{sections.emotional.lifeCompass}</p>
              </div>
            </div>
            {sections.emotional.affection.length > 0 && (
              <div className="flex flex-wrap gap-2">
                {sections.emotional.affection.map((a) => (
                  <span key={a} className="px-3 py-1 rounded-full bg-[#DCFCE7] text-[#166534] text-xs font-medium">{a}</span>
                ))}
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

        <div className="flex items-center gap-2 text-xs text-[#64748B] pt-4 border-t border-[#E2E8F0]">
          <ShieldCheck className="w-4 h-4 text-[#166534]" aria-hidden="true" />
          <span>Email, real name, original photos, ID/selfie, and exact location are never public.</span>
        </div>
      </main>
    </div>
  );
}
