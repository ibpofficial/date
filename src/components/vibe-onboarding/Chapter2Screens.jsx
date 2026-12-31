import { motion } from 'framer-motion';
import {
  CloudRain,
  Umbrella,
  Coffee,
  CalendarClock,
  Check,
  MessageCircleQuestion,
  Smile,
  Wine,
  Lock,
  DoorOpen,
  Sun,
  BookOpen,
} from 'lucide-react';
import {
  RAINCHECK_OPTIONS,
  ARGUMENT_NOTIFICATIONS,
  SILENCE_OPTIONS,
  TRUST_STAGES,
} from './vibeData';

const RAIN_ICONS = {
  improviser: CloudRain,
  backup: Umbrella,
  cozy: Coffee,
  reset: CalendarClock,
};

export function RaincheckScreen({ value, onSelect }) {
  return (
    <div className="space-y-4">
      <div className="space-y-1">
        <span className="inline-block px-2 py-0.5 rounded bg-slate-900 text-white text-[10px] font-bold tracking-wider">
          SCENARIO 01
        </span>
        <h2 className="font-display text-xl font-semibold text-slate-900">
          Heavy rain ruins your evening plans 20 minutes before leaving. Your move?
        </h2>
      </div>

      <div className="grid grid-cols-2 gap-3">
        {RAINCHECK_OPTIONS.map((item) => {
          const Icon = RAIN_ICONS[item.id];
          const selected = value === item.id;
          return (
            <motion.button
              key={item.id}
              type="button"
              whileTap={{ scale: 0.97 }}
              onClick={() => onSelect(item.id)}
              className={`text-left rounded-2xl p-3.5 bg-gradient-to-br ${item.gradient} border min-h-[154px] flex flex-col justify-between transition-all ${
                selected ? 'border-slate-900 ring-2 ring-slate-900/20' : 'border-white/80 hover:border-slate-300'
              }`}
            >
              <div className="flex items-center justify-between">
                <span className="w-8 h-8 rounded-xl bg-white/85 flex items-center justify-center text-slate-800">
                  <Icon className="w-4 h-4" aria-hidden="true" />
                </span>
                {selected && (
                  <span className="w-5 h-5 rounded-full bg-slate-900 text-white flex items-center justify-center">
                    <Check className="w-3 h-3" aria-hidden="true" />
                  </span>
                )}
              </div>
              <div className="space-y-1 pt-2">
                <p className="font-display text-sm font-semibold text-slate-900">{item.title}</p>
                <p className="text-[11px] text-slate-600 leading-snug">{item.caption}</p>
              </div>
            </motion.button>
          );
        })}
      </div>
    </div>
  );
}

export function ArgumentLockScreen({ value, onSelect }) {
  return (
    <div className="space-y-4">
      <div className="space-y-1">
        <span className="inline-block px-2 py-0.5 rounded bg-slate-900 text-white text-[10px] font-bold tracking-wider">
          SCENARIO 02
        </span>
        <h2 className="font-display text-xl font-semibold text-slate-900">
          1 hour after a heated disagreement, what do you want to see on your screen?
        </h2>
      </div>

      <div className="space-y-2.5">
        {ARGUMENT_NOTIFICATIONS.map((item) => {
          const selected = value === item.id;
          return (
            <motion.button
              key={item.id}
              type="button"
              whileTap={{ scale: 0.97 }}
              onClick={() => onSelect(item.id)}
              className={`w-full text-left p-3.5 rounded-2xl bg-white/80 backdrop-blur-md border transition-all space-y-1.5 ${
                selected ? 'border-slate-900 ring-2 ring-slate-900/15' : 'border-slate-200 hover:border-slate-300'
              }`}
            >
              <div className="flex items-center justify-between text-[11px] text-slate-500">
                <div className="flex items-center gap-2">
                  <span className="w-5 h-5 rounded-full bg-slate-900 text-white text-[10px] font-bold flex items-center justify-center">
                    U
                  </span>
                  <span className="font-semibold text-slate-700">{item.tag}</span>
                </div>
                <span>now</span>
              </div>
              <p className="text-xs font-medium text-slate-900 leading-snug pl-7">
                &ldquo;{item.message}&rdquo;
              </p>
            </motion.button>
          );
        })}
      </div>
    </div>
  );
}

