import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { Sparkles, RotateCcw, Copy, Check, Code, BadgeCheck } from 'lucide-react';
import {
  computeArchetype,
  getCompassLabel,
  TEXTING_RHYTHMS,
  HUMOR_STYLES,
  ARGUMENT_NOTIFICATIONS,
  TRUST_STAGES,
  AFFECTION_MOMENTS,
  NIGHT_TOPICS,
} from './vibeData';

export default function VibeResultCard({ answers, chapter2Completed, onConfirm, onRetake }) {
  const [reading, setReading] = useState(true);
  const [showJson, setShowJson] = useState(false);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    const t = setTimeout(() => setReading(false), 1200);
    return () => clearTimeout(t);
  }, []);

  if (reading) {
    return (
      <div className="py-20 text-center space-y-4">
        <motion.div
          animate={{ scale: [1, 1.12, 1], rotate: [0, 8, -8, 0] }}
          transition={{ duration: 1.1, repeat: Infinity }}
          className="w-14 h-14 rounded-2xl bg-slate-900 text-white mx-auto flex items-center justify-center"
        >
          <Sparkles className="w-6 h-6" aria-hidden="true" />
        </motion.div>
        <p className="font-display text-2xl font-semibold text-slate-900">Reading your vibe...</p>
        <p className="text-xs text-slate-500">Building your compatibility &amp; relationship DNA</p>
      </div>
    );
  }

  const archetype = computeArchetype(answers);
  const textingLabel = TEXTING_RHYTHMS.find((t) => t.id === answers.textingRhythm)?.title || 'Slow & Deep';
  const humorLabel = HUMOR_STYLES.find((h) => h.id === answers.humor)?.label || 'Wholesome & Goofy';
  const conflictLabel =
    ARGUMENT_NOTIFICATIONS.find((a) => a.id === answers.argumentResponse)?.tag || 'Calm Communicator';
  const trustLabel = TRUST_STAGES.find((t) => t.stage === answers.trustPace)?.title || 'Layered';
  const affectionLabel =
    AFFECTION_MOMENTS.find((a) => a.id === answers.affection?.[0])?.label || 'Thoughtful Check-Ins';
  const nightLabel = NIGHT_TOPICS.find((n) => n.id === answers.midnightTopic)?.title || 'Deep Lore';
  const compass = answers.lifeCompass || { x: 65, y: 35 };

  const structuredPayload = {
    archetype,
    deepMatchVerified: chapter2Completed,
    vibe: {
      fridayScene: answers.fridayScene,
      socialBattery: answers.socialBattery,
      textingRhythm: answers.textingRhythm,
      humor: answers.humor,
      thisOrThat: answers.thisOrThat,
      interests: answers.interests,
      greenFlags: answers.greenFlags,
    },
    scenarios: {
      raincheck: answers.raincheck,
      argumentResponse: answers.argumentResponse,
      awkwardSilence: answers.awkwardSilence,
      midnightTopic: answers.midnightTopic,
    },
    emotionalProfile: {
      emotionalReflex: answers.emotionalReflex,
      trustPace: answers.trustPace,
      affection: answers.affection,
    },
    lifeCompass: compass,
    dealbreakers: answers.dealbreakers,
    deepQuestions: answers.deepQuestions || {},
  };

  const handleCopyJson = async () => {
    try {
      await navigator.clipboard.writeText(JSON.stringify(structuredPayload, null, 2));
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Ignore clipboard errors
    }
  };

  return (
    <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} className="space-y-4">
      <div className="rounded-2xl bg-white/90 backdrop-blur-md border border-slate-200 p-5 space-y-4 shadow-sm">
        <div className="flex items-start justify-between gap-2">
          <div>
            <span className="inline-flex items-center gap-1 text-[11px] font-semibold uppercase tracking-wider text-blue-700 bg-blue-50 px-2.5 py-0.5 rounded-full">
              <Sparkles className="w-3 h-3" aria-hidden="true" />
              User Vibe Card
            </span>
            <h2 className="font-display text-2xl font-semibold text-slate-900 mt-1.5">
              {archetype}
            </h2>
            <p className="text-xs text-slate-500">
              {textingLabel} · {humorLabel}
            </p>
          </div>
          {chapter2Completed && (
            <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-700 bg-emerald-50 border border-emerald-200 px-2.5 py-1 rounded-full flex-shrink-0">
              <BadgeCheck className="w-3.5 h-3.5" aria-hidden="true" />
              Deep Match
            </span>
          )}
        </div>

        {/* Social Battery Meter */}
        <div className="space-y-1">
          <div className="flex justify-between text-xs font-medium text-slate-700">
            <span>Social Battery</span>
            <span>{answers.socialBattery}%</span>
          </div>
          <div className="h-2 w-full bg-slate-100 rounded-full overflow-hidden">
            <div className="h-full bg-slate-900 rounded-full" style={{ width: `${answers.socialBattery}%` }} />
          </div>
        </div>

        {/* Mini 2D Life Compass Dot */}
        {chapter2Completed && (
          <div className="flex items-center gap-3.5 p-3 rounded-xl bg-slate-50 border border-slate-200">
            <div className="relative w-14 h-14 rounded-lg bg-white border border-slate-200 flex-shrink-0">
              <div className="absolute inset-x-0 top-1/2 h-px bg-slate-200" />
              <div className="absolute inset-y-0 left-1/2 w-px bg-slate-200" />
              <div
                className="absolute w-3 h-3 -ml-1.5 -mt-1.5 rounded-full bg-slate-900"
                style={{ left: `${compass.x}%`, top: `${compass.y}%` }}
              />
            </div>
            <div className="min-w-0">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                Life Compass
              </p>
              <p className="text-xs font-semibold text-slate-900 leading-snug">
                {getCompassLabel(compass.x, compass.y)}
              </p>
            </div>
          </div>
        )}

        {/* Relationship DNA Pills */}
        <div className="space-y-1.5">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
            Relationship DNA
          </p>
          <div className="flex flex-wrap gap-1.5">
            <span className="px-2.5 py-1 rounded-full bg-slate-100 text-slate-800 text-[11px] font-medium">
              {conflictLabel}
            </span>
            <span className="px-2.5 py-1 rounded-full bg-slate-100 text-slate-800 text-[11px] font-medium">
              Trust: {trustLabel}
            </span>
            <span className="px-2.5 py-1 rounded-full bg-slate-100 text-slate-800 text-[11px] font-medium">
              {affectionLabel}
            </span>
            {chapter2Completed && (
              <span className="px-2.5 py-1 rounded-full bg-indigo-50 text-indigo-800 text-[11px] font-medium">
                1:30 AM: {nightLabel}
              </span>
            )}
          </div>
        </div>
      </div>

      <div className="flex gap-2.5">
        <motion.button
          type="button"
          whileTap={{ scale: 0.97 }}
          onClick={onRetake}
          className="px-4 py-3 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-sm font-medium min-h-[46px] inline-flex items-center gap-1.5"
        >
          <RotateCcw className="w-4 h-4" aria-hidden="true" />
          <span>Retake</span>
        </motion.button>
        <motion.button
          type="button"
          whileTap={{ scale: 0.97 }}
          onClick={() => onConfirm(structuredPayload)}
          className="flex-1 py-3 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-sm font-semibold min-h-[46px]"
        >
          Looks Like Me (Continue)
        </motion.button>
      </div>

      <div>
        <button
          type="button"
          onClick={() => setShowJson((v) => !v)}
          className="inline-flex items-center gap-1.5 text-xs text-slate-500 hover:text-slate-800"
        >
          <Code className="w-3.5 h-3.5" aria-hidden="true" />
          <span>{showJson ? 'Hide JSON Profile' : 'Copy JSON Profile'}</span>
        </button>

        {showJson && (
          <div className="mt-2 rounded-xl bg-slate-900 text-slate-100 p-3 text-[11px] space-y-2">
            <div className="flex justify-end">
              <button
                type="button"
                onClick={handleCopyJson}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-white/10 hover:bg-white/20 text-xs"
              >
                {copied ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
                <span>{copied ? 'Copied' : 'Copy JSON'}</span>
              </button>
            </div>
            <pre className="overflow-x-auto max-h-44">{JSON.stringify(structuredPayload, null, 2)}</pre>
          </div>
        )}
      </div>
    </motion.div>
  );
}
