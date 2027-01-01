import send from '../_handlers/chat/send.js';
import appeal from '../_handlers/chat/appeal.js';
import { handleCors } from '../_lib/cors.js';

const ROUTES = {
  send,
  appeal,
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
