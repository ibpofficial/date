import send from '../_handlers/chat/send.js';
import appeal from '../_handlers/chat/appeal.js';
import react from '../_handlers/chat/react.js';
import screenshotAlert from '../_handlers/chat/screenshot-alert.js';
import disappearing from '../_handlers/chat/disappearing.js';
import { handleCors } from '../_lib/cors.js';

const ROUTES = {
  send,
  appeal,
  react,
  'screenshot-alert': screenshotAlert,
  disappearing,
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
