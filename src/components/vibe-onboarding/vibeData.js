export const FRIDAY_SCENES = [
  {
    id: 'rooftop',
    title: 'Rooftop & Real Talk',
    caption: 'Dim lights, 2 friends, deep convos',
    gradient: 'from-amber-100 via-orange-50 to-rose-100',
    accent: 'text-amber-700',
    palette: 'warm',
  },
  {
    id: 'main-character',
    title: 'Main Character Energy',
    caption: 'Loud music, crowded room, new faces',
    gradient: 'from-fuchsia-100 via-rose-50 to-amber-100',
    accent: 'text-rose-700',
    palette: 'vibrant',
  },
  {
    id: 'dnd',
    title: 'Do Not Disturb',
    caption: 'Hoodie, dim room, solo movie or music',
    gradient: 'from-indigo-100 via-slate-100 to-blue-100',
    accent: 'text-indigo-700',
    palette: 'indigo',
  },
  {
    id: 'drive',
    title: 'No-Plan Drive',
    caption: 'Late-night ride, loud playlist, random chai stop',
    gradient: 'from-emerald-100 via-teal-50 to-sky-100',
    accent: 'text-teal-700',
    palette: 'sage',
  },
];

export const EMOTIONAL_REFLEXES = [
  { id: 'fixer', title: 'The Fixer', description: 'Jump straight into solving the problem.', tint: 'bg-blue-50 text-blue-700 border-blue-200' },
  { id: 'anchor', title: 'The Anchor', description: 'Sit with them, listen, and let them vent.', tint: 'bg-emerald-50 text-emerald-700 border-emerald-200' },
  { id: 'distraction', title: 'The Distraction', description: 'Bring their favorite food and make them laugh.', tint: 'bg-amber-50 text-amber-700 border-amber-200' },
];

export const TEXTING_RHYTHMS = [
  {
    id: 'instant',
    title: 'Instant & Chaotic',
    subtitle: 'Replies in 4 seconds with 3 separate thoughts',
    bubbles: ['wait', 'YOU WILL NOT BELIEVE THIS', 'calling u rn'],
  },
  {
    id: 'deep',
    title: 'Slow & Deep',
    subtitle: 'Takes time, writes one thoughtful paragraph',
    bubbles: ['Honestly I thought about what you said yesterday and it makes a lot of sense...'],
  },
  {
    id: 'call',
    title: 'Call Over Text',
    subtitle: 'Prefers hearing your voice over typing',
    isCall: true,
  },
];

export const HUMOR_STYLES = [
  { id: 'dry', label: 'Dry & Sarcastic', desc: 'Deadpan timing and subtle callbacks' },
  { id: 'wholesome', label: 'Wholesome & Goofy', desc: 'Warm, silly, and easy laughter' },
  { id: 'dark', label: 'Unhinged & Dark', desc: 'Chaotic plots and zero filter' },
];

export const THIS_OR_THAT_PAIRS = [
  {
    id: 'pair1',
    left: { id: 'sunrise', label: 'Sunrise & Early Gym', gradient: 'from-amber-100 to-orange-100' },
    right: { id: 'night-owl', label: '2 AM Talks & Late Mornings', gradient: 'from-indigo-100 to-slate-200' },
  },
  {
    id: 'pair2',
    left: { id: 'street-food', label: 'Street Food & Local Gems', gradient: 'from-rose-100 to-amber-100' },
    right: { id: 'cafes', label: 'Aesthetic Cafés & Playlists', gradient: 'from-emerald-100 to-teal-100' },
  },
  {
    id: 'pair3',
    left: { id: 'planned', label: 'Planned Itinerary', gradient: 'from-sky-100 to-blue-100' },
    right: { id: 'instinct', label: 'Zero Plan, Pure Instinct', gradient: 'from-violet-100 to-fuchsia-100' },
  },
];

export const INTEREST_TILES = [
  { id: 'drives', label: 'Late-night drives' },
  { id: 'gym', label: 'Gym & fitness' },
  { id: 'cinema', label: 'Mind-bending cinema' },
  { id: 'building', label: 'Building projects' },
  { id: 'music', label: 'Indie / Hip-hop' },
  { id: 'food', label: 'Food hunting' },
  { id: 'psychology', label: 'Deep psychology' },
  { id: 'travel', label: 'Mountains & travel' },
  { id: 'photo', label: 'Photography' },
  { id: 'games', label: 'Friendly competition' },
  { id: 'diy', label: 'DIY & aesthetics' },
  { id: 'podcasts', label: 'Rabbit-hole podcasts' },
];

export const GREEN_FLAGS = [
  'Remembers tiny details',
  'Kind to staff',
  'Elite music taste',
  'Emotionally mature',
  'Playful teasing',
  'Passionate about craft',
  'Zero ego',
];

