import { useRef, useState } from 'react';
import { motion, useMotionValue, useTransform } from 'framer-motion';
import { Home, Smartphone, Sparkles, HeartHandshake, Flame, X, Check, Disc3 } from 'lucide-react';
import {
  AFFECTION_MOMENTS,
  DEALBREAKER_CARDS,
  NIGHT_TOPICS,
  getCompassLabel,
} from './vibeData';

const AFFECTION_ICONS = {
  'reached-home': Home,
  'phone-down': Smartphone,
  'tiny-details': Sparkles,
  'silent-hug': HeartHandshake,
  'hype-person': Flame,
};

export function AffectionScreen({ selected, onToggle, onNext }) {
  return (
    <div className="space-y-4">
      <div className="space-y-1">
        <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
          SCENARIO 05 · Affection (Pick up to 2)
        </span>
        <h2 className="font-display text-xl font-semibold text-slate-900">
          What kind of affection hits different?
        </h2>
      </div>

      <div className="grid grid-cols-2 gap-2.5">
        {AFFECTION_MOMENTS.map((item, idx) => {
          const Icon = AFFECTION_ICONS[item.id];
          const isSelected = selected.includes(item.id);
          return (
            <motion.button
              key={item.id}
              type="button"
              whileTap={{ scale: 0.96 }}
              onClick={() => onToggle(item.id)}
              className={`p-3.5 rounded-2xl border text-left flex flex-col justify-between gap-3 min-h-[104px] transition-all ${
                idx === 4 ? 'col-span-2' : ''
              } ${
                isSelected
                  ? 'bg-slate-900 text-white border-slate-900 shadow-sm'
                  : 'bg-white/85 text-slate-800 border-slate-200 hover:border-slate-300'
              }`}
            >
              <div className="flex items-center justify-between">
                <Icon className="w-4 h-4" aria-hidden="true" />
                {isSelected && <Check className="w-4 h-4" aria-hidden="true" />}
              </div>
              <span className="text-xs font-semibold leading-snug">{item.label}</span>
            </motion.button>
          );
        })}
      </div>

      <motion.button
        type="button"
        disabled={selected.length === 0}
        whileTap={selected.length > 0 ? { scale: 0.97 } : undefined}
        onClick={onNext}
        className="w-full py-3.5 rounded-xl bg-slate-900 hover:bg-slate-800 disabled:opacity-40 text-white text-sm font-semibold min-h-[48px]"
      >
        Continue ({selected.length} / 2 selected)
      </motion.button>
    </div>
  );
}

export function LifeCompassScreen({ value, onChange, onLockIn }) {
  const padRef = useRef(null);
  const coords = value || { x: 65, y: 35 };

  const updateFromPointer = (clientX, clientY) => {
    if (!padRef.current) return;
    const rect = padRef.current.getBoundingClientRect();
    const x = Math.round(Math.max(0, Math.min(100, ((clientX - rect.left) / rect.width) * 100)));
    const y = Math.round(Math.max(0, Math.min(100, ((clientY - rect.top) / rect.height) * 100)));
    onChange({ x, y });
  };

  return (
    <div className="space-y-4">
      <div className="space-y-1">
        <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
          SCENARIO 06 · Life Compass
        </span>
        <h2 className="font-display text-xl font-semibold text-slate-900">
          Tap or drag where you stand
        </h2>
      </div>

      <div className="space-y-2">
        <div className="text-center text-[11px] font-semibold text-slate-600">Heart-Led</div>
        <div className="flex items-center gap-2">
          <span className="text-[10px] font-semibold text-slate-500 w-12 text-right leading-tight">
            Live in Moment
          </span>

          <div
            ref={padRef}
            role="slider"
            tabIndex={0}
            aria-label="Life Compass 2D Quadrant"
            aria-valuetext={getCompassLabel(coords.x, coords.y)}
            onPointerDown={(e) => {
              e.currentTarget.setPointerCapture(e.pointerId);
              updateFromPointer(e.clientX, e.clientY);
            }}
            onPointerMove={(e) => {
              if (e.buttons > 0) updateFromPointer(e.clientX, e.clientY);
            }}
            className="relative flex-1 aspect-square max-h-[240px] rounded-2xl bg-white/80 backdrop-blur-md border border-slate-300 cursor-crosshair touch-none overflow-hidden"
          >
            {/* Crosshairs */}
            <div className="absolute inset-x-0 top-1/2 h-px bg-slate-200 pointer-events-none" />
            <div className="absolute inset-y-0 left-1/2 w-px bg-slate-200 pointer-events-none" />

            {/* Tactile Glowing Orb */}
            <div
              className="absolute w-7 h-7 -ml-3.5 -mt-3.5 rounded-full bg-slate-900 border-2 border-white shadow-lg pointer-events-none transition-transform duration-75"
              style={{ left: `${coords.x}%`, top: `${coords.y}%` }}
            />
          </div>

          <span className="text-[10px] font-semibold text-slate-500 w-12 leading-tight">
            Build an Empire
          </span>
        </div>
        <div className="text-center text-[11px] font-semibold text-slate-600">Head-Led</div>
      </div>

      <p className="text-center text-xs font-semibold text-slate-800 bg-white/80 border border-slate-200 rounded-xl py-2 px-3">
        {getCompassLabel(coords.x, coords.y)}
      </p>

      <motion.button
        type="button"
        whileTap={{ scale: 0.97 }}
        onClick={onLockIn}
        className="w-full py-3.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-sm font-semibold min-h-[48px]"
      >
        Lock In
      </motion.button>
    </div>
  );
}

