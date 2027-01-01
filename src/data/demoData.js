export const INITIAL_USER = {
  id: 'user-self',
  name: '',
  email: '',
  age: '',
  gender: 'Man',
  interestedIn: 'Women',
  city: '',
  pronouns: '',
  bio: '',
  occupation: '',
  education: '',
  languages: '',
  religion: '',
  pets: '',
  gym: '',
  introvertExtrovert: '',
  diet: '',
  sleepSchedule: '',
  describeYourself: '',
  perfectDay: '',
  lookingForNote: '',
  likesSummary: '',
  looks: {
    height: '',
    build: '',
    style: '',
    lookDescription: '',
  },
  profilePhotosCount: 0,
  isAdmin: false,
  verificationLevel: 'Level 1 — Registered',
  verification: {
    idType: 'Passport',
    idLast4: '',
    idFileName: '',
    selfieFileName: '',
    emergencyContact: '',
    verified: false,
  },
  psychologyProfile: {},
  preferences: {
    ageRange: [18, 35],
    maxDistanceKm: 25,
    lookingFor: 'Long-term relationship',
    blindModeStrictness: 'Reveal after 15 messages',
  },
  notifications: {
    newMatch: true,
    messages: true,
    revealReady: true,
    weeklyDigest: false,
  },
  isPaused: false,
  showLastOnline: false,
  readReceipts: false,
  showInterestedInPublic: false,
  onlyICanSendFirstMessage: false,
  requireNoteWithRequest: false,
  dailyRequestLimit: 10,
  onboardingComplete: false,
};

export const DAILY_QUESTION = {
  question: 'What matters most in a relationship?',
  options: [
    'Trust and honesty',
    'Emotional connection',
    'Mutual respect',
    'Adventure and fun',
  ],
};

export const SPARK_PROMPTS = [
  'If you could live anywhere for one year, where would you go and why?',
  'What is a quiet Sunday ritual you never want to give up?',
  'What small habit in someone immediately tells you they are genuine?',
  'Which conversation topic could keep you awake until 3 AM?',
];

export const CONVERSATION_GAMES = [
  {
    id: 'this-or-that',
    title: 'This or That',
    description: 'Choose between two instincts to compare your daily rhythm.',
    samplePrompt: 'Early morning coffee walk OR late-night vinyl & diner?',
  },
  {
    id: 'deep-questions',
    title: 'Deep Questions',
    description: 'Explore meaningful topics beyond small talk.',
    samplePrompt: 'What belief about relationships have you outgrown?',
  },
  {
    id: 'guess-answer',
    title: 'Guess My Answer',
    description: 'Predict each other’s choices before revealing yours.',
    samplePrompt: 'Guess how I recharge after a draining week.',
  },
  {
    id: 'build-story',
    title: 'Build a Story',
    description: 'Co-write a two-line story together, one message at a time.',
    samplePrompt: 'Start: "We missed the last train in Kyoto, and the rain just started..."',
  },
];

export const SAFETY_GUIDELINES = [
  {
    id: 'blind-privacy',
    title: 'Zero-Photo Exposure Until Mutual Consent',
    description: 'Original photos stay encrypted on the server. Only pre-blurred silhouettes are sent until both people confirm a mutual reveal.',
  },
  {
    id: 'first-meeting',
    title: 'First Meeting Protocol',
    description: 'Meet in a public, well-lit venue, share your live location with your emergency contact, and arrange your own transport.',
  },
  {
    id: 'zero-tolerance',
    title: 'Harassment & Coercion Policy',
    description: 'Pressuring a match to reveal early or move off-platform before they are ready results in immediate account suspension.',
  },
];
