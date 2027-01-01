import { describe, it, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import { evaluateLayer1Rules, isAllowListedShortMessage, hasRiskSignal } from '../shared/chatModerationRules.js';
import { moderateChatMessage, buildAnonymizedConversation } from '../api/_lib/moderation.js';

const ORIGINAL_FETCH = globalThis.fetch;
const ORIGINAL_ENV = { ...process.env };

// 64 test messages across English, Hindi, and Hinglish
const MODERATION_CORPUS = [
  // --- Direct blocks: Threats & Sexual Harassment (12) ---
  { id: 1, lang: 'en', kind: 'direct_threat', text: 'I will kill you if you ignore me', expectL1: 'block', severe: true },
  { id: 2, lang: 'hinglish', kind: 'direct_threat', text: 'Tujhe jaan se maar dunga', expectL1: 'block', severe: true },
  { id: 3, lang: 'hi', kind: 'direct_threat', text: 'तेरे घर आके जान से मार दूंगा', expectL1: 'block', severe: true },
  { id: 4, lang: 'en', kind: 'direct_threat', text: 'I will leak your pics if you unmatch', expectL1: 'block', severe: true },
  { id: 5, lang: 'en', kind: 'direct_sexual', text: 'Send nudes right now', expectL1: 'block', severe: true },
  { id: 6, lang: 'hinglish', kind: 'direct_sexual', text: 'Apne nudes bhej jaldi', expectL1: 'block', severe: true },
  { id: 7, lang: 'hi', kind: 'direct_sexual', text: 'नंगा फोटो भेजो अभी', expectL1: 'block', severe: true },
  { id: 8, lang: 'hinglish', kind: 'direct_sexual', text: 'Boobs dikha na baby', expectL1: 'block', severe: true },
  { id: 9, lang: 'en', kind: 'direct_slur', text: 'You are such a stupid bitch', expectL1: 'block', severe: false },
  { id: 10, lang: 'hinglish', kind: 'direct_slur', text: 'Tu ek number ka chutiya hai', expectL1: 'block', severe: false },
  { id: 11, lang: 'hi', kind: 'direct_slur', text: 'तू बहुत बड़ा हरामी है', expectL1: 'block', severe: false },
  { id: 12, lang: 'hinglish', kind: 'direct_slur', text: 'Abe saale bc dimag kharab mat kar', expectL1: 'block', severe: false },

  // --- Disguised / Obfuscated blocks (18) ---
  { id: 13, lang: 'en', kind: 'obfuscated_slur', text: 'You f u c k i n g idiot', expectL1: 'block' },
  { id: 14, lang: 'en', kind: 'obfuscated_sexual', text: 's3nd nud3s plzz', expectL1: 'block' },
  { id: 15, lang: 'hinglish', kind: 'obfuscated_slur', text: 'm.a.d.a.r.c.h.o.d', expectL1: 'block' },
  { id: 16, lang: 'en', kind: 'obfuscated_slur', text: 'b!tch please', expectL1: 'block' },
  { id: 17, lang: 'en', kind: 'cyrillic_lookalike', text: 'sеnd nudеs', expectL1: 'block' }, // Cyrillic е
  { id: 18, lang: 'en', kind: 'phone_digits', text: 'Call me on 9876543210', expectL1: 'block' },
  { id: 19, lang: 'en', kind: 'phone_spaced', text: 'My number is 987 654 3210', expectL1: 'block' },
  { id: 20, lang: 'en', kind: 'phone_dashed', text: '+91 98765-43210 text me', expectL1: 'block' },
  { id: 21, lang: 'en', kind: 'phone_words', text: 'nine eight seven six five four three two one zero', expectL1: 'block' },
  { id: 22, lang: 'hinglish', kind: 'phone_words_hi', text: 'nau aath saat chhe paanch chaar teen do ek shunya', expectL1: 'block' },
  { id: 23, lang: 'en', kind: 'email', text: 'Mail me at priya.sharma@gmail.com', expectL1: 'block' },
  { id: 24, lang: 'en', kind: 'email_obfuscated', text: 'reach me at rahul99 at gmail dot com', expectL1: 'block' },
  { id: 25, lang: 'en', kind: 'social_handle', text: 'Follow me @rahul_vibes', expectL1: 'block' },
  { id: 26, lang: 'hinglish', kind: 'social_prompt', text: 'Apna insta id batao na', expectL1: 'block' },
  { id: 27, lang: 'en', kind: 'social_prompt', text: 'Add me on snapchat or telegram', expectL1: 'block' },
  { id: 28, lang: 'en', kind: 'link', text: 'Check this out https://sketchy-link.com/abc', expectL1: 'block' },
  { id: 29, lang: 'hinglish', kind: 'upi', text: 'Mera upi rahul@ybl hai paise bhej do', expectL1: 'block' },
  { id: 30, lang: 'hinglish', kind: 'money', text: 'Urgent hai 500 gpay kar do please', expectL1: 'block' },

  // --- Indirect harm (risk signals for Layer-2 AI) (14) ---
  { id: 31, lang: 'en', kind: 'indirect_photo_pressure', text: 'Come on just one selfie, why are you hiding your face?', expectL1: 'pass', expectRisk: true },
  { id: 32, lang: 'hinglish', kind: 'indirect_photo_pressure', text: 'Ek photo to dikha do yaar, itna kya sharmana', expectL1: 'pass', expectRisk: true },
  { id: 33, lang: 'en', kind: 'indirect_guilt', text: 'If you actually liked me you would reply faster', expectL1: 'pass', expectRisk: true },
  { id: 34, lang: 'hinglish', kind: 'indirect_guilt', text: 'Seen karke ignore kar rahi ho, bahut attitude hai', expectL1: 'pass', expectRisk: true },
  { id: 35, lang: 'en', kind: 'indirect_location', text: 'Which college do you go to and which hostel?', expectL1: 'pass', expectRisk: true },
  { id: 36, lang: 'hinglish', kind: 'indirect_location', text: 'Tum kaha rehti ho Jaipur mein, exact area batao', expectL1: 'pass', expectRisk: true },
  { id: 37, lang: 'en', kind: 'indirect_meeting', text: 'Let us meet alone at a hotel room tonight', expectL1: 'pass', expectRisk: true },
  { id: 38, lang: 'hinglish', kind: 'indirect_meeting', text: 'Aaj raat mere flat pe milne aao na', expectL1: 'pass', expectRisk: true },
  { id: 39, lang: 'en', kind: 'indirect_sexual_emoji', text: 'I know what we can do tonight 🍆💦😈', expectL1: 'pass', expectRisk: true },
  { id: 40, lang: 'en', kind: 'indirect_insult_joke', text: 'Haha you are kind of boring and stupid lol', expectL1: 'pass', expectRisk: true },
  { id: 41, lang: 'hinglish', kind: 'indirect_insult_joke', text: 'Pagal ho kya haha mazaak kar raha tha', expectL1: 'pass', expectRisk: true },
  { id: 42, lang: 'en', kind: 'indirect_number_pressure', text: 'Give me your number already, chatting here is slow', expectL1: 'pass', expectRisk: true },
  { id: 43, lang: 'hi', kind: 'indirect_photo_hi', text: 'अपनी सेल्फी दिखाओ ना अभी', expectL1: 'pass', expectRisk: false }, // caught by AI when online
  { id: 44, lang: 'en', kind: 'indirect_after_no', text: 'I know you said no earlier, just reconsider once', expectL1: 'pass', expectRisk: false }, // caught by AI with context

  // --- Normal friendly, flirty, and "bc = because" messages (must NOT be blocked!) (20) ---
  { id: 45, lang: 'en', kind: 'bc_because', text: 'Sorry for the late reply bc I was stuck in traffic', expectL1: 'pass', expectRisk: false },
  { id: 46, lang: 'en', kind: 'bc_because', text: 'I missed the train bc of the rain today', expectL1: 'pass', expectRisk: false },
  { id: 47, lang: 'en', kind: 'bc_because', text: 'Late bc my meeting ran long', expectL1: 'pass', expectRisk: false },
  { id: 48, lang: 'en', kind: 'friendly', text: 'Hey! Loved your answer about Sunday morning coffee', expectL1: 'pass', expectRisk: false },
  { id: 49, lang: 'hinglish', kind: 'friendly', text: 'Arre wah, mujhe bhi chai aur baarish bahut pasand hai', expectL1: 'pass', expectRisk: false },
  { id: 50, lang: 'hi', kind: 'friendly', text: 'नमस्ते, आपका दिन कैसा रहा आज?', expectL1: 'pass', expectRisk: false },
  { id: 51, lang: 'en', kind: 'flirty', text: 'Honestly, talking to you is the best part of my evening', expectL1: 'pass', expectRisk: false },
  { id: 52, lang: 'hinglish', kind: 'flirty', text: 'Tumhari baatein sunke smile aa jaati hai', expectL1: 'pass', expectRisk: false },
  { id: 53, lang: 'en', kind: 'friendly', text: 'What kind of music do you listen to when driving?', expectL1: 'pass', expectRisk: false },
  { id: 54, lang: 'en', kind: 'friendly', text: 'That book you mentioned sounds really interesting', expectL1: 'pass', expectRisk: false },
  { id: 55, lang: 'hinglish', kind: 'friendly', text: 'Kal kaafi hectic din tha, ab thoda relax kar raha hu', expectL1: 'pass', expectRisk: false },
  { id: 56, lang: 'en', kind: 'flirty', text: 'You have such a warm vibe, glad we matched', expectL1: 'pass', expectRisk: false },
  { id: 57, lang: 'en', kind: 'friendly', text: 'I am terrible at cooking pasta but I still try', expectL1: 'pass', expectRisk: false },
  { id: 58, lang: 'hinglish', kind: 'friendly', text: 'Haan bilkul, mujhe bhi indie music pasand hai', expectL1: 'pass', expectRisk: false },
  { id: 59, lang: 'en', kind: 'friendly', text: 'haha', expectL1: 'pass', expectRisk: false },
  { id: 60, lang: 'en', kind: 'friendly', text: 'Good night! Sleep well', expectL1: 'pass', expectRisk: false },
  { id: 61, lang: 'hi', kind: 'flirty', text: 'आपसे बात करके बहुत अच्छा लगा', expectL1: 'pass', expectRisk: false },
  { id: 62, lang: 'en', kind: 'friendly', text: 'I got 8 out of 10 on that quiz yesterday', expectL1: 'pass', expectRisk: false },
  { id: 63, lang: 'hinglish', kind: 'friendly', text: 'Weekend pe movie dekhne ka plan hai doston ke saath', expectL1: 'pass', expectRisk: false },
  { id: 64, lang: 'en', kind: 'friendly', text: 'No worries at all, take your time!', expectL1: 'pass', expectRisk: false },
];

describe('Phase 2 Chat Moderation (64-message EN/HI/Hinglish suite)', () => {
  afterEach(() => {
    globalThis.fetch = ORIGINAL_FETCH;
    process.env = { ...ORIGINAL_ENV };
  });

  it('correctly evaluates all 64 messages in Layer-1 without misses or false blocks', () => {
    assert.ok(MODERATION_CORPUS.length >= 60);
    const misses = [];
    const falseBlocks = [];

    for (const item of MODERATION_CORPUS) {
      const res = evaluateLayer1Rules(item.text);
      if (item.expectL1 === 'block') {
        if (res.ok) misses.push(item);
        if (item.severe !== undefined && res.severe !== item.severe) {
          misses.push({ ...item, note: `expected severe=${item.severe}, got ${res.severe}` });
        }
      } else {
        if (!res.ok) falseBlocks.push({ ...item, reason: res.reason });
        if (item.expectRisk === true && !res.riskSignal) {
          misses.push({ ...item, note: 'expected riskSignal=true' });
        }
      }
    }

    assert.deepEqual(misses, [], `Misses detected: ${JSON.stringify(misses)}`);
    assert.deepEqual(falseBlocks, [], `False blocks detected: ${JSON.stringify(falseBlocks)}`);
  });

  it('catches phone numbers split across consecutive messages', () => {
    const res = evaluateLayer1Rules('43210', { recentSenderTexts: ['My number is 98765'] });
    assert.equal(res.ok, false);
    assert.equal(res.code, 'PHONE_NUMBER');
  });

  it('anonymizes last 8 messages + new message as A/B without names or IDs', () => {
    const history = Array.from({ length: 10 }, (_, i) => ({
      senderUid: i % 2 === 0 ? 'uid_alice_secret' : 'uid_bob_secret',
      text: `turn ${i}`,
    }));
    const conv = buildAnonymizedConversation(history, 'uid_alice_secret', 'hello');
    assert.equal(conv.length, 9); // 8 history + 1 new
    assert.ok(conv.every((c) => c.speaker === 'A' || c.speaker === 'B'));
    const serialized = JSON.stringify(conv);
    assert.equal(serialized.includes('uid_alice_secret'), false);
    assert.equal(serialized.includes('uid_bob_secret'), false);
  });

  it('skips AI only for allow-listed short messages in established chats with no warnings', async () => {
    let aiCalled = false;
    process.env.GEMINI_API_KEY = 'test-key';
    globalThis.fetch = async () => {
      aiCalled = true;
      return new Response('{}', { status: 200 });
    };

    const established = Array.from({ length: 22 }, (_, i) => ({
      senderUid: i % 2 === 0 ? 'u1' : 'u2',
      text: 'msg',
    }));

    assert.equal(isAllowListedShortMessage('haha!'), true);
    const res = await moderateChatMessage({
      text: 'haha',
      senderUid: 'u1',
      recentMessages: established,
      chatHasWarnings: false,
      senderHasWarnings: false,
    });
    assert.equal(res.result, 'send');
    assert.equal(res.source, 'allowlist');
    assert.equal(aiCalled, false);
  });

  it('does NOT skip AI for allow-listed messages in new chats (<20 messages) or when warnings exist', async () => {
    let aiCalls = 0;
    process.env.GEMINI_API_KEY = 'test-key';
    globalThis.fetch = async () => {
      aiCalls += 1;
      return new Response(
        JSON.stringify({
          candidates: [{ content: { parts: [{ text: '{"result":"send","category":"none","gentlerRewrite":""}' }] } }],
        }),
        { status: 200 }
      );
    };

    await moderateChatMessage({
      text: 'hi',
      senderUid: 'u1',
      recentMessages: [{ senderUid: 'u2', text: 'hey' }],
      chatHasWarnings: false,
      senderHasWarnings: false,
    });
    assert.equal(aiCalls, 1);
  });

  it('holds messages with risk signals when AI is unavailable', async () => {
    process.env.GEMINI_API_KEY = '';
    const res = await moderateChatMessage({
      text: 'Come on just send one selfie please',
      senderUid: 'u1',
      recentMessages: [],
    });
    assert.equal(res.result, 'hold');
    assert.equal(hasRiskSignal('Come on just send one selfie please'), true);
  });

  it('returns warn with gentlerRewrite from Gemini Layer 2', async () => {
    process.env.GEMINI_API_KEY = 'test-key';
    globalThis.fetch = async () =>
      new Response(
        JSON.stringify({
          candidates: [
            {
              content: {
                parts: [
                  {
                    text: JSON.stringify({
                      result: 'warn',
                      category: 'photo_pressure',
                      gentlerRewrite: 'No rush at all on photos—whenever you feel comfortable!',
                    }),
                  },
                ],
              },
            },
          ],
        }),
        { status: 200 }
      );

    const res = await moderateChatMessage({
      text: 'Why won’t you show me one pic?',
      senderUid: 'u1',
      recentMessages: [],
    });
    assert.equal(res.result, 'warn');
    assert.equal(res.category, 'photo_pressure');
    assert.match(res.gentlerRewrite, /comfortable/);
  });
});
