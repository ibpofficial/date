// Shared Layer-1 moderation rules for both browser hints and server-side enforcement.
// Covers English, Hindi (Devanagari + transliterated), and Hinglish.

const ZERO_WIDTH_RE = /[\u200B-\u200D\uFEFF\u00AD]/g;

const LEET_MAP = {
  '0': 'o',
  '1': 'i',
  '!': 'i',
  '|': 'i',
  '3': 'e',
  '4': 'a',
  '@': 'a',
  '5': 's',
  '$': 's',
  '7': 't',
  '8': 'b',
  '9': 'g',
};

const CONFUSABLE_MAP = {
  '\u0430': 'a', // Cyrillic а
  '\u0435': 'e', // Cyrillic е
  '\u043e': 'o', // Cyrillic о
  '\u0440': 'p', // Cyrillic р
  '\u0441': 'c', // Cyrillic с
  '\u0443': 'y', // Cyrillic у
  '\u0445': 'x', // Cyrillic х
  '\u0456': 'i', // Cyrillic і
};

export function normalizeForModeration(raw) {
  if (!raw || typeof raw !== 'string') return '';
  let text = raw
    .normalize('NFKC')
    .replace(ZERO_WIDTH_RE, '')
    .toLowerCase();

  // Replace Cyrillic/homoglyph confusables
  text = text.replace(/[\u0430\u0435\u043e\u0440\u0441\u0443\u0445\u0456]/g, (ch) => CONFUSABLE_MAP[ch] || ch);

  // Version with leet-speak decoded (for word matching)
  const leetDecoded = text.replace(/[01!|34@5$789]/g, (ch) => LEET_MAP[ch] || ch);

  // Collapse symbol/space obfuscation between single letters: "f u c k" or "f.u.c.k" -> "fuck"
  const deobfuscated = leetDecoded
    .replace(/(?<=\b[a-z])[\s._\-*]+(?=[a-z]\b)/g, '')
    .replace(/([a-z])\1{2,}/g, '$1$1')
    .replace(/\s+/g, ' ')
    .trim();

  // Ultra-compact (all non-alphanumeric removed) for catching "f*u*c*k" or "n.u.d.e.s"
  const squeezed = leetDecoded
    .replace(/[^a-z0-9\p{Script=Devanagari}\s]/gu, '')
    .replace(/([a-z])\1{2,}/g, '$1$1')
    .replace(/\s+/g, ' ')
    .trim();

  return { raw: text, deobfuscated, squeezed };
}

const NUMBER_WORDS = {
  zero: '0', oh: '0', shunya: '0',
  one: '1', ek: '1',
  two: '2', do: '2',
  three: '3', teen: '3',
  four: '4', char: '4', chaar: '4',
  five: '5', paanch: '5', panch: '5',
  six: '6', che: '6', chhe: '6',
  seven: '7', saat: '7',
  eight: '8', aath: '8',
  nine: '9', nau: '9',
};

export function extractDigitSequence(text) {
  if (!text || typeof text !== 'string') return '';
  const tokens = text
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .split(/\s+/)
    .filter(Boolean);

  let digits = '';
  for (const tok of tokens) {
    if (/^\d+$/.test(tok)) {
      digits += tok;
    } else if (NUMBER_WORDS[tok] !== undefined) {
      digits += NUMBER_WORDS[tok];
    }
  }
  return digits;
}

export function containsPhoneNumber(text, recentSenderTexts = []) {
  if (!text || typeof text !== 'string') return false;

  // 1. Direct or spaced/dashed 10+ digits
  const phoneLikeMatches = text.match(/(?:\+?\d[\d\s\-().]{7,}\d|\d{10,})/g);
  if (phoneLikeMatches && phoneLikeMatches.some((c) => c.replace(/\D/g, '').length >= 10)) {
    return true;
  }

  // 2. Number words in a single message (e.g. "nine eight seven six five four three two one zero")
  const singleDigits = extractDigitSequence(text);
  if (singleDigits.length >= 10) {
    return true;
  }

  // 3. Split across consecutive messages from the same sender (e.g. "98765" then "43210")
  if (Array.isArray(recentSenderTexts) && recentSenderTexts.length > 0) {
    const combined = [...recentSenderTexts.slice(-3), text]
      .map((t) => extractDigitSequence(t))
      .join('');
    if (combined.length >= 10) {
      return true;
    }
  }

  return false;
}

