import { auth } from '../firebase';

const memoryCache = new Map();
let inFlightController = null;

async function getAuthHeaders() {
  const headers = { 'Content-Type': 'application/json' };
  if (auth?.currentUser) {
    const token = await auth.currentUser.getIdToken();
    headers.Authorization = `Bearer ${token}`;
  }
  return headers;
}

export async function generateUniqueSituationalQuestion(category = 'emotional_intelligence') {
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 5000);
  try {
    const headers = await getAuthHeaders();
    const res = await fetch('/api/ai/question', {
      method: 'POST',
      headers,
      signal: controller.signal,
      body: JSON.stringify({ category }),
    });
    clearTimeout(timeoutId);
    if (!res.ok) throw new Error(`Backend error: ${res.status}`);
    const parsed = await res.json();
    if (parsed.question && Array.isArray(parsed.options) && parsed.options.length >= 3) {
      return parsed;
    }
    throw new Error('Invalid shape');
  } catch {
    clearTimeout(timeoutId);
    return {
      question: 'You and your partner both had an exhausting week and disagree on whether to go out or stay in. What happens?',
      options: [
        'Split the evening: short walk out, then cozy night in.',
        'Let whoever had the tougher week pick.',
        'Stay in tonight and plan tomorrow properly.',
        'Take 20 minutes to decompress separately first.',
      ],
    };
  }
}

/**
 * Fetches 3 private, grounded suggestion chips with caching, 1-at-a-time lock, and 5s timeout.
 */
export async function getSparkSuggestions({
  cacheKey,
  sharedHighlights = [],
  visibleContext = '',
  recentMessages = [],
  situation = 'new_chat',
  topic = '',
  matchName = '',
  forceFresh = false,
}) {
  if (!forceFresh && memoryCache.has(cacheKey)) {
    return memoryCache.get(cacheKey);
  }
  if (!forceFresh) {
    try {
      const stored = sessionStorage.getItem(`spark:${cacheKey}`);
      if (stored) {
        const parsed = JSON.parse(stored);
        memoryCache.set(cacheKey, parsed);
        return parsed;
      }
    } catch {
      // Ignore storage errors
    }
  }

  if (inFlightController) {
    inFlightController.abort();
  }
  inFlightController = new AbortController();
  const timeoutId = setTimeout(() => inFlightController?.abort(), 8000);

  try {
    const headers = await getAuthHeaders();
    const res = await fetch('/api/ai/icebreaker', {
      method: 'POST',
      headers,
      signal: inFlightController.signal,
      body: JSON.stringify({
        sharedHighlights,
        visibleContext,
        recentMessages: recentMessages.slice(-10),
        situation,
        topic,
        matchName,
        nonce: forceFresh ? Date.now() : 0,
      }),
    });
    clearTimeout(timeoutId);
    if (!res.ok) throw new Error(`Backend error: ${res.status}`);
    const data = await res.json();
    const chips = Array.isArray(data.suggestions) ? data.suggestions.slice(0, 3) : [];
    if (chips.length > 0) {
      memoryCache.set(cacheKey, chips);
      try {
        sessionStorage.setItem(`spark:${cacheKey}`, JSON.stringify(chips));
      } catch {
        // Ignore
      }
      return chips;
    }
    throw new Error('No suggestions');
  } catch {
    clearTimeout(timeoutId);
    const first = sharedHighlights[0] || 'your weekend rhythm';
    return [
      `I saw "${first}" on your profile — what is the story behind that?`,
      'What kind of small moment always makes your week better?',
      'Would you rather trade travel stories or play 20 questions?',
    ];
  } finally {
    inFlightController = null;
  }
}
