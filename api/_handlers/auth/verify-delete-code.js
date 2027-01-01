import { verifyFirebaseToken } from '../../_lib/auth.js';
import { signChallenge } from './send-delete-code.js';

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const user = await verifyFirebaseToken(req);
  if (!user || !user.email) {
    return res.status(401).json({ error: 'Unauthorized' });
  }

  const { code, expiresAt, signature } = req.body || {};
  if (!code || !expiresAt || !signature) {
    return res.status(400).json({ error: 'Missing verification code.' });
  }

  if (Date.now() > Number(expiresAt)) {
    return res.status(400).json({ error: 'Verification code has expired. Please request a new one.' });
  }

  const expected = signChallenge(user.uid, user.email, String(code).trim(), Number(expiresAt));
  if (expected !== signature) {
    return res.status(400).json({ error: 'Invalid verification code. Please check your email and try again.' });
  }

  return res.status(200).json({ verified: true });
}