// Chapter 2 Data
export const RAINCHECK_OPTIONS = [
  { id: 'improviser', title: 'The Improviser', caption: 'Grab an umbrella or order street food — unplanned nights hit better', gradient: 'from-sky-100 to-indigo-100' },
  { id: 'backup', title: 'The Backup Planner', caption: "Already have Plan B ready. We're still going out", gradient: 'from-emerald-100 to-teal-100' },
  { id: 'cozy', title: 'The Cozy Pivot', caption: 'Secretly relieved. Hoodies, movies, zero effort', gradient: 'from-amber-100 to-orange-100' },
  { id: 'reset', title: 'The Reset', caption: 'Reschedule properly so we actually do it right', gradient: 'from-slate-100 to-zinc-200' },
];

export const ARGUMENT_NOTIFICATIONS = [
  { id: 'immediate', tag: 'Immediate Resolver', message: 'Can we talk for 5 mins? I hate leaving things weird.' },
  { id: 'cooldown', tag: 'Cool-Down Space', message: "Take your space. Let's talk tonight when we're calm." },
  { id: 'care-first', tag: 'Care First', message: 'Still annoyed at you, but did you eat?' },
  { id: 'humor-repair', tag: 'Humor Repair', message: "Send a ridiculous meme + 'truce?'" },
];

export const SILENCE_OPTIONS = [
  { id: 'weird-question', title: 'Ask a weirdly specific question', caption: 'Break the ice with something unexpected' },
  { id: 'call-out', title: 'Laugh and call out the awkwardness', caption: 'Make it a shared moment right away' },
  { id: 'embrace-silence', title: 'Sip your drink & smile — silence is fine', caption: 'Comfortable in quiet company' },
];

export const TRUST_STAGES = [
  { stage: 1, title: 'Vaulted', desc: 'You have to earn the real me' },
  { stage: 2, title: 'Layered', desc: 'Friendly fast, deep slowly' },
  { stage: 3, title: 'Vibe-Dependent', desc: '2 hours or 2 years' },
  { stage: 4, title: 'Open Book', desc: 'Skip small talk, ask anything' },
];

export const AFFECTION_MOMENTS = [
  { id: 'reached-home', label: "The 'Reached Home?' Check-In" },
  { id: 'phone-down', label: 'Phone Face-Down When Talking' },
  { id: 'tiny-details', label: 'Remembering Tiny Details' },
  { id: 'silent-hug', label: 'Silent Hug After a Hard Day' },
  { id: 'hype-person', label: 'Hype Person for My Ambitions' },
];

export const DEALBREAKER_CARDS = [
  { id: 'late-replies', prompt: 'Replies 8 hours late regularly even when online' },
  { id: 'no-goals', prompt: 'Zero big future goals — just wants a chill, comfortable life' },
  { id: 'opposite-taste', prompt: 'Completely opposite music, movie & food taste' },
];

export const NIGHT_TOPICS = [
  { id: 'dreams-fears', title: '5-Year Dreams & Fears' },
  { id: 'childhood-lore', title: 'Childhood Lore & Turning Points' },
  { id: 'what-if', title: "Weird Space & 'What If' Theories" },
  { id: 'chaotic-laugh', title: 'Pure Chaotic Nonsense & Laughing' },
];

export function getCompassLabel(x, y) {
  const horiz = x >= 50 ? 'High Ambition' : 'Present-Focused';
  const vert = y <= 50 ? 'Heart-Led' : 'Head-Led';
  const archetype =
    x >= 50 && y <= 50
      ? 'Driven Dreamer'
      : x >= 50 && y > 50
        ? 'Strategic Builder'
        : x < 50 && y <= 50
          ? 'Soulful Wanderer'
          : 'Grounded Realist';
  return `${archetype} — ${horiz} · ${vert}`;
}

export function computeArchetype(answers) {
  const battery = answers.socialBattery ?? 50;
  const energyWord = battery <= 30 ? 'Grounded' : battery <= 70 ? 'Selective' : 'Spontaneous';
  const timeWord = answers.thisOrThat?.pair1 === 'sunrise' ? 'Early-Riser' : 'Night-Owl';
  const conflictMap = {
    immediate: 'Direct Resolver',
    cooldown: 'Calm Communicator',
    'care-first': 'Care-First Resolver',
    'humor-repair': 'Warm Peacekeeper',
  };
  const reflexMap = { fixer: 'The Fixer', anchor: 'The Anchor', distraction: 'The Spark' };
  const suffix = conflictMap[answers.argumentResponse] || reflexMap[answers.emotionalReflex] || 'The Anchor';
  return `${energyWord} ${timeWord} · ${suffix}`;
}
