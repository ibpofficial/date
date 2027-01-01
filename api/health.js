// Reports ONLY true/false for each environment variable. Never returns values.
// Safe to leave public: it exposes configuration presence, not secrets.
const REQUIRED = ['SUPABASE_URL', 'SUPABASE_SERVICE_ROLE_KEY', 'GEMINI_API_KEY', 'FIREBASE_SERVICE_ACCOUNT_JSON'];

const REPORTED = [
  ...REQUIRED,
  'SUPABASE_BUCKET',
  'GEMINI_MODEL',
  'FIREBASE_WEB_API_KEY',
  'VITE_FIREBASE_API_KEY',
  'FIREBASE_DATABASE_URL',
  'FIREBASE_DATABASE_SECRET',
];

export default function handler(req, res) {
  if (req.method !== 'GET' && req.method !== 'HEAD') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const env = {};
  for (const name of REPORTED) {
    env[name] = Boolean(process.env[name]?.trim());
  }

  const missing = REQUIRED.filter((name) => !env[name]);
  const ok = missing.length === 0;

  res.setHeader('Cache-Control', 'no-store');
  if (req.method === 'HEAD') return res.status(ok ? 200 : 503).end();
  return res.status(ok ? 200 : 503).json({
    ok,
    env,
    missingRequired: missing,
  });
}
