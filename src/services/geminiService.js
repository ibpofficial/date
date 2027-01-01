import { auth } from '../firebase';

const API_BASE = import.meta.env.VITE_API_BASE_URL || '';

async function getAuthHeaders() {
  const headers = { 'Content-Type': 'application/json' };
  if (auth?.currentUser) {
    const token = await auth.currentUser.getIdToken();
    headers.Authorization = `Bearer ${token}`;
  }
  return headers;
}

export async function generateUniqueSituationalQuestion(category = 'emotional_intelligence') {
  try {
    const headers = await getAuthHeaders();
    const res = await fetch(`${API_BASE}/api/ai/question`, {
      method: 'POST',
      headers,
      body: JSON.stringify({ category }),
    });
    if (!res.ok) throw new Error(`Backend error: ${res.status}`);
    const parsed = await res.json();
    if (parsed.question && Array.isArray(parsed.options) && parsed.options.length >= 3) {
      return parsed;
    }
    throw new Error('Invalid shape');
  } catch {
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
 * Requests ONE shared conversation starter from the backend proxy (Gemini key stays strictly on server).
 */
export async function suggestSharedIcebreaker({ personAName, personBName, sharedInterests = [], topic = 'Life & Values' }) {
  try {
    const headers = await getAuthHeaders();
    const res = await fetch(`${API_BASE}/api/ai/icebreaker`, {
      method: 'POST',
      headers,
      body: JSON.stringify({ personAName, personBName, sharedInterests, topic }),
    });
    if (!res.ok) throw new Error(`Backend error: ${res.status}`);
    const data = await res.json();
    if (data.suggestion?.trim()) return data.suggestion.trim();
    throw new Error('Empty response');
  } catch {
    return `Let's talk about ${topic}: ${personAName}, what is one honest thought or story you would share with ${personBName} about this?`;
  }
}
