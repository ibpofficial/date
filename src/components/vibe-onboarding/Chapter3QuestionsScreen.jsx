import { useState } from 'react';
import { motion } from 'framer-motion';
import { Check, Sparkles } from 'lucide-react';
import { generateUniqueSituationalQuestion } from '../../services/geminiService';
import {
  LIKES_QUESTIONS,
  SITUATIONAL_QUESTIONS,
  RELATIONSHIP_QUESTIONS,
} from '../../data/onboardingQuestions';

const ALL_QUESTIONS = [
  ...LIKES_QUESTIONS.map((q) => ({ ...q, group: 'Likes & Lifestyle' })),
  ...SITUATIONAL_QUESTIONS.map((q) => ({ ...q, group: 'Situational' })),
  ...RELATIONSHIP_QUESTIONS.map((q) => ({ ...q, group: 'Expectations' })),
];

export default function Chapter3QuestionsScreen({ answers, onUpdate, onFinish }) {
  const [idx, setIdx] = useState(0);
  const [aiQuestion, setAiQuestion] = useState(null);
  const [loadingAi, setLoadingAi] = useState(false);

  const current = aiQuestion ? { id: 'ai_unique', group: 'AI Personalized', ...aiQuestion } : ALL_QUESTIONS[idx];
  const selectedVal = answers[current.id];

  const handleFetchAiQuestion = async () => {
    if (loadingAi) return;
    setLoadingAi(true);
    const q = await generateUniqueSituationalQuestion('emotional_intelligence');
    setAiQuestion(q);
    setLoadingAi(false);
  };

  const handleSelect = (opt) => {
    const next = { ...answers, [current.id]: opt };
    onUpdate(next);
    if (!current.followUpTrigger || opt !== current.followUpTrigger) {
      if (idx < ALL_QUESTIONS.length - 1) {
        setTimeout(() => setIdx((i) => i + 1), 220);
      }
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
          {current.group} · {aiQuestion ? 'Unique' : `${idx + 1} / ${ALL_QUESTIONS.length}`}
        </span>
        <div className="flex items-center gap-2">
          <button
            type="button"
            disabled={loadingAi}
            onClick={handleFetchAiQuestion}
            className="inline-flex items-center gap-1 text-xs font-semibold text-blue-700 hover:underline disabled:opacity-50"
          >
            <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
            <span>{loadingAi ? 'Generating...' : 'AI Fresh Question'}</span>
          </button>
        </div>
      </div>

      <h2 className="font-display text-xl font-semibold text-slate-900 leading-snug">
        {current.question}
      </h2>

      <div className="space-y-2">
        {current.options.map((opt) => {
          const isSelected = selectedVal === opt;
          return (
            <motion.button
              key={opt}
              type="button"
              whileTap={{ scale: 0.97 }}
              onClick={() => handleSelect(opt)}
              className={`w-full text-left px-3.5 py-3 rounded-xl text-xs border transition-all min-h-[44px] flex items-center justify-between ${
                isSelected
                  ? 'bg-slate-900 text-white border-slate-900 font-medium'
                  : 'bg-white/85 text-slate-800 border-slate-200 hover:border-slate-300'
              }`}
            >
              <span>{opt}</span>
              {isSelected && <Check className="w-3.5 h-3.5 flex-shrink-0" aria-hidden="true" />}
            </motion.button>
          );
        })}
      </div>

      {current.followUpTrigger && selectedVal === current.followUpTrigger && (
        <div className="p-3 rounded-xl bg-blue-50 border border-blue-200 space-y-2">
          <div className="flex items-center gap-1.5 text-[11px] font-semibold text-blue-800">
            <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
            <span>{current.followUpQuestion}</span>
          </div>
          <div className="grid grid-cols-2 gap-1.5">
            {current.followUpOptions.map((fOpt) => (
              <button
                key={fOpt}
                type="button"
                onClick={() => {
                  onUpdate({ ...answers, [`${current.id}_followup`]: fOpt });
                  if (idx < ALL_QUESTIONS.length - 1) {
                    setTimeout(() => setIdx((i) => i + 1), 180);
                  }
                }}
                className={`px-2.5 py-1.5 rounded-lg text-[11px] border text-left ${
                  answers[`${current.id}_followup`] === fOpt
                    ? 'bg-slate-900 text-white border-slate-900'
                    : 'bg-white text-slate-800 border-slate-200'
                }`}
              >
                {fOpt}
              </button>
            ))}
          </div>
        </div>
      )}

      <div className="flex items-center justify-between pt-2">
        <button
          type="button"
          disabled={idx === 0}
          onClick={() => setIdx((i) => i - 1)}
          className="px-3 py-2 rounded-lg border border-slate-200 bg-white text-xs font-medium text-slate-700 disabled:opacity-40"
        >
          Prev
        </button>

        {idx < ALL_QUESTIONS.length - 1 ? (
          <button
            type="button"
            disabled={!selectedVal}
            onClick={() => setIdx((i) => i + 1)}
            className="px-4 py-2 rounded-lg bg-slate-900 text-white text-xs font-medium disabled:opacity-40"
          >
            Next Question
          </button>
        ) : (
          <button
            type="button"
            disabled={!selectedVal}
            onClick={onFinish}
            className="px-5 py-2 rounded-lg bg-slate-900 text-white text-xs font-semibold disabled:opacity-40"
          >
            Generate Vibe Card
          </button>
        )}
      </div>
    </div>
  );
}
