const SUPABASE_URL = (process.env.SUPABASE_URL || '').replace(/\/$/, '');
const SUPABASE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY || '';
const SUPABASE_BUCKET = process.env.SUPABASE_BUCKET || 'unblur-photos';

export function isSupabaseConfigured() {
  return Boolean(SUPABASE_URL && SUPABASE_KEY);
}

export async function uploadToSupabase(objectPath, buffer, contentType = 'image/jpeg') {
  const res = await fetch(
    `${SUPABASE_URL}/storage/v1/object/${SUPABASE_BUCKET}/${objectPath}`,
    {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${SUPABASE_KEY}`,
        apikey: SUPABASE_KEY,
        'Content-Type': contentType,
        'x-upsert': 'true',
      },
      body: buffer,
    }
  );
  if (!res.ok) {
    const errText = await res.text();
    throw new Error(`Supabase upload failed: ${res.status} ${errText}`);
  }
  return objectPath;
}

export async function listSupabasePrefix(prefix) {
  const res = await fetch(
    `${SUPABASE_URL}/storage/v1/object/list/${SUPABASE_BUCKET}`,
    {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${SUPABASE_KEY}`,
        apikey: SUPABASE_KEY,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ prefix, limit: 100, offset: 0 }),
    }
  );
  if (!res.ok) {
    const errText = await res.text().catch(() => '');
    throw new Error(`Supabase list failed: ${res.status} ${errText}`);
  }
  const items = await res.json();
  if (!Array.isArray(items)) return [];
  return items
    .filter((item) => item && item.name && !item.name.endsWith('/'))
    .map((item) => `${prefix.replace(/\/$/, '')}/${item.name}`);
}

export async function deleteFromSupabase(objectPaths) {
  if (!Array.isArray(objectPaths) || objectPaths.length === 0) return true;
  const res = await fetch(
    `${SUPABASE_URL}/storage/v1/object/${SUPABASE_BUCKET}`,
    {
      method: 'DELETE',
      headers: {
        Authorization: `Bearer ${SUPABASE_KEY}`,
        apikey: SUPABASE_KEY,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ prefixes: objectPaths }),
    }
  );
  return res.ok;
}

export async function createSignedSupabaseUrl(objectPath, expiresInSeconds = 120) {
  const res = await fetch(
    `${SUPABASE_URL}/storage/v1/object/sign/${SUPABASE_BUCKET}/${objectPath}`,
    {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${SUPABASE_KEY}`,
        apikey: SUPABASE_KEY,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ expiresIn: expiresInSeconds }),
    }
  );
  if (!res.ok) return null;
  const data = await res.json();
  if (!data?.signedURL) return null;
  return `${SUPABASE_URL}/storage/v1${data.signedURL}`;
}
