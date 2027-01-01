import {
  FRIDAY_SCENES,
  EMOTIONAL_REFLEXES,
  TEXTING_RHYTHMS,
  HUMOR_STYLES,
  THIS_OR_THAT_PAIRS,
  INTEREST_TILES,
  RAINCHECK_OPTIONS,
  ARGUMENT_NOTIFICATIONS,
  SILENCE_OPTIONS,
  TRUST_STAGES,
  AFFECTION_MOMENTS,
  DEALBREAKER_CARDS,
  NIGHT_TOPICS,
  getCompassLabel,
} from '../components/vibe-onboarding/vibeData';
import {
  LIKES_QUESTIONS,
  SITUATIONAL_QUESTIONS,
  RELATIONSHIP_QUESTIONS,
} from '../data/onboardingQuestions';

const ALL_DEEP_Q = [
  ...LIKES_QUESTIONS,
  ...SITUATIONAL_QUESTIONS,
  ...RELATIONSHIP_QUESTIONS,
];

function findLabel(list, id, key = 'title') {
  return list.find((item) => item.id === id)?.[key] || null;
}

export function formatProfileSections(profile) {
  const psych = profile?.psychologyProfile || {};
  const vibe = psych.vibe || {};
  const scenarios = psych.scenarios || {};
  const emotional = psych.emotionalProfile || {};
  const looks = profile?.looks || {};
  const compass = psych.lifeCompass || { x: 50, y: 50 };

  const thisOrThatLabels = Object.entries(vibe.thisOrThat || {}).map(([pairId, choiceId]) => {
    const pair = THIS_OR_THAT_PAIRS.find((p) => p.id === pairId);
    if (!pair) return choiceId;
    return pair.left.id === choiceId ? pair.left.label : pair.right.label;
  });

  const interestLabels = (vibe.interests || []).map(
    (id) => findLabel(INTEREST_TILES, id, 'label') || id
  );

  const affectionLabels = (emotional.affection || []).map(
    (id) => findLabel(AFFECTION_MOMENTS, id, 'label') || id
  );

  const dealbreakerList = Object.entries(psych.dealbreakers || {}).map(([cardId, verdict]) => {
    const card = DEALBREAKER_CARDS.find((c) => c.id === cardId);
    return {
      prompt: card?.prompt || cardId,
      verdict: verdict === 'pass' ? 'Instant Pass' : 'No Big Deal',
    };
  });

  const deepQuestionList = Object.entries(psych.deepQuestions || {})
    .filter(([k]) => !k.endsWith('_followup'))
    .map(([qId, answer]) => {
      const q = ALL_DEEP_Q.find((item) => item.id === qId);
      return {
        question: q?.question || (qId === 'ai_unique' ? 'AI Situational Prompt' : qId),
        answer,
      };
    });

  return {
    about: {
      nickname: profile?.codename || profile?.name || 'Member',
      age: profile?.age || '—',
      gender: profile?.gender || 'Not specified',
      interestedIn: profile?.interestedIn || 'Not specified',
      lookingFor: profile?.lookingFor || profile?.preferences?.lookingFor || 'Not specified',
      city: profile?.city || 'Not specified',
      pronouns: profile?.pronouns || 'Not specified',
      occupation: profile?.occupation || 'Not specified',
      education: profile?.education || 'Not specified',
      languages: profile?.languages || 'Not specified',
      religion: profile?.religion || 'Not specified',
      pets: profile?.pets || 'Not specified',
      gym: profile?.gym || 'Not specified',
      introvertExtrovert: profile?.introvertExtrovert || 'Not specified',
      diet: profile?.diet || 'Not specified',
      sleepSchedule: profile?.sleepSchedule || 'Not specified',
      bio: profile?.bio || '',
      describeYourself: profile?.describeYourself || '',
      perfectDay: profile?.perfectDay || '',
      lookingForNote: profile?.lookingForNote || '',
      likesSummary: profile?.likesSummary || '',
      height: looks.height || 'Not specified',
      build: looks.build || 'Not specified',
      style: looks.style || 'Not specified',
      lookDescription: looks.lookDescription || '',
    },
    vibe: {
      fridayScene: findLabel(FRIDAY_SCENES, vibe.fridayScene, 'title') || 'Not specified',
      socialBattery:
        vibe.socialBattery !== undefined ? `${vibe.socialBattery}%` : 'Not specified',
      socialBatteryNum: typeof vibe.socialBattery === 'number' ? vibe.socialBattery : null,
      textingRhythm: findLabel(TEXTING_RHYTHMS, vibe.textingRhythm, 'title') || 'Not specified',
      humor: findLabel(HUMOR_STYLES, vibe.humor, 'label') || 'Not specified',
      thisOrThat: thisOrThatLabels,
      interests: interestLabels,
      greenFlags: vibe.greenFlags || [],
    },
    situations: {
      raincheck: findLabel(RAINCHECK_OPTIONS, scenarios.raincheck, 'title') || 'Not specified',
      argumentResponse:
        findLabel(ARGUMENT_NOTIFICATIONS, scenarios.argumentResponse, 'tag') || 'Not specified',
      awkwardSilence: findLabel(SILENCE_OPTIONS, scenarios.awkwardSilence, 'title') || 'Not specified',
      midnightTopic: findLabel(NIGHT_TOPICS, scenarios.midnightTopic, 'title') || 'Not specified',
      deepQuestions: deepQuestionList,
    },
    emotional: {
      emotionalReflex:
        findLabel(EMOTIONAL_REFLEXES, emotional.emotionalReflex, 'title') || 'Not specified',
      trustPace:
        TRUST_STAGES.find((t) => t.stage === emotional.trustPace)?.title || 'Not specified',
      affection: affectionLabels,
      lifeCompass: getCompassLabel(compass.x, compass.y),
      lifeCompassCoords: compass,
      dealbreakers: dealbreakerList,
    },
  };
}
