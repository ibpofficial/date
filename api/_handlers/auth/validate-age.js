import { handleCors } from '../../_lib/cors.js';
import { verifyFirebaseToken } from '../../_lib/auth.js';
import { checkRateLimit } from '../../_lib/rateLimit.js';

export default async function handler(req, res) {
  if (handleCors(req, res)) return;
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const user = await verifyFirebaseToken(req);
  if (!user) {
    return res.status(401).json({ error: 'Unauthorized: valid Firebase ID token required' });
  }

  if (!checkRateLimit(`age-val:${user.uid}`, 20, 60_000)) {
    return res.status(429).json({ error: 'Too many requests.' });
  }

  const { age, minAge, maxAge } = req.body || {};

  if (age !== undefined && age !== null && age !== '') {
    const numAge = Number(age);
    if (!Number.isFinite(numAge) || numAge < 18 || numAge > 35) {
      return res.status(400).json({
        valid: false,
        error: 'Age must be between 18 and 35 years old.',
      });
    }
  }

  if (minAge !== undefined || maxAge !== undefined) {
    const min = Number(minAge ?? 18);
    const max = Number(maxAge ?? 35);
    if (!Number.isFinite(min) || !Number.isFinite(max) || min < 18 || max > 35 || min > max) {
      return res.status(400).json({
        valid: false,
        error: 'Partner age range must be between 18 and 35.',
      });
    }
  }

  return res.status(200).json({ valid: true });
}
