import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  CloudRain,
  MessageCircleHeart,
  Sparkles,
  Moon,
  ChevronLeft,
  ChevronRight,
  LayoutGrid,
  Layers,
  CheckCircle2,
} from 'lucide-react';

const CORE_SCENARIO_META = [
  {
    key: 'raincheck',
    title: 'Raincheck Move',
    prompt: 'Heavy rain ruins evening plans 20 minutes before leaving.',
    icon: CloudRain,
    accent: 'from-sky-50 to-blue-50 border-sky-200 text-sky-700',
  },
  {
    key: 'argumentResponse',
    title: '1-Hr After Argument',
    prompt: 'After a heated disagreement, what message they want to see.',
    icon: MessageCircleHeart,
    accent: 'from-rose-50 to-pink-50 border-rose-200 text-rose-700',
  },
  {
    key: 'awkwardSilence',
    title: 'Awkward Silence',
    prompt: '15 minutes into meeting someone new, conversation pauses.',
    icon: Sparkles,
    accent: 'from-amber-50 to-orange-50 border-amber-200 text-amber-700',
  },
  {
    key: 'midnightTopic',
    title: '1:30 AM Topic',
    prompt: "Neither of you is sleepy — what topic takes over the night.",
    icon: Moon,
    accent: 'from-indigo-50 to-violet-50 border-indigo-200 text-indigo-700',
  },
];

