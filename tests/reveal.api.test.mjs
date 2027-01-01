import { describe, it, beforeEach, afterEach } from 'node:test';
import assert from 'node:assert/strict';

const ORIGINAL_FETCH = globalThis.fetch;
const ORIGINAL_ENV = { ...process.env };

function createMockRes() {
  const res = {
    statusCode: 200,
    body: null,
    status(code) {
      this.statusCode = code;
      return this;
    },
    json(data) {
      this.body = data;
      return this;
    },
  };
  return res;
}

describe('POST /api/photos/reveal timed-grant enforcement', () => {
  let handler;

  beforeEach(async () => {
    process.env.SUPABASE_URL = 'https://example.supabase.co';
    process.env.SUPABASE_SERVICE_ROLE_KEY = 'test-service-role-key';
    process.env.FIREBASE_DATABASE_URL = 'https://unblur-test.firebaseio.com';
    const mod = await import(`../api/_handlers/photos/reveal.js?t=${Date.now()}`);
    handler = mod.default;
  });

  afterEach(() => {
    globalThis.fetch = ORIGINAL_FETCH;
    process.env = { ...ORIGINAL_ENV };
  });

  function mockBackend({ grant, connectionStatus = 'accepted' }) {
    globalThis.fetch = async (url) => {
      const u = String(url);
      if (u.includes('identitytoolkit.googleapis.com')) {
        return new Response(
          JSON.stringify({ users: [{ localId: 'viewer_1', email: 'v@example.com' }] }),
          { status: 200 }
        );
      }
      if (u.includes('/reveals/')) {
        return new Response(JSON.stringify(grant), { status: 200 });
      }
      if (u.includes('/connections/')) {
        return new Response(JSON.stringify(connectionStatus), { status: 200 });
      }
      if (u.includes('supabase.co/storage/v1/object/sign/')) {
        return new Response(JSON.stringify({ signedURL: '/object/sign/signed-test-url' }), {
          status: 200,
        });
      }
      return new Response('Not found', { status: 404 });
    };
  }

  it('rejects unauthenticated requests with 401', async () => {
    const req = { method: 'POST', headers: {}, body: { targetUid: 'owner_2', photoIds: ['p1'] } };
    const res = createMockRes();
    await handler(req, res);
    assert.equal(res.statusCode, 401);
  });

  it('rejects when no timed grant exists (even if old boolean fields existed)', async () => {
    mockBackend({ grant: null, connectionStatus: 'accepted' });
    const req = {
      method: 'POST',
      headers: { authorization: 'Bearer valid-token' },
      body: { targetUid: 'owner_2', photoIds: ['p1'] },
    };
    const res = createMockRes();
    await handler(req, res);
    assert.equal(res.statusCode, 403);
  });

  it('rejects when timed grant is expired', async () => {
    mockBackend({
      grant: { granteeUid: 'viewer_1', expiresAt: Date.now() - 1000 },
      connectionStatus: 'accepted',
    });
    const req = {
      method: 'POST',
      headers: { authorization: 'Bearer valid-token' },
      body: { targetUid: 'owner_2', photoIds: ['p1'] },
    };
    const res = createMockRes();
    await handler(req, res);
    assert.equal(res.statusCode, 403);
  });

  it('rejects when connection is not accepted', async () => {
    mockBackend({
      grant: { granteeUid: 'viewer_1', expiresAt: Date.now() + 60_000 },
      connectionStatus: 'pending',
    });
    const req = {
      method: 'POST',
      headers: { authorization: 'Bearer valid-token' },
      body: { targetUid: 'owner_2', photoIds: ['p1'] },
    };
    const res = createMockRes();
    await handler(req, res);
    assert.equal(res.statusCode, 403);
  });

  it('returns signed URLs when an active timed grant exists for the viewer', async () => {
    mockBackend({
      grant: { granteeUid: 'viewer_1', expiresAt: Date.now() + 60_000 },
      connectionStatus: 'accepted',
    });
    const req = {
      method: 'POST',
      headers: { authorization: 'Bearer valid-token' },
      body: { targetUid: 'owner_2', photoIds: ['p1'] },
    };
    const res = createMockRes();
    await handler(req, res);
    assert.equal(res.statusCode, 200);
    assert.equal(res.body.signedUrls.length, 1);
    assert.match(res.body.signedUrls[0], /signed-test-url/);
  });
});
