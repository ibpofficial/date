import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Car,
  Dumbbell,
  Film,
  Code2,
  Music,
  Utensils,
  Brain,
  Mountain,
  Camera,
  Trophy,
  Palette,
  Headphones,
  Check,
} from 'lucide-react';
import {
  HUMOR_STYLES,
  THIS_OR_THAT_PAIRS,
  INTEREST_TILES,
  GREEN_FLAGS,
} from './vibeData';

export function HumorDialScreen({ value, onSelect }) {
  return (
    <div className="space-y-6">
      <div className="space-y-1">
        <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
          05 · Humor Dial
        </span>
        <h2 className="font-display text-2xl font-semibold text-slate-900">
          What actually makes you laugh?
        </h2>
      </div>

      <div className="relative bg-slate-100/90 p-1.5 rounded-2xl border border-slate-200 space-y-1.5">
        {HUMOR_STYLES.map((item) => {
          const selected = value === item.id;
          return (
            <motion.button
              key={item.id}
              type="button"
              whileTap={{ scale: 0.98 }}
              onClick={() => onSelect(item.id)}
              className="relative w-full text-left px-4 py-4 rounded-xl z-10 flex items-center justify-between transition-colors"
            >
              {selected && (
                <motion.div
                  layoutId="humor-pill"
                  transition={{ type: 'spring', stiffness: 400, damping: 30 }}
                  className="absolute inset-0 bg-white rounded-xl shadow-sm border border-slate-200 -z-10"
                />
              )}
              <div>
                <p className="font-display text-lg font-semibold text-slate-900">{item.label}</p>
                <p className="text-xs text-slate-500">{item.desc}</p>
              </div>
              {selected && (
                <span className="w-6 h-6 rounded-full bg-slate-900 text-white flex items-center justify-center">
                  <Check className="w-3.5 h-3.5" aria-hidden="true" />
                </span>
              )}
            </motion.button>
          );
        })}
      </div>
    </div>
  );
}

