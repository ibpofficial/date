// Curated question bank derived from aim.md:
// 8 Likes & Dislikes + 10 Situational Questions (with adaptive Spark follow-ups) + 5 Relationship Expectations

export const LIKES_QUESTIONS = [
  {
    id: 'l1',
    category: 'Hobbies',
    question: 'What is your favourite way to spend a weekend?',
    options: ['Exploring a new cafe or neighbourhood', 'Deep into a creative or personal project', 'Outdoors, hiking or travelling', 'Slow morning, books, and movies at home'],
  },
  {
    id: 'l2',
    category: 'Music',
    question: 'What is your ideal playlist for a long drive?',
    options: ['Indie & acoustic chill', 'Lo-fi, jazz, or instrumental', 'High-energy pop or hip-hop', 'Classic rock or throwback anthems'],
  },
  {
    id: 'l3',
    category: 'Entertainment',
    question: 'Would you rather attend a live concert or watch a movie at home?',
    options: ['Live concert for the energy', 'Cozy movie night at home', 'Depends on my mood that week', 'Outdoor cinema or small acoustic gig'],
  },
  {
    id: 'l4',
    category: 'Food & Lifestyle',
    question: 'Are you a morning person or a night owl?',
    options: ['Early bird — love quiet mornings', 'Night owl — come alive after 9 PM', 'Somewhere in between', 'Chaotic schedule, depends on the week'],
  },
  {
    id: 'l5',
    category: 'Food & Lifestyle',
    question: 'Do you prefer planning ahead or spontaneity?',
    options: ['Structured planner', 'Spontaneous — decide in the moment', 'Plan the big things, improvise the rest', 'Prefer when my partner plans'],
  },
  {
    id: 'l6',
    category: 'Travel',
    question: 'Mountains or beaches?',
    options: ['Mountains & cool air', 'Beaches & ocean breeze', 'City exploration & museums', 'Road trips anywhere'],
  },
  {
    id: 'l7',
    category: 'Social',
    question: 'Do you prefer small friend groups or large social circles?',
    options: ['Tight-knit circle of 2–4 friends', 'A few different small groups', 'Large, lively social circle', 'Mostly solo with a couple close friends'],
  },
  {
    id: 'l8',
    category: 'Social',
    question: 'Would you rather have deep conversations or playful banter?',
    options: ['Deep, 3 AM philosophical talks', 'Playful banter & inside jokes', 'A mix of both depending on the moment', 'Sharing stories & adventures'],
  },
];

export const SITUATIONAL_QUESTIONS = [
  {
    id: 's1',
    category: 'Emotional Intelligence',
    question: "Your partner seems upset but says they don't want to talk. What would you do?",
    options: [
      'Give them space and check in later.',
      'Ask gently if they need quiet company or support.',
      'Try to lighten the mood and make them laugh.',
      'Keep asking until they explain what is wrong.',
      'It depends on the situation.',
    ],
    followUpTrigger: 'Give them space and check in later.',
    followUpQuestion: 'Spark: How long do you usually wait before checking back in?',
    followUpOptions: ['A few minutes', 'A few hours', 'A day or more', 'Whenever they signal they are ready'],
  },
  {
    id: 's2',
    category: 'Emotional Intelligence',
    question: 'Someone tells you that your behaviour hurt them.',
    options: [
      'Listen first and try to understand their side.',
      'Explain my intentions so they know I meant well.',
      'Ask for a little time to process before responding.',
      'Apologise immediately and ask how to fix it.',
    ],
  },
  {
    id: 's3',
    category: 'Honesty & Integrity',
    question: 'You accidentally damage something belonging to a friend, and nobody notices.',
    options: [
      'Tell them immediately and offer to fix or replace it.',
      'Replace it quietly and still let them know.',
      'Wait for the right moment to bring it up.',
      'Fix it without mentioning it.',
    ],
  },
  {
    id: 's4',
    category: 'Conflict Management',
    question: 'During an argument, you realise you are wrong. What happens next?',
    options: [
      'Admit it directly and apologise.',
      'Take a short breather, then apologise.',
      'Explain why I reacted that way while apologising.',
      'Change the subject and move on.',
    ],
  },
  {
    id: 's5',
    category: 'Conflict Management',
    question: 'Your partner stops replying during an argument.',
    options: [
      'Give them time and discuss it when calm.',
      'Send one calm message asking when they are ready to talk.',
      'Follow up with a few messages to resolve it fast.',
      'Step back and wait for them to reach out.',
    ],
  },
  {
    id: 's6',
    category: 'Trust & Loyalty',
    question: 'Your partner receives a message from their ex. What would you prefer?',
    options: [
      'An open, casual conversation about it.',
      'Trust them to handle it without needing details.',
      'Ask about the context and boundaries.',
      'Prefer no ongoing communication with exes.',
    ],
  },
  {
    id: 's7',
    category: 'Respect & Boundaries',
    question: 'Your partner says they are not ready to share a personal secret.',
    options: [
      'Reassure them they can share whenever they feel safe.',
      'Respect their privacy without asking again.',
      'Feel curious, but give them full space.',
      'It depends on whether it affects us.',
    ],
  },
  {
    id: 's8',
    category: 'Social Personality',
    question: 'You enter a party where you know nobody.',
    options: [
      'Find one interesting person to talk to.',
      'Introduce myself warmly to a few groups.',
      'Grab a drink and wait for someone to approach.',
      'Stay briefly and head out early.',
    ],
  },
  {
    id: 's9',
    category: 'Independence',
    question: 'Your partner wants an entire day to themselves.',
    options: [
      'Support their independence and enjoy my own day.',
      'Check in once in the evening, otherwise give full space.',
      'Feel slightly insecure, but respect it.',
      'Prefer we still spend part of the day together.',
    ],
  },
  {
    id: 's10',
    category: 'Fun & Adaptability',
    question: 'You and your partner get lost during a road trip.',
    options: [
      'Laugh about it and turn it into an adventure.',
      'Pull over calmly and check the map together.',
      'Find the quickest route back on track.',
      'Stop at the nearest interesting cafe to reset.',
    ],
  },
];

export const RELATIONSHIP_QUESTIONS = [
  {
    id: 'r1',
    question: 'What kind of relationship are you looking for?',
    options: [
      'Serious long-term relationship',
      'Getting to know someone intentionally',
      'Friendship that may grow into romance',
      'Still figuring it out',
    ],
  },
  {
    id: 'r2',
    question: 'How slowly or quickly do you prefer connections to develop?',
    options: ['Slow and steady', 'Natural pace — no rush', 'Quickly if the vibe is right', 'Depends on the person'],
  },
  {
    id: 'r3',
    question: 'What makes you feel most appreciated?',
    options: ['Quality time together', 'Thoughtful actions', 'Words of appreciation', 'Physical affection'],
  },
  {
    id: 'r4',
    question: 'Would you consider a long-distance relationship if someone had a career opportunity?',
    sensitive: true,
    options: ['Yes, with clear communication', 'Open to discussing a compromise', 'Prefer staying in the same city', 'Skip this question'],
  },
  {
    id: 'r5',
    question: 'How comfortable are you discussing your emotions?',
    options: ['Very open and direct', 'Open once I trust someone', 'Need a little time to put feelings into words', 'Prefer showing through actions'],
  },
];
