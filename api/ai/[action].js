import checkNoHuman from '../_handlers/ai/check-no-human.js';
import icebreaker from '../_handlers/ai/icebreaker.js';
import question from '../_handlers/ai/question.js';
import { handleCors } from '../_lib/cors.js';

const ROUTES = {
  'check-no-human': checkNoHuman,
  icebreaker,
  question,
};

export default async function handler(req, res) {
  if (handleCors(req, res)) return;
  const action = req.query?.action || String(req.url || '').split('?')[0].split('/').pop();
  const fn = ROUTES[action];
  if (!fn) {
    return res.status(404).json({ error: 'Not found' });
  }
  return fn(req, res);
}
