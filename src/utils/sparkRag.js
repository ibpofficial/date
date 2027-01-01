import { formatProfileSections } from './profileFormatters';

const STOPWORDS = new Set([
  'the', 'and', 'for', 'with', 'that', 'this', 'from', 'your', 'you', 'are',
  'not', 'but', 'have', 'what', 'when', 'how', 'who', 'all', 'one', 'specified',
]);

function tokenize(text) {
  return String(text || '')
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .split(/\s+/)
    .filter((w) => w.length > 2 && !STOPWORDS.has(w));
}

/**
 * Extracts only non-hidden profile sections into grounded text chunks.
 */
export function extractVisibleProfileChunks(profile) {
  if (!profile) return [];
  const hidden = profile.hiddenSections || {};
  const sec = formatProfileSections(profile);
  const chunks = [];

  if (!hidden.about) {
    if (sec.about.bio) chunks.push(sec.about.bio);
    if (sec.about.style !== 'Not specified') chunks.push(`Style: ${sec.about.style}`);
  }
  if (!hidden.vibe) {
    if (sec.vibe.fridayScene !== 'Not specified') chunks.push(sec.vibe.fridayScene);
    if (sec.vibe.humor !== 'Not specified') chunks.push(sec.vibe.humor);
    chunks.push(...sec.vibe.interests, ...sec.vibe.greenFlags, ...sec.vibe.thisOrThat);
  }
  if (!hidden.situations) {
    if (sec.situations.midnightTopic !== 'Not specified') chunks.push(sec.situations.midnightTopic);
    if (sec.situations.raincheck !== 'Not specified') chunks.push(sec.situations.raincheck);
  }
  if (!hidden.emotional) {
    if (sec.emotional.emotionalReflex !== 'Not specified') chunks.push(sec.emotional.emotionalReflex);
    chunks.push(...sec.emotional.affection);
  }

  return chunks.filter(Boolean);
}

/**
 * Local RAG similarity matcher: finds top grounded shared highlights between two visible profiles.
 */
export function findSharedHighlights(userProfile, matchProfile) {
  const myChunks = extractVisibleProfileChunks(userProfile);
  const theirChunks = extractVisibleProfileChunks(matchProfile);
  const myTokens = new Set(myChunks.flatMap(tokenize));

  const scored = theirChunks.map((chunk) => {
    const tokens = tokenize(chunk);
    const overlap = tokens.filter((t) => myTokens.has(t)).length;
    return { chunk, score: overlap };
  });

  scored.sort((a, b) => b.score - a.score);
  const top = scored.filter((s) => s.score > 0).slice(0, 3).map((s) => s.chunk);
  if (top.length > 0) return top;
  return theirChunks.slice(0, 3);
}

/**
 * Detects conversation approach locally without making any AI call.
 */
export function detectChatSituation(messages = []) {
  if (messages.length === 0) return 'new_chat';
  const last = messages[messages.length - 1];
  const ageMs = Date.now() - (last.createdAt || Date.now());
  if (ageMs > 4 * 60 * 60 * 1000) return 'stalled';

  const recent3 = messages.slice(-3);
  if (recent3.length === 3) {
    const avgLen = recent3.reduce((acc, m) => acc + String(m.text || '').length, 0) / 3;
    if (avgLen < 24) return 'short_replies';
  }
  return 'active';
}
