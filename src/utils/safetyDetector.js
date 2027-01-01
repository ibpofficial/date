// Typo-aware message screening. Browser: instant warning. Server: the real check.
export const BLOCK_WORDS = ('fuck fucker fucking motherfucker mofo fuk fuq fck phuck bitch btch biatch asshole bastard slut whore cunt dickhead ' +
  'chutiya chutiye chutya chootiya madarchod maderchod madarchot mdrchd behenchod behanchod bhenchod bhnchd bsdk bhosdike bhosdiwale ' +
  'randi gandu gaandu lavde lawde lodu harami kutiya').split(' ');
export const HINDI_WORDS = ['चूतिया', 'मादरचोद', 'बहनचोद', 'रंडी', 'भोसड़ी', 'गांडू'];
export const REVIEW_WORDS = ['mc', 'bc', 'lund', 'kamina', 'kamine', 'saala', 'saali', 'rape'];
// Add vetted caste, religion and other identity slurs here.
export const HATE_WORDS = [];

const LOOK = { 'а': 'a', 'е': 'e', 'о': 'o', 'р': 'p', 'с': 'c', 'х': 'x', 'і': 'i', 'у': 'y' };
const LEET = { '@': 'a', $: 's', 0: 'o', 1: 'i', 3: 'e', 4: 'a', 5: 's', 7: 't' };

export function normalize(text) {
  return String(text).normalize('NFKC').toLowerCase()
    .replace(/[\u200b-\u200f\ufeff]/g, '')
    .replace(/[’‘]/g, "'")
    .replace(/[аеорсхіу]/g, (c) => LOOK[c])
    .replace(/[a-z0-9@$!]+/g, (t) => (/[a-z]/.test(t) ? t.replace(/!(?=[a-z])/g, 'i').replace(/[@$013457]/g, (c) => LEET[c]) : t))
    .replace(/(?<![a-z])(?:[a-z*][ .\-_]+){2,}[a-z](?![a-z])/g, (m) => m.replace(/[ .\-_]/g, ''));
}

// Each letter may repeat (fuuuck); any letter after the first may be starred (f*ck).
const pattern = (w) => new RegExp(`(?<![a-z])${w[0]}+${[...w.slice(1)].map((c) => `(?:${c}+|\\*+)`).join('')}(?:s|es|ed|ing|er|ers|u|you)?(?![a-z])`);
const blockWords = [...BLOCK_WORDS, ...HATE_WORDS].map(pattern);
const reviewWords = REVIEW_WORDS.map(pattern);
const longWords = BLOCK_WORDS.filter((w) => w.length >= 6);

const BLOCK_RULES = [
  ['threat', /\b(i'?ll|i will|i'?m going to|i am going to|gonna) (kill|rape|beat|hurt) (you|u)\b|\bkill (yourself|urself)\b|\bkys\b|\bgo (and )?die\b|jaan se maar|maar (dunga|daalunga|dalunga)|i know where (you|u) live/],
  ['blackmail', /\bleak\w* (your|ur|teri|tumhari) .{0,10}(pic|photo|video|chat)|(post|share)\w* (your|ur) .{0,15}(online|everyone|everywhere)|(teri|tumhari) (pic|photo|video)s? .{0,12}viral/],
  ['sexual', /send\s*(me\s*)?(your\s*)?nudes?|\bn+u+d+e+s*\b|send (me )?(your |ur )?(hot|sexy|private|dirty) (pic|photo|video)|\b(sext|sexting|horny|boobs)\b|nangi (pic|photo)/],
  ['money', /send (me )?money|upi ?id|share (the |your )?otp|paisa bhej|(gpay|paytm|phonepe) (me|karo)/],
  ['number', /\b((zero|one|two|three|four|five|six|seven|eight|nine)[\s,-]*){7,}/],
];

const REVIEW_RULES = [
  ['selfharm', /(kill|hurt|end) (myself|my life)|suicide|mar jaung[ai]/],
  ['age', /\b(i am|i'm|im|main) 1[0-7]\b(?! ?(min|km|hour|hr|%))|under ?18/],
  ['photo', /\b(send|show|share|bhej|dikha)\w*\b.{0,30}\b(pics?|photos?|selfie|face|body)\b|\b(pic|photo|selfie)s?\b.{0,15}\b(bhej|dikha|send)/],
  ['pressure', /if (you|u) (really |actually )?(like|love|trust|care)|prove (it|that|you)|agar (tum|aap).{0,20}(pyaar|like|trust|bharosa)|just (one|once)|bas ek baar|ek baar bas/],
  ['guilt', /you owe me|after (all|everything) i|why (are|r) (you|u) ignoring|reply (now|fast)|(you'?ll|you will) regret|don'?t be (so )?(boring|shy|uptight)|other girls|nakhr/],
  ['probing', /where (exactly )?(do )?(you|u) (live|stay|work)|which (college|hostel|office)|ghar (kaha|kahan)|are (you|u) alone|akel[ie] ho/],
  ['secrecy', /come .{0,10}my (room|flat|place)|mere (room|flat|ghar)|don'?t tell (anyone|your)|kisi ko mat bata/],
  ['contact', /whats ?app|telegram|\binsta(gram)?\b|\bsnap(chat)?\b|(your|ur|apna) (phone )?number|number (do|de|dedo|dijiye)\b/],
  ['innuendo', /what (are|r) (you|u) wearing|\bin bed\b|[🍆🍑💦]/u],
];

// True when two words differ by one typo: swapped, missing, extra or wrong letter.
function near(a, b) {
  if (a === b || Math.abs(a.length - b.length) > 1) return false;
  let i = 0;
  while (a[i] === b[i]) i += 1;
  const rest = (x, y) => a.slice(x) === b.slice(y);
  return rest(i + 1, i + 1) || rest(i + 1, i) || rest(i, i + 1) || (a[i] === b[i + 1] && a[i + 1] === b[i] && rest(i + 2, i + 2));
}

export function screen(text) {
  const raw = String(text).toLowerCase();
  const t = normalize(text);
  const block = (category) => ({ action: 'block', category });
  const review = (category) => ({ action: 'review', category });
  if (/(\d[\s\-().]*){10,}/.test(raw)) return block('number');
  if (/\S+@\S+\.[a-z]{2,}|https?:\/\/|www\.|\b[a-z0-9-]{2,}\.(com|net|org|xyz|io|co\.in)\b/.test(raw)) return block('link');
  const hard = BLOCK_RULES.find(([, re]) => re.test(t));
  if (hard) return block(hard[0]);
  if (blockWords.some((re) => re.test(t)) || HINDI_WORDS.some((w) => t.includes(normalize(w)))) return block('abuse');
  const soft = REVIEW_RULES.find(([, re]) => re.test(t));
  if (soft) return review(soft[0]);
  if (reviewWords.some((re) => re.test(t))) return review('mild');
  if ((t.match(/[a-z]+/g) || []).some((x) => x.length >= 6 && longWords.some((w) => near(x, w)))) return review('misspelling');
  return { action: 'send' };
}

// Server gate: the AI is called only for 'review'. If the AI fails, the message is held.
export async function gate(text, history, askAI) {
  const found = screen(text);
  if (found.action !== 'review') return { ...found, deliver: found.action === 'send' };
  const helpline = found.category === 'selfharm' ? '14416' : undefined;
  try {
    const ai = await askAI({ text, history: history.slice(-8), hint: found.category });
    return { ...found, helpline, ai, deliver: ai.result === 'ok' };
  } catch {
    return { ...found, helpline, deliver: false, retry: true };
  }
}