export function ThisOrThatScreen({ answers, onComplete }) {
  const [pairIdx, setPairIdx] = useState(0);
  const pair = THIS_OR_THAT_PAIRS[pairIdx];

  const handlePick = (choiceId) => {
    const updated = { ...answers, [pair.id]: choiceId };
    if (pairIdx < THIS_OR_THAT_PAIRS.length - 1) {
      setTimeout(() => setPairIdx((i) => i + 1), 180);
      onComplete(updated, false);
    } else {
      onComplete(updated, true);
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
          06 · Rapid-Fire This or That
        </span>
        <span className="text-xs font-semibold text-slate-600">
          {pairIdx + 1} / {THIS_OR_THAT_PAIRS.length}
        </span>
      </div>

      <AnimatePresence mode="wait">
        <motion.div
          key={pair.id}
          initial={{ opacity: 0, x: 24 }}
          animate={{ opacity: 1, x: 0 }}
          exit={{ opacity: 0, x: -24 }}
          transition={{ duration: 0.22 }}
          className="relative grid grid-cols-1 gap-3"
        >
          <motion.button
            type="button"
            whileTap={{ scale: 0.97 }}
            onClick={() => handlePick(pair.left.id)}
            className={`h-44 rounded-2xl bg-gradient-to-br ${pair.left.gradient} border p-6 flex items-center justify-center text-center transition-all ${
              answers[pair.id] === pair.left.id ? 'border-slate-900 ring-2 ring-slate-900/20' : 'border-white/80'
            }`}
          >
            <span className="font-display text-2xl font-semibold text-slate-900">
              {pair.left.label}
            </span>
          </motion.button>

          <div className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 z-10 w-10 h-10 rounded-full bg-slate-900 text-white text-xs font-bold flex items-center justify-center shadow-md border-2 border-white">
            OR
          </div>

          <motion.button
            type="button"
            whileTap={{ scale: 0.97 }}
            onClick={() => handlePick(pair.right.id)}
            className={`h-44 rounded-2xl bg-gradient-to-br ${pair.right.gradient} border p-6 flex items-center justify-center text-center transition-all ${
              answers[pair.id] === pair.right.id ? 'border-slate-900 ring-2 ring-slate-900/20' : 'border-white/80'
            }`}
          >
            <span className="font-display text-2xl font-semibold text-slate-900">
              {pair.right.label}
            </span>
          </motion.button>
        </motion.div>
      </AnimatePresence>
    </div>
  );
}

const TILE_ICONS = {
  drives: Car,
  gym: Dumbbell,
  cinema: Film,
  building: Code2,
  music: Music,
  food: Utensils,
  psychology: Brain,
  travel: Mountain,
  photo: Camera,
  games: Trophy,
  diy: Palette,
  podcasts: Headphones,
};

export function LoseTrackScreen({ selected, onToggle, onNext }) {
  const canContinue = selected.length >= 2;

  return (
    <div className="space-y-4">
      <div className="space-y-1">
        <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
          07 · Lose Track of Time
        </span>
        <h2 className="font-display text-2xl font-semibold text-slate-900">
          Pick up to 4 things you get lost in
        </h2>
      </div>

      <div className="grid grid-cols-3 gap-2">
        {INTEREST_TILES.map((tile) => {
          const Icon = TILE_ICONS[tile.id];
          const isSelected = selected.includes(tile.id);
          return (
            <motion.button
              key={tile.id}
              type="button"
              whileTap={{ scale: 0.96 }}
              onClick={() => onToggle(tile.id)}
              className={`p-3 rounded-xl border text-left flex flex-col justify-between gap-2 min-h-[78px] transition-all ${
                isSelected
                  ? 'bg-slate-900 text-white border-slate-900 shadow-sm'
                  : 'bg-white/80 text-slate-800 border-slate-200 hover:border-slate-300'
              }`}
            >
              <Icon className="w-4 h-4" aria-hidden="true" />
              <span className="text-[11px] font-medium leading-tight">{tile.label}</span>
            </motion.button>
          );
        })}
      </div>

      <motion.button
        type="button"
        disabled={!canContinue}
        whileTap={canContinue ? { scale: 0.97 } : undefined}
        onClick={onNext}
        className="w-full py-3.5 rounded-xl bg-slate-900 hover:bg-slate-800 disabled:opacity-40 text-white text-sm font-semibold min-h-[48px] transition-colors"
      >
        Continue ({selected.length} / 4 selected)
      </motion.button>
    </div>
  );
}

export function GreenFlagsScreen({ selected, onToggle, onFinish }) {
  return (
    <div className="space-y-6">
      <div className="space-y-1">
        <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
          08 · First Green Flag
        </span>
        <h2 className="font-display text-2xl font-semibold text-slate-900">
          What do you notice first? (Pick up to 2)
        </h2>
      </div>

      <div className="flex flex-wrap gap-2.5">
        {GREEN_FLAGS.map((flag) => {
          const isSelected = selected.includes(flag);
          return (
            <motion.button
              key={flag}
              type="button"
              whileTap={{ scale: 0.95 }}
              onClick={() => onToggle(flag)}
              className={`px-4 py-2.5 rounded-full text-sm font-medium border transition-all min-h-[44px] ${
                isSelected
                  ? 'bg-slate-900 text-white border-slate-900 shadow-sm'
                  : 'bg-white/85 text-slate-800 border-slate-200 hover:border-slate-400'
              }`}
            >
              {flag}
            </motion.button>
          );
        })}
      </div>

      <motion.button
        type="button"
        disabled={selected.length === 0}
        whileTap={selected.length > 0 ? { scale: 0.97 } : undefined}
        onClick={onFinish}
        className="w-full py-3.5 rounded-xl bg-slate-900 hover:bg-slate-800 disabled:opacity-40 text-white text-sm font-semibold min-h-[48px] transition-colors"
      >
        Reveal My Vibe Card
      </motion.button>
    </div>
  );
}