export function DealbreakerDeckScreen({ answers, onResolve }) {
  const [cardIdx, setCardIdx] = useState(0);
  const x = useMotionValue(0);
  const rotate = useTransform(x, [-140, 140], [-10, 10]);
  const passOpacity = useTransform(x, [-110, -20], [1, 0]);
  const fineOpacity = useTransform(x, [20, 110], [0, 1]);

  const card = DEALBREAKER_CARDS[cardIdx];

  const handleChoice = (verdict) => {
    const nextAnswers = { ...answers, [card.id]: verdict };
    const isLast = cardIdx >= DEALBREAKER_CARDS.length - 1;
    if (!isLast) {
      x.set(0);
      setCardIdx((i) => i + 1);
    }
    onResolve(nextAnswers, isLast);
  };

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
          SCENARIO 07 · Dealbreaker Deck
        </span>
        <span className="text-xs font-semibold text-slate-600">
          {cardIdx + 1} / {DEALBREAKER_CARDS.length}
        </span>
      </div>

      <div className="relative h-64 flex items-center justify-center">
        <motion.div
          key={card.id}
          drag="x"
          dragConstraints={{ left: 0, right: 0 }}
          style={{ x, rotate }}
          onDragEnd={(_, info) => {
            if (info.offset.x < -80) handleChoice('pass');
            else if (info.offset.x > 80) handleChoice('fine');
          }}
          className="w-full h-56 rounded-2xl bg-white/95 border border-slate-200 shadow-lg p-6 flex flex-col items-center justify-center text-center cursor-grab active:cursor-grabbing relative select-none"
        >
          <motion.span
            style={{ opacity: passOpacity }}
            className="absolute top-4 left-4 px-2.5 py-1 rounded-lg bg-rose-100 text-rose-700 text-xs font-bold border border-rose-300"
          >
            INSTANT PASS
          </motion.span>
          <motion.span
            style={{ opacity: fineOpacity }}
            className="absolute top-4 right-4 px-2.5 py-1 rounded-lg bg-emerald-100 text-emerald-700 text-xs font-bold border border-emerald-300"
          >
            NO BIG DEAL
          </motion.span>

          <p className="font-display text-xl font-semibold text-slate-900 leading-snug">
            &ldquo;{card.prompt}&rdquo;
          </p>
          <p className="text-[11px] text-slate-400 mt-4">Swipe left/right or tap below</p>
        </motion.div>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <motion.button
          type="button"
          whileTap={{ scale: 0.97 }}
          onClick={() => handleChoice('pass')}
          className="py-3.5 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 text-sm font-semibold min-h-[48px] flex items-center justify-center gap-2"
        >
          <X className="w-4 h-4" aria-hidden="true" />
          <span>Pass</span>
        </motion.button>
        <motion.button
          type="button"
          whileTap={{ scale: 0.97 }}
          onClick={() => handleChoice('fine')}
          className="py-3.5 rounded-xl bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-200 text-sm font-semibold min-h-[48px] flex items-center justify-center gap-2"
        >
          <Check className="w-4 h-4" aria-hidden="true" />
          <span>Fine</span>
        </motion.button>
      </div>
    </div>
  );
}

export function MidnightTopicScreen({ value, onSelect }) {
  return (
    <div className="space-y-4">
      <div className="space-y-1">
        <span className="text-xs font-semibold uppercase tracking-wider text-indigo-300">
          SCENARIO 08 · 1:30 AM Rabbit Hole
        </span>
        <h2 className="font-display text-xl font-semibold text-white">
          It&apos;s 1:30 AM and neither of you is sleepy. What topic takes over?
        </h2>
      </div>

      <div className="space-y-2.5">
        {NIGHT_TOPICS.map((topic) => {
          const selected = value === topic.id;
          return (
            <motion.button
              key={topic.id}
              type="button"
              whileTap={{ scale: 0.97 }}
              onClick={() => onSelect(topic.id)}
              className={`w-full text-left p-4 rounded-2xl bg-slate-900/75 backdrop-blur-md border transition-all flex items-center gap-3.5 min-h-[68px] ${
                selected
                  ? 'border-indigo-400 ring-2 ring-indigo-400/30 text-white'
                  : 'border-white/15 text-slate-100 hover:border-white/30'
              }`}
            >
              <Disc3 className="w-5 h-5 text-indigo-300 flex-shrink-0" aria-hidden="true" />
              <span className="font-display text-base font-medium flex-1">{topic.title}</span>
              {selected && <Check className="w-4 h-4 text-indigo-300" aria-hidden="true" />}
            </motion.button>
          );
        })}
      </div>
    </div>
  );
}
