const FIREBASE_API_KEY =
  process.env.FIREBASE_WEB_API_KEY ||
  process.env.VITE_FIREBASE_API_KEY ||
  'AIzaSyCE0_rW2kt_zRXKAL4N3TM_QsZkTPpzdm4';

export async function verifyFirebaseToken(req) {
  const authHeader = req.headers.authorization || req.headers.Authorization || '';
  if (!authHeader.startsWith('Bearer ')) {
    return null;
  }
  const idToken = authHeader.slice(7).trim();
  if (!idToken) return null;

  try {
    const res = await fetch(
      `https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=${FIREBASE_API_KEY}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ idToken }),
      }
    );
    if (!res.ok) return null;
    const data = await res.json();
    const user = data?.users?.[0];
    if (!user?.localId) return null;
    let claims = {};
    if (user.customAttributes) {
      try {
        claims = JSON.parse(user.customAttributes);
      } catch {
        claims = {};
      }
    }
const ADMIN_EMAILS = new Set(['25tec2cs089@vgu.ac.in']);

    return {
      uid: user.localId,
      email: user.email || '',
      isAdmin: Boolean(claims.admin) || ADMIN_EMAILS.has(String(user.email || '').trim().toLowerCase()),
      idToken,
    };
  } catch {
    return null;
  }
}
