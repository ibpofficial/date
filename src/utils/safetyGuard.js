// Shared safety validation for 10-digit phone numbers, abusive language, and foul play.

const ABUSE_AND_FOUL_PLAY_PATTERNS = [
  /\b(fuck|fucking|fucker|motherfucker|bitch|asshole|bastard|slut|whore|cunt|dickhead|chutiya|madarchod|behenchod|bhosdike|harami|kamina|gandu|randi|lavde|mc|bc)\b/i,
  /\b(kill\s+yourself|kys|rape|nudes|send\s+nudes|sext|horny)\b/i,
  /\b(send\s+money|transfer\s+money|paytm|gpay|phonepe|upi\s*id|bank\s+account|share\s+otp|crypto\s+invest|whatsapp\s+me|telegram\s+me)\b/i,
];

/**
 * Detects any 10-digit (or longer) mobile/phone number, even with spaces, dashes, dots, or country code.
 */
export function containsTenDigitNumber(text) {
  if (!text || typeof text !== 'string') return false;
  // Match runs of digits separated by optional spaces, hyphens, dots, or parentheses
  const phoneLikeMatches = text.match(/(?:\+?\d[\d\s\-().]{7,}\d|\d{10,})/g);
  if (!phoneLikeMatches) return false;
  return phoneLikeMatches.some((chunk) => {
    const digitsOnly = chunk.replace(/\D/g, '');
    return digitsOnly.length >= 10;
  });
}

/**
 * Detects abusive language, harassment, or foul-play/scam patterns.
 */
export function containsAbusiveLanguage(text) {
  if (!text || typeof text !== 'string') return false;
  return ABUSE_AND_FOUL_PLAY_PATTERNS.some((re) => re.test(text));
}

/**
 * Validates user text for 10-digit phone numbers (always blocked) and
 * optionally abusive language / foul play (on by default, user-toggleable in Settings).
 */
export function validateSafeText(text, { checkAbuse = true } = {}) {
  if (!text || typeof text !== 'string') return { ok: true };

  if (containsTenDigitNumber(text)) {
    return {
      ok: false,
      code: 'PHONE_NUMBER',
      error:
        'Sharing a 10-digit mobile number is not permitted. Sharing your phone number with unknown users is not safe.',
    };
  }

  if (checkAbuse && containsAbusiveLanguage(text)) {
    return {
      ok: false,
      code: 'ABUSE_OR_FOUL_PLAY',
      error:
        'Abusive language or unsafe foul-play content is not allowed. Please keep conversations respectful.',
    };
  }

  return { ok: true };
}
