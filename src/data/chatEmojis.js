/**
 * Curated unique emojis, kaomojis, and :shortcode: shortcuts for chat.
 */

export const QUICK_SHORTCUT_EMOJIS = [
  { char: '👋', code: 'wave', label: 'Wave' },
  { char: '🫶', code: 'heart_hands', label: 'Heart hands' },
  { char: '🥹', code: 'holding_tears', label: 'Touched' },
  { char: '😂', code: 'joy', label: 'Laugh' },
  { char: '🫠', code: 'melting', label: 'Melting' },
  { char: '✨', code: 'sparkles', label: 'Sparkles' },
  { char: '🔥', code: 'fire', label: 'Fire' },
  { char: '☕', code: 'coffee', label: 'Coffee' },
  { char: '🤍', code: 'white_heart', label: 'White heart' },
  { char: '🫣', code: 'peeking', label: 'Peeking' },
];

export const EMOJI_CATEGORIES = [
  {
    id: 'smileys',
    label: 'Smileys',
    items: [
      { char: '😊', code: 'blush', keywords: 'smile happy warm' },
      { char: '😄', code: 'grin', keywords: 'happy laugh' },
      { char: '😂', code: 'joy', keywords: 'laugh lol funny tears' },
      { char: '🤣', code: 'rofl', keywords: 'laughing floor funny' },
      { char: '🥹', code: 'holding_tears', keywords: 'aww touched cute' },
      { char: '🥰', code: 'smiling_hearts', keywords: 'love adore cute' },
      { char: '😍', code: 'heart_eyes', keywords: 'love crush' },
      { char: '🤩', code: 'star_struck', keywords: 'wow amazed' },
      { char: '😘', code: 'kiss', keywords: 'kiss love' },
      { char: '😉', code: 'wink', keywords: 'flirt playful' },
      { char: '😌', code: 'relieved', keywords: 'calm peace' },
      { char: '🫠', code: 'melting', keywords: 'shy flustered melt' },
      { char: '🫣', code: 'peeking', keywords: 'shy peek' },
      { char: '🤭', code: 'giggle', keywords: 'oops hehe' },
      { char: '🤔', code: 'thinking', keywords: 'hmm wonder' },
      { char: '🫡', code: 'salute', keywords: 'respect aye' },
      { char: '😎', code: 'cool', keywords: 'sunglasses chill' },
      { char: '🥳', code: 'party', keywords: 'celebrate yay' },
      { char: '😴', code: 'sleepy', keywords: 'tired night' },
      { char: '😭', code: 'sob', keywords: 'cry sad dramatic' },
      { char: '😅', code: 'sweat_smile', keywords: 'nervous haha' },
      { char: '🙃', code: 'upside_down', keywords: 'silly sarcasm' },
      { char: '🤓', code: 'nerd', keywords: 'geek smart' },
      { char: '🤯', code: 'mind_blown', keywords: 'whoa shocked' },
    ],
  },
  {
    id: 'hearts',
    label: 'Hearts & Vibes',
    items: [
      { char: '❤️', code: 'heart', keywords: 'love red' },
      { char: '🤍', code: 'white_heart', keywords: 'pure love' },
      { char: '🩵', code: 'light_blue_heart', keywords: 'calm love' },
      { char: '🩷', code: 'pink_heart', keywords: 'sweet love' },
      { char: '💜', code: 'purple_heart', keywords: 'vibe love' },
      { char: '💖', code: 'sparkling_heart', keywords: 'sparkle love' },
      { char: '💗', code: 'growing_heart', keywords: 'pulse love' },
      { char: '💓', code: 'beating_heart', keywords: 'heartbeat' },
      { char: '🫶', code: 'heart_hands', keywords: 'appreciate care' },
      { char: '🫂', code: 'hug', keywords: 'embrace comfort' },
      { char: '✨', code: 'sparkles', keywords: 'magic shine' },
      { char: '💫', code: 'dizzy_star', keywords: 'magic star' },
      { char: '🦋', code: 'butterfly', keywords: 'butterflies crush' },
      { char: '🌹', code: 'rose', keywords: 'flower romantic' },
      { char: '🌷', code: 'tulip', keywords: 'flower spring' },
      { char: '💌', code: 'love_letter', keywords: 'note message' },
    ],
  },
  {
    id: 'gestures',
    label: 'Gestures',
    items: [
      { char: '👋', code: 'wave', keywords: 'hi hello hey bye' },
      { char: '🙌', code: 'raised_hands', keywords: 'yay celebrate' },
      { char: '👏', code: 'clap', keywords: 'bravo applause' },
      { char: '🤝', code: 'handshake', keywords: 'deal agree' },
      { char: '🙏', code: 'pray', keywords: 'please thanks namaste' },
      { char: '👍', code: 'thumbsup', keywords: 'yes ok good' },
      { char: '👌', code: 'ok', keywords: 'perfect nice' },
      { char: '✌️', code: 'peace', keywords: 'victory chill' },
      { char: '🤞', code: 'crossed_fingers', keywords: 'luck hope' },
      { char: '🫰', code: 'finger_heart', keywords: 'kpop heart snap' },
      { char: '👀', code: 'eyes', keywords: 'look curious' },
      { char: '🧠', code: 'brain', keywords: 'smart idea' },
    ],
  },
  {
    id: 'cozy',
    label: 'Cozy & Fun',
    items: [
      { char: '☕', code: 'coffee', keywords: 'cafe chai morning' },
      { char: '🍵', code: 'tea', keywords: 'matcha cozy' },
      { char: '🍕', code: 'pizza', keywords: 'food dinner' },
      { char: '🍦', code: 'ice_cream', keywords: 'dessert sweet' },
      { char: '🎧', code: 'headphones', keywords: 'music listen' },
      { char: '🎵', code: 'music', keywords: 'song vibe' },
      { char: '🌙', code: 'moon', keywords: 'night late' },
      { char: '🌅', code: 'sunrise', keywords: 'morning view' },
      { char: '🌈', code: 'rainbow', keywords: 'hope color' },
      { char: '🔥', code: 'fire', keywords: 'lit hot awesome' },
      { char: '💯', code: '100', keywords: 'hundred real true' },
      { char: '🎉', code: 'tada', keywords: 'party confetti' },
      { char: '✈️', code: 'plane', keywords: 'travel trip' },
      { char: '📸', code: 'camera', keywords: 'photo snap' },
      { char: '📚', code: 'books', keywords: 'read study' },
      { char: '🎮', code: 'game', keywords: 'play controller' },
    ],
  },
  {
    id: 'kaomoji',
    label: 'Text Vibes',
    items: [
      { char: '(っ◔◡◔)っ ♥', code: 'hug_cute', keywords: 'hug heart kaomoji' },
      { char: '¯\\_(ツ)_/¯', code: 'shrug', keywords: 'idk whatever' },
      { char: '(｡♥‿♥｡)', code: 'love_face', keywords: 'adore kaomoji' },
      { char: '✨(•̀ᴗ•́)و✨', code: 'yay_vibe', keywords: 'excited win' },
      { char: '(ﾉ◕ヮ◕)ﾉ*:･ﾟ✧', code: 'magic_vibe', keywords: 'sparkle happy' },
      { char: 'ʕ•ᴥ•ʔ', code: 'bear', keywords: 'cute bear' },
      { char: '(づ｡◕‿‿◕｡)づ', code: 'reach_hug', keywords: 'hug cute' },
      { char: '(¬‿¬)', code: 'smirk', keywords: 'playful tease' },
    ],
  },
];

