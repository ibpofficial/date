import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Lock, Unlock, Clock, ShieldCheck, Sparkles, BadgeCheck, Check, Heart } from 'lucide-react';
import AppShell from '../components/AppShell';
import { useApp } from '../context/AppContext';
import { DAILY_QUESTION, SPARK_PROMPTS } from '../data/demoData';

export default function DashboardPage() {
  const { user, chats, addNewMatch, toggleLike } = useApp();
  const navigate = useNavigate();

  const [dailyAnswer, setDailyAnswer] = useState('');
  const [sparkIdx, setSparkIdx] = useState(0);

  const filteredChats = chats.filter((c) => {
    if (user.interestedIn === 'Everyone') return true;
    if (user.interestedIn === 'Women') return c.gender === 'Woman';
    if (user.interestedIn === 'Men') return c.gender === 'Man';
    return true;
  });

  const handleUseSparkPrompt = () => {
    const id = filteredChats[0] ? filteredChats[0].id : addNewMatch();
    navigate(`/chat/${id}`);
  };

  return (
    <AppShell>
      <div className="space-y-8">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-[#E2E8F0] pb-6">
          <div className="space-y-1">
            <span className="inline-block px-2.5 py-0.5 rounded-full bg-[#DCFCE7] text-[#166534] text-xs font-medium">
              Local discovery active · {user.city || 'Chicago'}
            </span>
            <h1 className="font-display text-3xl sm:text-4xl font-semibold tracking-tight text-[#0F172A]">
              Discover people
            </h1>
            <p className="text-sm text-[#475569]">
              Select any profile card to view their full personality details.
            </p>
          </div>
          <div className="flex items-center gap-2.5 flex-shrink-0">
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

        {/* Clean Profile Cards Grid */}
        <section className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="font-display text-2xl font-semibold text-[#0F172A]">
              Potential Connections
            </h2>
            <span className="inline-flex items-center gap-1.5 text-xs text-[#475569]">
              <ShieldCheck className="w-4 h-4 text-[#166534]" aria-hidden="true" />
              <span>Server-blurred silhouettes until mutual consent</span>
            </span>
          </div>

          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredChats.map((chat) => (
              <article
                key={chat.id}
                className="card-elevated rounded-xl overflow-hidden flex flex-col justify-between transition-shadow hover:shadow-md"
              >
                <div className="relative h-44 bg-[#F1F5F9] overflow-hidden border-b border-[#E2E8F0]">
                  {chat.isRevealed ? (
                    <div className="w-full h-full flex items-center justify-center text-4xl font-display font-semibold text-white bg-[#0F172A]">
                      {chat.avatarInitials}
                    </div>
                  ) : (
                    <img
                      src={chat.blurredImageUrl}
                      alt={`Server-blurred silhouette for ${chat.codename}`}
                      width="400"
                      height="176"
                      className="w-full h-full object-cover select-none pointer-events-none"
                    />
                  )}
                  <div className="absolute top-3 left-3 px-2.5 py-0.5 rounded-full bg-[#DBEAFE] text-[#1D4ED8] text-xs font-medium">
                    {chat.compatibilityScore}% match
                  </div>
                  <div className="absolute top-3 right-3 px-2.5 py-0.5 rounded-full bg-white border border-[#E2E8F0] text-xs font-medium text-[#0F172A] flex items-center gap-1">
                    {chat.isRevealed ? (
                      <>
                        <Unlock className="w-3 h-3 text-[#166534]" aria-hidden="true" />
                        <span>Revealed</span>
                      </>
                    ) : (
                      <>
                        <Lock className="w-3 h-3 text-[#475569]" aria-hidden="true" />
                        <span>Silhouette</span>
                      </>
                    )}
                  </div>
                </div>

                <div className="p-5 space-y-4">
                  <div>
                    <div className="flex items-center gap-1.5">
                      <h3 className="font-display text-xl font-semibold text-[#0F172A]">
                        {chat.isRevealed ? `${chat.realName}, ${chat.age}` : `${chat.codename}, ${chat.age}`}
                      </h3>
                      <BadgeCheck className="w-4 h-4 text-[#166534] flex-shrink-0" aria-hidden="true" />
                    </div>
                    <p className="text-xs text-[#64748B] mt-0.5">{chat.city} · Last online {chat.lastActive}</p>
                  </div>

                  <div className="flex flex-wrap gap-1.5">
                    {chat.traits.slice(0, 2).map((trait) => (
                      <span
                        key={trait}
                        className="text-xs font-medium px-2.5 py-0.5 rounded-full bg-[#F1F5F9] text-[#475569]"
                      >
                        {trait}
                      </span>
                    ))}
                  </div>

                  <div className="flex items-center gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() => toggleLike(chat.id)}
                      aria-label={chat.liked ? 'Unlike profile' : 'Like profile'}
                      className={`p-2.5 rounded-lg border min-w-[44px] min-h-[44px] flex items-center justify-center transition-colors ${
                        chat.liked
                          ? 'bg-rose-50 border-rose-300 text-rose-600'
                          : 'bg-white border-[#E2E8F0] hover:bg-[#F8FAFC] text-[#475569]'
                      }`}
                    >
                      <Heart className={`w-4 h-4 ${chat.liked ? 'fill-rose-600' : ''}`} aria-hidden="true" />
                    </button>
                    <Link
                      to={`/profile/${chat.id}`}
                      className="flex-1 text-center py-2.5 rounded-lg border border-[#E2E8F0] bg-white hover:bg-[#F8FAFC] text-sm font-medium text-[#0F172A] min-h-[44px] flex items-center justify-center"
                    >
                      View Details
                    </Link>
                    <Link
                      to={`/chat/${chat.id}`}
                      className="px-4 text-center py-2.5 rounded-lg bg-[#0F172A] hover:bg-[#1E293B] text-white text-sm font-medium min-h-[44px] flex items-center justify-center"
                    >
                      DM
                    </Link>
                  </div>
                </div>
              </article>
            ))}
          </div>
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
                <span>Spark — Conversation Host</span>
              </div>
              <p className="font-display text-xl font-medium text-[#0F172A] leading-snug">
                &ldquo;{SPARK_PROMPTS[sparkIdx]}&rdquo;
              </p>
            </div>
            <div className="flex items-center gap-2.5">
              <button
                type="button"
                onClick={() => setSparkIdx((i) => (i + 1) % SPARK_PROMPTS.length)}
                className="px-4 py-2.5 rounded-lg border border-[#E2E8F0] bg-white hover:bg-[#F8FAFC] text-xs font-medium text-[#0F172A] min-h-[44px]"
              >
                New Question
              </button>
              <button
                type="button"
                onClick={handleUseSparkPrompt}
                className="px-4 py-2.5 rounded-lg bg-[#0F172A] hover:bg-[#1E293B] text-white text-xs font-medium min-h-[44px]"
              >
                Use Prompt
              </button>
            </div>
          </section>
        </div>
      </div>
    </AppShell>
  );
}