export default function InteractiveSituationsSection({
  situations,
  viewerSituations = null,
  onAskAbout = null,
}) {
  const [revealedKeys, setRevealedKeys] = useState({});
  const [deckMode, setDeckMode] = useState('deck'); // 'deck' | 'grid'
  const [cardIdx, setCardIdx] = useState(0);

  const visibleScenarios = CORE_SCENARIO_META.filter(
    (m) => situations?.[m.key] && situations[m.key] !== 'Not specified'
  );
  const deepQuestions = (situations?.deepQuestions || []).filter((dq) => Boolean(dq?.answer));
  const safeIdx = deepQuestions.length ? cardIdx % deepQuestions.length : 0;
  const activeDeep = deepQuestions[safeIdx];

  if (visibleScenarios.length === 0 && deepQuestions.length === 0) {
    return (
      <section className="bg-white border border-[#E2E8F0] rounded-2xl p-6 text-sm text-[#64748B]">
        No situational answers shared yet.
      </section>
    );
  }

  return (
    <section className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="font-display text-2xl font-semibold text-[#0F172A]">
            Real-Life Situations
          </h2>
          <p className="text-xs text-[#64748B]">
            Guess their answer, then tap any card to reveal how they respond.
          </p>
        </div>
      </div>

      {/* Core Guess-Their-Answer Tap-to-Reveal Cards */}
      <div className="grid sm:grid-cols-2 gap-3">
        {visibleScenarios.map((meta) => {
          const Icon = meta.icon;
          const answer = situations[meta.key];
          const viewerAnswer = viewerSituations?.[meta.key];
          const sameChoice = Boolean(viewerAnswer && viewerAnswer === answer);
          const isRevealed = Boolean(revealedKeys[meta.key]);

          return (
            <motion.div
              key={meta.key}
              whileHover={{ y: -2 }}
              className={`text-left rounded-2xl border p-4 transition-all bg-gradient-to-br ${
                isRevealed ? `${meta.accent} shadow-sm` : 'from-white to-slate-50/60 border-[#E2E8F0] hover:border-slate-300'
              }`}
            >
              <button
                type="button"
                onClick={() => setRevealedKeys((prev) => ({ ...prev, [meta.key]: !prev[meta.key] }))}
                className="w-full text-left"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2.5">
                    <span className="w-9 h-9 rounded-xl bg-white border border-slate-200/80 flex items-center justify-center flex-shrink-0 shadow-2xs">
                      <Icon className="w-4 h-4 text-[#0F172A]" aria-hidden="true" />
                    </span>
                    <div>
                      <p className="text-xs font-semibold text-[#64748B]">{meta.title}</p>
                      <p className="text-xs text-[#475569] mt-0.5">{meta.prompt}</p>
                    </div>
                  </div>
                  {isRevealed && sameChoice && (
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 text-[10px] font-semibold flex-shrink-0">
                      <CheckCircle2 className="w-3 h-3" aria-hidden="true" />
                      Same
                    </span>
                  )}
                </div>

                <div className="mt-3 pt-2.5 border-t border-slate-200/70">
                  {isRevealed ? (
                    <p className="text-sm font-semibold text-[#0F172A]">{answer}</p>
                  ) : (
                    <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#1D4ED8]">
                      <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
                      Guess their answer · Tap to reveal
                    </span>
                  )}
                </div>
              </button>

              {isRevealed && onAskAbout && (
                <div className="mt-2.5 flex justify-end">
                  <button
                    type="button"
                    onClick={() => onAskAbout(`About "${meta.title}": I'd love to hear why you picked "${answer}"!`)}
                    className="px-3 py-1 rounded-full bg-white border border-[#E2E8F0] hover:bg-[#0F172A] hover:text-white text-[11px] font-semibold text-[#0F172A] transition-colors"
                  >
                    Ask about this
                  </button>
                </div>
              )}
            </motion.div>
          );
        })}
      </div>

      {/* Interactive Deep Questions Deck / Grid */}
      {deepQuestions.length > 0 && (
        <div className="rounded-2xl border border-[#E2E8F0] bg-white p-5 space-y-4 shadow-2xs">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-[#64748B]">
                Situational Q&amp;A ({deepQuestions.length})
              </p>
            </div>
            <div className="inline-flex items-center rounded-full bg-[#F1F5F9] p-1 border border-[#E2E8F0]">
              <button
                type="button"
                onClick={() => setDeckMode('deck')}
                className={`inline-flex items-center gap-1 px-3 py-1 rounded-full text-xs font-semibold transition-colors ${
                  deckMode === 'deck' ? 'bg-[#0F172A] text-white' : 'text-[#475569]'
                }`}
              >
                <Layers className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Card Deck</span>
              </button>
              <button
                type="button"
                onClick={() => setDeckMode('grid')}
                className={`inline-flex items-center gap-1 px-3 py-1 rounded-full text-xs font-semibold transition-colors ${
                  deckMode === 'grid' ? 'bg-[#0F172A] text-white' : 'text-[#475569]'
                }`}
              >
                <LayoutGrid className="w-3.5 h-3.5" aria-hidden="true" />
                <span>All</span>
              </button>
            </div>
          </div>

          {deckMode === 'deck' && activeDeep ? (
            <div className="space-y-4">
              <AnimatePresence mode="wait">
                <motion.div
                  key={safeIdx}
                  initial={{ opacity: 0, x: 18 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -18 }}
                  transition={{ duration: 0.18 }}
                  className="rounded-xl bg-gradient-to-br from-[#F8FAFC] to-[#EFF6FF]/60 border border-[#E2E8F0] p-5 space-y-2.5"
                >
                  <span className="inline-block text-[11px] font-semibold text-[#1D4ED8] bg-[#DBEAFE] px-2.5 py-0.5 rounded-full">
                    Question {safeIdx + 1} of {deepQuestions.length}
                  </span>
                  <p className="text-sm font-medium text-[#334155] leading-relaxed">
                    {activeDeep.question}
                  </p>
                  <p className="font-display text-lg font-semibold text-[#0F172A]">
                    &ldquo;{activeDeep.answer}&rdquo;
                  </p>
                </motion.div>
              </AnimatePresence>

              <div className="flex items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={() =>
                    setCardIdx((i) => (i - 1 + deepQuestions.length) % deepQuestions.length)
                  }
                  className="inline-flex items-center gap-1 px-3.5 py-2 rounded-full border border-[#E2E8F0] bg-white hover:bg-[#F8FAFC] text-xs font-semibold text-[#0F172A]"
                >
                  <ChevronLeft className="w-4 h-4" aria-hidden="true" />
                  <span>Prev</span>
                </button>

                <div className="flex items-center gap-1 overflow-x-auto max-w-[200px] sm:max-w-xs py-1">
                  {deepQuestions.map((_, i) => (
                    <button
                      key={i}
                      type="button"
                      onClick={() => setCardIdx(i)}
                      aria-label={`Question ${i + 1}`}
                      className={`h-2 rounded-full transition-all ${
                        i === safeIdx ? 'w-5 bg-[#0F172A]' : 'w-2 bg-[#CBD5E1]'
                      }`}
                    />
                  ))}
                </div>

                <button
                  type="button"
                  onClick={() => setCardIdx((i) => (i + 1) % deepQuestions.length)}
                  className="inline-flex items-center gap-1 px-3.5 py-2 rounded-full bg-[#0F172A] hover:bg-[#1E293B] text-white text-xs font-semibold"
                >
                  <span>Next</span>
                  <ChevronRight className="w-4 h-4" aria-hidden="true" />
                </button>
              </div>
            </div>
          ) : (
            <div className="grid sm:grid-cols-2 gap-3">
              {deepQuestions.map((dq, idx) => (
                <div key={idx} className="rounded-xl bg-[#F8FAFC] border border-[#E2E8F0] p-4">
                  <p className="text-xs text-[#64748B]">{dq.question}</p>
                  <p className="text-sm font-semibold text-[#0F172A] mt-1">{dq.answer}</p>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </section>
  );
}