const SILENCE_ICONS = {
  'weird-question': MessageCircleQuestion,
  'call-out': Smile,
  'embrace-silence': Wine,
};

export function AwkwardSilenceScreen({ value, onSelect }) {
  return (
    <div className="space-y-4">
      <div className="space-y-1">
        <span className="inline-block px-2 py-0.5 rounded bg-slate-900 text-white text-[10px] font-bold tracking-wider">
          SCENARIO 03
        </span>
        <h2 className="font-display text-xl font-semibold text-slate-900">
          15 minutes into meeting someone new, conversation hits a dead silence. You...
        </h2>
      </div>

      <div className="space-y-3">
        {SILENCE_OPTIONS.map((item) => {
          const Icon = SILENCE_ICONS[item.id];
          const selected = value === item.id;
          return (
            <motion.button
              key={item.id}
              type="button"
              whileTap={{ scale: 0.97 }}
              onClick={() => onSelect(item.id)}
              className={`w-full text-left p-4 rounded-2xl bg-white/85 backdrop-blur-md border transition-all flex items-center gap-3.5 min-h-[76px] ${
                selected ? 'border-slate-900 ring-2 ring-slate-900/15' : 'border-slate-200 hover:border-slate-300'
              }`}
            >
              <span className="w-10 h-10 rounded-xl bg-slate-100 text-slate-800 flex items-center justify-center flex-shrink-0">
                <Icon className="w-5 h-5" aria-hidden="true" />
              </span>
              <div className="flex-1">
                <p className="font-display text-base font-semibold text-slate-900">{item.title}</p>
                <p className="text-xs text-slate-500">{item.caption}</p>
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

const TRUST_ICONS = [Lock, DoorOpen, Sun, BookOpen];

export function TrustPaceScreen({ value, onChange, onNext }) {
  const idx = Math.max(0, Math.min(3, (value || 2) - 1));
  const current = TRUST_STAGES[idx];
  const Icon = TRUST_ICONS[idx];

  return (
    <div className="space-y-6">
      <div className="space-y-1">
        <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
          SCENARIO 04 · Trust Pace
        </span>
        <h2 className="font-display text-2xl font-semibold text-slate-900">
          How fast do you let people in?
        </h2>
      </div>

      <motion.div
        key={current.stage}
        initial={{ opacity: 0.7, scale: 0.98 }}
        animate={{ opacity: 1, scale: 1 }}
        className="rounded-2xl p-6 bg-white/85 backdrop-blur-md border border-slate-200 text-center space-y-3"
      >
        <div className="w-12 h-12 rounded-2xl bg-slate-900 text-white mx-auto flex items-center justify-center">
          <Icon className="w-6 h-6" aria-hidden="true" />
        </div>
        <div>
          <p className="font-display text-2xl font-semibold text-slate-900">{current.title}</p>
          <p className="text-xs text-slate-600 mt-1">{current.desc}</p>
        </div>
      </motion.div>

      <div className="space-y-3">
        <input
          type="range"
          min="1"
          max="4"
          step="1"
          value={idx + 1}
          onChange={(e) => onChange(Number(e.target.value))}
          aria-label="Trust pace stage"
          className="w-full accent-slate-900 cursor-pointer"
        />
        <div className="grid grid-cols-4 gap-1.5">
          {TRUST_STAGES.map((s) => (
            <button
              key={s.stage}
              type="button"
              onClick={() => onChange(s.stage)}
              className={`py-1.5 rounded-lg text-[11px] font-medium border ${
                idx + 1 === s.stage
                  ? 'bg-slate-900 text-white border-slate-900'
                  : 'bg-white/80 text-slate-600 border-slate-200'
              }`}
            >
              {s.title}
            </button>
          ))}
        </div>
      </div>

      <motion.button
        type="button"
        whileTap={{ scale: 0.97 }}
        onClick={onNext}
        className="w-full py-3.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-sm font-semibold min-h-[48px]"
      >
        Continue
      </motion.button>
    </div>
  );
}
