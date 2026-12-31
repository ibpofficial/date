import { motion } from 'framer-motion';
import {
  Sparkles,
  Moon,
  Car,
  Flame,
  Check,
  Wrench,
  Anchor,
  Laugh,
  PhoneIncoming,
  BatteryLow,
  BatteryMedium,
  BatteryFull,
} from 'lucide-react';
import {
  FRIDAY_SCENES,
  EMOTIONAL_REFLEXES,
  TEXTING_RHYTHMS,
} from './vibeData';

const SCENE_ICONS = {
  rooftop: Sparkles,
  'main-character': Flame,
  dnd: Moon,
  drive: Car,
};

export function FridaySceneScreen({ value, onSelect }) {
  return (
    <div className="space-y-4">
      <div className="space-y-1">
        <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
          01 · Friday 9:30 PM
        </span>
        <h2 className="font-display text-2xl font-semibold text-slate-900">
          Where are you right now?
        </h2>
      </div>

      <div className="grid grid-cols-2 gap-3">
        {FRIDAY_SCENES.map((scene) => {
          const Icon = SCENE_ICONS[scene.id];
          const selected = value === scene.id;
          return (
            <motion.button
              key={scene.id}
              type="button"
              whileTap={{ scale: 0.97 }}
              onClick={() => onSelect(scene.id, scene.palette)}
              className={`relative text-left rounded-2xl p-4 bg-gradient-to-br ${scene.gradient} border transition-all min-h-[152px] flex flex-col justify-between overflow-hidden ${
                selected ? 'border-slate-900 ring-2 ring-slate-900/20' : 'border-white/70 hover:border-slate-300'
              }`}
            >
              <div className="flex items-center justify-between">
                <span className={`w-9 h-9 rounded-xl bg-white/80 backdrop-blur-sm flex items-center justify-center ${scene.accent}`}>
                  <Icon className="w-4 h-4" aria-hidden="true" />
                </span>
                {selected && (
                  <span className="w-6 h-6 rounded-full bg-slate-900 text-white flex items-center justify-center">
                    <Check className="w-3.5 h-3.5" aria-hidden="true" />
                  </span>
                )}
              </div>
              <div className="space-y-1 pt-3">
                <p className="font-display text-base font-semibold text-slate-900 leading-tight">
                  {scene.title}
                </p>
                <p className="text-[11px] text-slate-600 leading-snug">{scene.caption}</p>
              </div>
            </motion.button>
          );
        })}
      </div>
    </div>
  );
}

