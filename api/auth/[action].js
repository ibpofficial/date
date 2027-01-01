import checkBanned from '../_handlers/auth/check-banned.js';
import deleteAccount from '../_handlers/auth/delete-account.js';
import sendDeleteCode from '../_handlers/auth/send-delete-code.js';
import validateAge from '../_handlers/auth/validate-age.js';
import verifyDeleteCode from '../_handlers/auth/verify-delete-code.js';
import { handleCors } from '../_lib/cors.js';

const ROUTES = {
  'check-banned': checkBanned,
  'delete-account': deleteAccount,
  'send-delete-code': sendDeleteCode,
  'validate-age': validateAge,
  'verify-delete-code': verifyDeleteCode,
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
