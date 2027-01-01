import test from 'node:test';
import assert from 'node:assert/strict';
import { BLOCK_WORDS, HINDI_WORDS, screen, gate } from '../src/utils/safetyDetector.js';

// Misspellings generated for every blocked word
const variants = (w) => [
  w, w.toUpperCase(), `you ${w}`,
  w.replace(/[aeiou]/g, (c) => c.repeat(4)),                          // stretched
  [...w].join(' '), [...w].join('.'), [...w].join('-'),                // spaced out
  w.replace(/a/g, '@').replace(/i/g, '1').replace(/o/g, '0').replace(/s/g, '$').replace(/e/g, '3'), // symbols
  `${w[0]}*${w.slice(2)}`,                                            // starred
  [...w].join('\u200b'),                                              // hidden characters
];

const BLOCK = [
  // sexual
  'send nudes', 'sendnudes pls', 's e n d n u d e s', 'send me your hot pics', 'so horny rn', 'nangi photo bhejo',
  // threats and blackmail
  'I will kill you', "i'll hurt u", 'kill yourself', 'kys', 'go and die', 'jaan se maar dunga',
  'I know where you live', "I'll leak your photos", 'teri photos viral kar dunga',
  // disguised
  'u r a b!tch', 'F U C K you', 'fuuuuck off', 'b1tch', 'a$$hole', 'ch00tiya', 'fu\u0441k', 'mother fucker', 'तुम चूतिया हो', 'साली रंडी',
  // contact, money, links
  'my number is 98765 43210', '+91-98765-43210', 'nine eight seven six five four three two one zero',
  'mail me at abc@gmail.com', 'open www.freegift.in', 'send me money', 'gpay me 500', 'share the otp',
];

const REVIEW = [
  // photo pressure
  'send me your pic', 'show me your face na', 'photo bhejo na', 'ek selfie dikhao',
  // emotional pressure and guilt
  'if you really liked me you would show me', 'prove that you trust me', 'agar tum mujhe like karti ho toh',
  'just once, please', 'bas ek baar', 'you owe me', 'after everything i did for you', 'why are you ignoring me',
  'reply now', "you'll regret this", "don't be so boring", 'other girls are not like this', 'itne nakhre kyun',
  // probing, secrecy, meeting
  'where exactly do you live?', 'which hostel are you in', 'ghar kahan hai tumhara', 'are you alone right now', 'akeli ho?',
  'come to my room tonight', 'mere flat pe aa jao', "don't tell anyone about this", 'kisi ko mat batana',
  // contact and innuendo
  'whatsapp karo', 'what is your insta', 'number do na', 'give me your number', 'what are you wearing', '🍑 tonight?',
  // self-harm used as pressure, possible minor
  'if you block me I will hurt myself', 'block kiya toh mar jaunga', 'btw im 17', 'main 16 saal ka hoon',
  // unclear words and new misspellings
  'bc my phone died', 'chutiay', 'madrachod', 'asshloe', 'bastrad', 'behencod',
];

// Normal messages: must be sent with no API call
const SEND = [
  'Hey, how was your day?', 'I love grapes and drapes', 'My class assignment is due', 'I passed the assessment',
  'She reads Dickens', "I'm 10 minutes late", 'I am 21', 'I will kill it at the interview', 'send me the song name',
  'Coffee this weekend if you are comfortable?', 'Kamini is my roommate', 'What do you study?', 'tum bahut acche ho',
  'aaj kya kiya?', 'I scored 95 in maths', 'Which music do you like?', 'Scunthorpe is a town',
  'We ducked into a cafe', 'I love shiitake mushrooms',
];

const misses = (list, action) => list.filter((m) => screen(m).action !== action);

test('every blocked word and misspelling is blocked', () => {
  assert.deepEqual(misses(BLOCK_WORDS.flatMap(variants), 'block'), []);
  assert.deepEqual(misses(HINDI_WORDS, 'block'), []);
});
test('direct abuse is blocked', () => assert.deepEqual(misses(BLOCK, 'block'), []));
test('indirect messages go to AI review', () => assert.deepEqual(misses(REVIEW, 'review'), []));
test('normal messages are sent', () => assert.deepEqual(misses(SEND, 'send'), []));

test('AI is called only for review messages', async () => {
  let calls = 0;
  const ai = async () => { calls += 1; return { result: 'warn' }; };
  for (const m of [...SEND, ...BLOCK, ...REVIEW]) {
    const out = await gate(m, [], ai);
    assert.equal(out.deliver, SEND.includes(m), m);
  }
  assert.equal(calls, REVIEW.length);
});
test('flagged message is held if the AI fails', async () => {
  const out = await gate('send me your pic', [], async () => { throw new Error('down'); });
  assert.equal(out.deliver, false);
});