export const ALL_EMOJIS = EMOJI_CATEGORIES.flatMap((cat) =>
  cat.items.map((item) => ({ ...item, category: cat.id }))
);

const SHORTCODE_MAP = new Map(ALL_EMOJIS.map((item) => [item.code.toLowerCase(), item.char]));

/**
 * Replaces completed :shortcode: tokens in a message with their emoji.
 */
export function expandEmojiShortcuts(text) {
  if (typeof text !== 'string' || !text.includes(':')) return text;
  return text.replace(/:([a-z0-9_]+):/gi, (full, code) => {
    const match = SHORTCODE_MAP.get(code.toLowerCase());
    return match || full;
  });
}

/**
 * Returns matching emojis when the user is typing `:query` at the end of draft.
 */
export function searchEmojiShortcuts(query, limit = 8) {
  const q = String(query || '').trim().toLowerCase();
  if (!q) return ALL_EMOJIS.slice(0, limit);
  const startsWith = [];
  const contains = [];
  for (const item of ALL_EMOJIS) {
    const code = item.code.toLowerCase();
    const kw = (item.keywords || '').toLowerCase();
    if (code.startsWith(q)) {
      startsWith.push(item);
    } else if (code.includes(q) || kw.includes(q)) {
      contains.push(item);
    }
  }
  return [...startsWith, ...contains].slice(0, limit);
}

const LAST_READ_STORAGE_KEY = 'unblur_chat_last_read_v1';

export function loadLastReadMap() {
  try {
    const raw = localStorage.getItem(LAST_READ_STORAGE_KEY);
    return raw ? JSON.parse(raw) : {};
  } catch {
    return {};
  }
}

export function markChatRead(pairKey, timestamp = Date.now()) {
  if (!pairKey) return;
  try {
    const current = loadLastReadMap();
    if ((current[pairKey] || 0) >= timestamp) return;
    current[pairKey] = timestamp;
    localStorage.setItem(LAST_READ_STORAGE_KEY, JSON.stringify(current));
  } catch {
    // Ignore storage errors
  }
}
