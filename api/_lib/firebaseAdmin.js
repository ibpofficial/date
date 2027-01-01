import crypto from 'node:crypto';
import { readServerEnv } from './env.js';

let cachedToken = { token: '', expiresAt: 0, projectId: '' };

function getServiceAccount() {
  const raw = readServerEnv('FIREBASE_SERVICE_ACCOUNT_JSON');
  if (!raw) return null;
  const parsed = JSON.parse(raw);
  if (parsed.private_key && parsed.private_key.includes('\\n')) {
    parsed.private_key = parsed.private_key.replace(/\\n/g, '\n');
  }
  return parsed;
}

export function isFirebaseAdminConfigured() {
  try {
    return Boolean(readServerEnv('FIREBASE_SERVICE_ACCOUNT_JSON'));
  } catch {
    return false;
  }
}

export function getFirebaseDatabaseUrl() {
  return (
    readServerEnv('FIREBASE_DATABASE_URL') ||
    readServerEnv('VITE_FIREBASE_DATABASE_URL') ||
    'https://unblur-1852a-default-rtdb.firebaseio.com'
  ).replace(/\/$/, '');
}

function base64Url(input) {
  return Buffer.from(input)
    .toString('base64')
    .replace(/=/g, '')
    .replace(/\+/g, '-')
    .replace(/\//g, '_');
}

export async function getGoogleAccessToken() {
  const sa = getServiceAccount();
  if (!sa) throw new Error('FIREBASE_SERVICE_ACCOUNT_JSON is not configured.');

  if (cachedToken.token && cachedToken.expiresAt > Date.now() + 60_000) {
    return { token: cachedToken.token, projectId: cachedToken.projectId || sa.project_id };
  }

  const now = Math.floor(Date.now() / 1000);
  const header = base64Url(JSON.stringify({ alg: 'RS256', typ: 'JWT' }));
  const claim = base64Url(
    JSON.stringify({
      iss: sa.client_email,
      scope: [
        'https://www.googleapis.com/auth/userinfo.email',
        'https://www.googleapis.com/auth/firebase.database',
        'https://www.googleapis.com/auth/firebase.messaging',
        'https://www.googleapis.com/auth/identitytoolkit',
      ].join(' '),
      aud: 'https://oauth2.googleapis.com/token',
      exp: now + 3600,
      iat: now,
    })
  );

  const sign = crypto.createSign('RSA-SHA256');
  sign.update(`${header}.${claim}`);
  const signature = sign
    .sign(sa.private_key, 'base64')
    .replace(/=/g, '')
    .replace(/\+/g, '-')
    .replace(/\//g, '_');

  const assertion = `${header}.${claim}.${signature}`;
  const res = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: `grant_type=urn%3Aietf%3Aparams%3Aoauth%3Agrant-type%3Ajwt-bearer&assertion=${encodeURIComponent(assertion)}`,
  });

  if (!res.ok) {
    const errText = await res.text().catch(() => '');
    throw new Error(`OAuth token exchange failed: ${res.status} ${errText.slice(0, 150)}`);
  }

  const data = await res.json();
  cachedToken = {
    token: data.access_token,
    expiresAt: Date.now() + (Number(data.expires_in) || 3600) * 1000,
    projectId: sa.project_id,
  };
  return { token: cachedToken.token, projectId: cachedToken.projectId };
}

function generatePushId() {
  return `${Date.now().toString(36)}_${crypto.randomBytes(6).toString('hex')}`;
}

function createRef(path = '', query = {}) {
  const cleanPath = String(path || '').replace(/^\/+|\/+$/g, '');
  const dbBase = getFirebaseDatabaseUrl();

  const buildUrl = (token) => {
    const target = cleanPath ? `${dbBase}/${cleanPath}.json` : `${dbBase}/.json`;
    const params = new URLSearchParams({ access_token: token });
    if (query.orderBy) params.set('orderBy', JSON.stringify(query.orderBy));
    if (query.limitToLast) params.set('limitToLast', String(query.limitToLast));
    return `${target}?${params.toString()}`;
  };

  return {
    key: cleanPath.split('/').pop() || null,
    orderByChild(field) {
      return createRef(cleanPath, { ...query, orderBy: field });
    },
    limitToLast(n) {
      return createRef(cleanPath, { ...query, limitToLast: n });
    },
    async get() {
      const { token } = await getGoogleAccessToken();
      const res = await fetch(buildUrl(token));
      if (!res.ok) {
        throw new Error(`RTDB GET failed: ${res.status}`);
      }
      const val = await res.json();
      return {
        exists: () => val !== null && val !== undefined,
        val: () => val,
      };
    },
    async set(value) {
      const { token } = await getGoogleAccessToken();
      const res = await fetch(buildUrl(token), {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(value),
      });
      if (!res.ok) {
        throw new Error(`RTDB PUT failed: ${res.status}`);
      }
    },
    async update(patch) {
      const { token } = await getGoogleAccessToken();
      const res = await fetch(buildUrl(token), {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(patch),
      });
      if (!res.ok) {
        throw new Error(`RTDB PATCH failed: ${res.status}`);
      }
    },
    async remove() {
      const { token } = await getGoogleAccessToken();
      const res = await fetch(buildUrl(token), { method: 'DELETE' });
      if (!res.ok) {
        throw new Error(`RTDB DELETE failed: ${res.status}`);
      }
    },
    push() {
      const id = generatePushId();
      const childPath = cleanPath ? `${cleanPath}/${id}` : id;
      return {
        key: id,
        ...createRef(childPath),
      };
    },
    async transaction(updater) {
      const snap = await this.get();
      const nextVal = updater(snap.val());
      await this.set(nextVal);
      return {
        committed: true,
        snapshot: { val: () => nextVal },
      };
    },
  };
}

export function getAdminDb() {
  return {
    ref: (path = '') => createRef(path),
  };
}

export function getAdminAuth() {
  return {
    async getUser(uid) {
      const { token, projectId } = await getGoogleAccessToken();
      const res = await fetch(
        `https://identitytoolkit.googleapis.com/v1/projects/${projectId}/accounts:lookup`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({ localId: [uid] }),
        }
      );
      if (!res.ok) throw new Error(`Auth lookup failed: ${res.status}`);
      const data = await res.json();
      const u = data?.users?.[0];
      if (!u) throw new Error('User not found');
      return { uid: u.localId, email: u.email || '', disabled: Boolean(u.disabled) };
    },
    async updateUser(uid, { disabled }) {
      const { token, projectId } = await getGoogleAccessToken();
      const res = await fetch(
        `https://identitytoolkit.googleapis.com/v1/projects/${projectId}/accounts:update`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({ localId: uid, disableUser: Boolean(disabled) }),
        }
      );
      if (!res.ok) throw new Error(`Auth update failed: ${res.status}`);
    },
    async deleteUser(uid) {
      const { token, projectId } = await getGoogleAccessToken();
      const res = await fetch(
        `https://identitytoolkit.googleapis.com/v1/projects/${projectId}/accounts:delete`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({ localId: uid }),
        }
      );
      if (!res.ok) throw new Error(`Auth delete failed: ${res.status}`);
    },
  };
}
