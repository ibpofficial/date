import blurred from '../_handlers/photos/blurred.js';
import del from '../_handlers/photos/delete.js';
import reveal from '../_handlers/photos/reveal.js';
import upload from '../_handlers/photos/upload.js';
import { handleCors } from '../_lib/cors.js';

const ROUTES = {
  blurred,
  delete: del,
  reveal,
  upload,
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