export function SocialBatteryScreen({ value, onChange, onNext }) {
  const getMeta = (v) => {
    if (v <= 30) {
      return {
        label: 'Recharging Solo',
        desc: 'Quiet evenings, small circles, and protected peace.',
        Icon: BatteryLow,
        bg: 'from-indigo-50 to-slate-100',
        tint: 'text-indigo-700',
      };
    }
    if (v <= 70) {
      return {
        label: 'Selective Ambivert',
        desc: 'Up for great plans, equally happy staying in.',
        Icon: BatteryMedium,
        bg: 'from-emerald-50 to-teal-50',
        tint: 'text-emerald-700',
      };
    }
    return {
      label: 'Always Down for Plans',
      desc: 'Thrives on momentum, spontaneous nights, and people.',
      Icon: BatteryFull,
      bg: 'from-amber-50 to-rose-50',
      tint: 'text-rose-700',
    };
  };

  const meta = getMeta(value);
  const Icon = meta.Icon;

  return (
    <div className="space-y-6">
      <div className="space-y-1">
        <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
          02 · Social Battery
        </span>
        <h2 className="font-display text-2xl font-semibold text-slate-900">
          Where does your energy sit?
        </h2>
      </div>

      <motion.div
        layout
        className={`rounded-2xl p-6 bg-gradient-to-br ${meta.bg} border border-white/80 text-center space-y-3`}
      >
        <div className={`w-12 h-12 rounded-2xl bg-white/90 mx-auto flex items-center justify-center ${meta.tint} shadow-xs`}>
          <Icon className="w-6 h-6" aria-hidden="true" />
        </div>
        <div>
          <p className="font-display text-2xl font-semibold text-slate-900">{meta.label}</p>
          <p className="text-xs text-slate-600 mt-1">{meta.desc}</p>
        </div>
        <p className="text-xs font-semibold text-slate-500">{value}%</p>
      </motion.div>

      <div className="space-y-2">
        <label htmlFor="battery-slider" className="sr-only">Social battery level</label>
        <input
          id="battery-slider"
          type="range"
          min="0"
          max="100"
          value={value}
          onChange={(e) => onChange(Number(e.target.value))}
          className="w-full h-3 rounded-full accent-slate-900 cursor-pointer"
        />
        <div className="flex justify-between text-[11px] font-medium text-slate-500">
          <span>Solo</span>
          <span>Ambivert</span>
          <span>Social</span>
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

const REFLEX_ICONS = {
  fixer: Wrench,
  anchor: Anchor,
  distraction: Laugh,
};

export function EmotionalReflexScreen({ value, onSelect }) {
  return (
    <div className="space-y-4">
      <div className="space-y-1">
        <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
          03 · Emotional Reflex
        </span>
        <h2 className="font-display text-2xl font-semibold text-slate-900">
          When someone is upset, you...
        </h2>
      </div>

      <div className="space-y-3">
        {EMOTIONAL_REFLEXES.map((item) => {
          const Icon = REFLEX_ICONS[item.id];
          const selected = value === item.id;
          return (
            <motion.button
              key={item.id}
              type="button"
              whileTap={{ scale: 0.97 }}
              onClick={() => onSelect(item.id)}
              className={`w-full text-left p-4 rounded-2xl bg-white/80 backdrop-blur-md border transition-all flex items-center gap-4 min-h-[76px] ${
                selected ? 'border-slate-900 ring-2 ring-slate-900/15' : 'border-slate-200 hover:border-slate-300'
              }`}
            >
              <span className={`w-11 h-11 rounded-xl border flex items-center justify-center flex-shrink-0 ${item.tint}`}>
                <Icon className="w-5 h-5" aria-hidden="true" />
              </span>
              <div className="flex-1 min-w-0">
                <p className="font-display text-lg font-semibold text-slate-900">{item.title}</p>
                <p className="text-xs text-slate-600">{item.description}</p>
              </div>
              {selected && (
                <span className="w-6 h-6 rounded-full bg-slate-900 text-white flex items-center justify-center flex-shrink-0">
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

export function TextingRhythmScreen({ value, onSelect }) {
  return (
    <div className="space-y-4">
      <div className="space-y-1">
        <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
          04 · Texting Rhythm
        </span>
        <h2 className="font-display text-2xl font-semibold text-slate-900">
          How do you show up in chat?
        </h2>
      </div>

      <div className="space-y-3">
        {TEXTING_RHYTHMS.map((item) => {
          const selected = value === item.id;
          return (
            <motion.button
              key={item.id}
              type="button"
              whileTap={{ scale: 0.97 }}
              onClick={() => onSelect(item.id)}
              className={`w-full text-left p-4 rounded-2xl bg-white/80 backdrop-blur-md border transition-all space-y-3 ${
                selected ? 'border-slate-900 ring-2 ring-slate-900/15' : 'border-slate-200 hover:border-slate-300'
              }`}
            >
              <div className="flex items-center justify-between">
                <div>
                  <p className="font-display text-lg font-semibold text-slate-900">{item.title}</p>
                  <p className="text-xs text-slate-500">{item.subtitle}</p>
                </div>
                {selected && (
                  <span className="w-6 h-6 rounded-full bg-slate-900 text-white flex items-center justify-center">
                    <Check className="w-3.5 h-3.5" aria-hidden="true" />
                  </span>
                )}
              </div>

              {item.isCall ? (
                <div className="inline-flex items-center gap-2 px-3.5 py-2 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-medium">
                  <PhoneIncoming className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Incoming Audio Call · 04:12</span>
                </div>
              ) : (
                <div className="flex flex-wrap gap-1.5">
                  {item.bubbles.map((b) => (
                    <span
                      key={b}
                      className="px-3 py-1.5 rounded-2xl rounded-bl-xs bg-slate-900 text-white text-xs leading-snug"
                    >
                      {b}
                    </span>
                  ))}
                </div>
              )}
            </motion.button>
          );
        })}
      </div>
    </div>
  );
}
