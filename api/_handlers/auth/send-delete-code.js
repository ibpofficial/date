import crypto from 'node:crypto';
import { verifyFirebaseToken } from '../../_lib/auth.js';
import { checkRateLimit } from '../../_lib/rateLimit.js';
import { readServerEnv } from '../../_lib/env.js';

function getSecret() {
  return readServerEnv('DELETE_CODE_SECRET') || readServerEnv('GEMINI_API_KEY') || 'unblur-delete-hmac';
}

export function signChallenge(uid, email, code, expiresAt) {
  const payload = `${uid}:${email}:${code}:${expiresAt}`;
  return crypto.createHmac('sha256', getSecret()).update(payload).digest('hex');
}

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const user = await verifyFirebaseToken(req);
  if (!user || !user.email) {
    return res.status(401).json({ error: 'Authenticated account with an email address is required.' });
  }

  if (!checkRateLimit(`del-code:${user.uid}`, 5, 300_000)) {
    return res.status(429).json({ error: 'Too many verification emails requested. Please wait a few minutes.' });
  }

  const resendKey = readServerEnv('RESEND_API_KEY');
  const fromEmail = readServerEnv('RESEND_FROM_EMAIL') || 'unblur <onboarding@resend.dev>';

  if (!resendKey) {
    return res.status(503).json({
      error: 'Email verification service (RESEND_API_KEY) is not configured on the server. Use Google Re-Authentication below to verify your identity.',
    });
  }

  const code = String(crypto.randomInt(100000, 999999));
  const expiresAt = Date.now() + 10 * 60 * 1000;
  const signature = signChallenge(user.uid, user.email, code, expiresAt);

  try {
    const emailRes = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${resendKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        from: fromEmail,
        to: [user.email],
        subject: 'unblur — Confirm permanent account deletion',
        html: `
          <div style="font-family:sans-serif;max-width:480px;margin:0 auto;padding:24px;color:#0F172A;">
            <h2 style="margin:0 0 12px;">Confirm account deletion</h2>
            <p style="font-size:14px;color:#475569;line-height:1.5;">
              We received a request to permanently delete your <strong>unblur</strong> account and all associated data.
              Enter this 6-digit verification code to confirm:
            </p>
            <div style="margin:20px 0;padding:16px;background:#F1F5F9;border-radius:12px;text-align:center;font-size:28px;font-weight:700;letter-spacing:6px;">
              ${code}
            </div>
            <p style="font-size:12px;color:#64748B;">
              This code expires in 10 minutes. If you did not request this, you can safely ignore this email.
            </p>
          </div>
        `,
      }),
    });

    if (!emailRes.ok) {
      const errText = await emailRes.text().catch(() => '');
      console.error('[send-delete-code] Resend error:', emailRes.status, errText);
      return res.status(502).json({ error: 'Could not send verification email. Please use Google Re-Authentication below.' });
    }

    return res.status(200).json({
      sent: true,
      email: user.email,
      expiresAt,
      signature,
    });
  } catch (err) {
    console.error('[send-delete-code] exception:', err?.message || err);
    return res.status(500).json({ error: 'Failed to send verification email.' });
  }
}