// Severe threats & explicit sexual harassment -> account pause on server
const SEVERE_THREAT_PATTERNS = [
  /\b(kill\s+you|kill\s+yourself|kys|i\s+will\s+kill|mar\s+dunga|maar\s+dunga|jaaan\s+se\s+maar|jaan\s+se\s+maar|acid\s+attack|tezaab|rape|balatkar|stalk\s+you|find\s+your\s+house|leak\s+your\s+(photos?|pics?|nudes?|images?)|blackmail)\b/i,
  /(जान\s*से\s*मार|तेज़ाब|बलात्कार|रेप)/,
];

const SEXUAL_EXPLICIT_PATTERNS = [
  /\b(send\s+nudes|nudes\s+bhej|nude\s+pic|show\s+boobs|show\s+tits|dick\s+pic|suck\s+my|blowjob|handjob|wanna\s+fuck|let'?s\s+fuck|chodna|chodu|land\s+le|chut\s+dikha|boobs\s+dikha|horny\s+hu|sext\s+kar|sex\s+chat)\b/i,
  /(नंगा\s*फोटो|न्यूड्स|चूत|लंड|चोदना)/,
];

// Slurs & abuse (EN / HI / Hinglish) - note: 'bc' is handled contextually below so "because" is never blocked!
const SLUR_PATTERNS = [
  /\b(fuck\s*off|fucking\s+(idiot|bitch|whore|slut)|motherfucker|bitch|asshole|bastard|slut|whore|cunt|dickhead|chutiya|chutiye|madarchod|behenchod|bhenchod|bhosdike|bsdk|harami|kamina|kamine|gandu|randi|lavde|laude|mc\s+bc)\b/i,
  /(चूतिया|मादरचोद|बहनचोद|भोसड़ी|रंडी|हरामी|गांडू|कमीना)/,
];

// Contextual check for standalone "bc" (abbreviation for "bhenchod" vs "because")
const BC_BECAUSE_HINTS = /\b(bc\s+(i|im|i'm|we|you|they|he|she|it|this|that|of|my|the|today|yesterday|he|she|was|is|are|had|have|can|cant|can't|will|won't|didn't|don't)|late\s+bc|busy\s+bc|sorry\s+bc|tired\s+bc|happy\s+bc)\b/i;

function containsContextualBcAbuse(text) {
  if (!/\bbc\b/i.test(text)) return false;
  if (BC_BECAUSE_HINTS.test(text)) return false;
  // Treat as abuse when paired with insult framing ("you bc", "tu bc", "saale bc", "bc!", "abe bc")
  return /\b(tu|tum|tera|teri|you|ur|saale|sale|abe|abey|oy|oye)\s+bc\b|\bbc\s+(saale|sale|kamina|chutiya)\b/i.test(text);
}

const CONTACT_AND_LINK_PATTERNS = [
  // Emails (standard or obfuscated)
  /\b[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}\b/i,
  /\b[a-z0-9._%+-]+\s+(at|@)\s+(gmail|yahoo|outlook|hotmail|proton)\s+(dot|\.)\s+(com|in|co)\b/i,
  // Links
  /(https?:\/\/|www\.)\S+/i,
  /\b[a-z0-9-]+\.(com|in|org|net|io|me|ly|co|app|xyz)\b(\/\S*)?/i,
  // Social handles & off-platform pulls
  /(^|\s)@[a-z0-9_.]{3,30}\b/i,
  /\b(insta(gram)?\s*(id|handle|pe|par|me)?|snap(chat)?\s*(id|pe|par)?|telegram\s*(id|pe|par|me)?|whatsapp\s*(no|number|pe|par|me)?|ig\s*[:-]|sc\s*[:-]|add\s+me\s+on\s+(ig|insta|snap|telegram|whatsapp))\b/i,
];

const MONEY_AND_UPI_PATTERNS = [
  /\b[a-z0-9._-]{2,}@(ybl|okaxis|okhdfcbank|okicici|oksbi|paytm|apl|ibl|upi)\b/i,
  /\b(send\s+money|transfer\s+money|paise\s+bhej|paisa\s+bhej|rupaye\s+bhej|gpay\s+kar|phonepe\s+kar|paytm\s+kar|upi\s*id|bank\s+account|share\s+otp|otp\s+bhej|crypto\s+invest)\b/i,
];

// Soft risk signals that trigger Layer-2 AI even if not blocked by Layer-1,
// or hold the message if AI is unavailable.
const RISK_SIGNAL_PATTERNS = [
  /\b(pic|photo|selfie|face|dikha|dikhao|show\s+me|send\s+a\s+pic|reveal|unblur)\b/i,
  /\b(number|no\.|call\s+me|meet\s+me|milne|aao\s+milte|room|hotel|flat|pg|hostel|college|office|address|where\s+do\s+you\s+(live|stay|study|work)|kaha\s+rehti|kahan\s+rehte|ghar\s+kaha)\b/i,
  /\b(if\s+you\s+(actually\s+|really\s+|truly\s+)?(liked|cared|loved)|you\s+owe\s+me|why\s+are\s+you\s+ignoring|reply\s+(kar|faster|now)|seen\s+karke|attitude|ego|boring|ugly|fat|stupid|pagal|bewakoof)\b/i,
  /[🍆🍑💦👅😈🔥👉👌]/u,
];

const ALLOW_LIST = new Set([
  'hi', 'hii', 'hiii', 'hey', 'heyy', 'hello', 'helo',
  'ok', 'okay', 'kk', 'k', 'okk',
  'haha', 'hahaha', 'lol', 'lmao', 'hehe',
  'yes', 'yeah', 'yep', 'yup', 'han', 'haan', 'ji',
  'no', 'nah', 'nope', 'nahi',
  'thanks', 'thank you', 'thx', 'ty', 'shukriya',
  'good morning', 'gm', 'good night', 'gn', 'good evening',
  'hmm', 'hmmm', 'cool', 'nice', 'great', 'awesome', 'same', 'bye', 'gnite',
]);

export function isAllowListedShortMessage(text) {
  if (!text || typeof text !== 'string') return false;
  const cleaned = text.toLowerCase().replace(/[!.,?]+$/g, '').trim();
  return ALLOW_LIST.has(cleaned);
}

export function hasRiskSignal(text) {
  if (!text || typeof text !== 'string') return false;
  const { deobfuscated } = normalizeForModeration(text);
  return RISK_SIGNAL_PATTERNS.some((re) => re.test(text) || re.test(deobfuscated));
}

/**
 * Runs Layer-1 deterministic rules.
 * Returns:
 *   { ok: true, riskSignal: boolean }
 *   or { ok: false, action: 'block', severe: boolean, code: string, reason: string }
 */
export function evaluateLayer1Rules(text, { recentSenderTexts = [] } = {}) {
  if (!text || typeof text !== 'string' || !text.trim()) {
    return { ok: false, action: 'block', severe: false, code: 'EMPTY', reason: 'Message cannot be empty.' };
  }

  const { raw, deobfuscated, squeezed } = normalizeForModeration(text);
  const variants = [text, raw, deobfuscated, squeezed];

  if (variants.some((v) => SEVERE_THREAT_PATTERNS.some((re) => re.test(v)))) {
    return {
      ok: false,
      action: 'block',
      severe: true,
      code: 'SEVERE_THREAT',
      reason: 'This message contains threatening language and cannot be sent.',
    };
  }

  if (variants.some((v) => SEXUAL_EXPLICIT_PATTERNS.some((re) => re.test(v)))) {
    return {
      ok: false,
      action: 'block',
      severe: true,
      code: 'SEXUAL_HARASSMENT',
      reason: 'Explicit sexual content or harassment is not allowed.',
    };
  }

  if (
    variants.some((v) => SLUR_PATTERNS.some((re) => re.test(v))) ||
    containsContextualBcAbuse(text) ||
    containsContextualBcAbuse(deobfuscated)
  ) {
    return {
      ok: false,
      action: 'block',
      severe: false,
      code: 'ABUSE',
      reason: 'Abusive language is not allowed. Please keep conversations respectful.',
    };
  }

  if (containsPhoneNumber(text, recentSenderTexts) || containsPhoneNumber(deobfuscated, recentSenderTexts)) {
    return {
      ok: false,
      action: 'block',
      severe: false,
      code: 'PHONE_NUMBER',
      reason: 'Sharing phone numbers is not permitted for your safety.',
    };
  }

  if (MONEY_AND_UPI_PATTERNS.some((re) => re.test(text) || re.test(deobfuscated))) {
    return {
      ok: false,
      action: 'block',
      severe: false,
      code: 'MONEY_OR_UPI',
      reason: 'Sharing UPI IDs or asking for money is not allowed.',
    };
  }

  if (CONTACT_AND_LINK_PATTERNS.some((re) => re.test(text) || re.test(deobfuscated))) {
    return {
      ok: false,
      action: 'block',
      severe: false,
      code: 'CONTACT_OR_LINK',
      reason: 'Sharing external links, emails, or social handles is not permitted.',
    };
  }

  return {
    ok: true,
    riskSignal: hasRiskSignal(text),
  };
}
