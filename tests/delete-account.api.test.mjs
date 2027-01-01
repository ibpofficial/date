import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { performAccountDeletion } from '../api/_handlers/auth/delete-account.js';

function createFakeDb(initialState) {
  const state = JSON.parse(JSON.stringify(initialState));

  function getAtPath(path) {
    if (!path) return state;
    const parts = path.split('/').filter(Boolean);
    let cur = state;
    for (const p of parts) {
      if (cur == null || typeof cur !== 'object') return undefined;
      cur = cur[p];
    }
    return cur;
  }

  function setAtPath(path, value) {
    const parts = path.split('/').filter(Boolean);
    let cur = state;
    for (let i = 0; i < parts.length - 1; i += 1) {
      const p = parts[i];
      if (!cur[p] || typeof cur[p] !== 'object') cur[p] = {};
      cur = cur[p];
    }
    const leaf = parts[parts.length - 1];
    if (value === null || value === undefined) {
      delete cur[leaf];
    } else {
      cur[leaf] = value;
    }
  }

  return {
    state,
    ref(path = '') {
      return {
        async get() {
          const val = getAtPath(path);
          return {
            exists: () => val !== undefined && val !== null,
            val: () => (val === undefined ? null : val),
          };
        },
        async update(patch) {
          for (const [k, v] of Object.entries(patch)) {
            setAtPath(k, v);
          }
        },
      };
    },
  };
}

describe('POST /api/auth/delete-account', () => {
  it('deletes Supabase photos, all user/pair/cross-user RTDB entries, preserves safety reports against user, and deletes Auth last', async () => {
    const UID = 'user_del_1';
    const OTHER = 'user_other_2';
    const PAIR = [UID, OTHER].sort().join('_');

    const db = createFakeDb({
      users: { [UID]: { name: 'A' }, [OTHER]: { name: 'B' } },
      publicProfiles: { [UID]: { codename: 'A' }, [OTHER]: { codename: 'B' } },
      userVerification: { [UID]: { verified: true } },
      userLikes: { [UID]: { [OTHER]: 1 }, [OTHER]: { [UID]: 1 } },
      blocks: { [UID]: { [OTHER]: true }, [OTHER]: { [UID]: true } },
      userConnections: { [UID]: { [PAIR]: true }, [OTHER]: { [PAIR]: true } },
      connections: { [PAIR]: { fromUid: UID, toUid: OTHER, status: 'accepted' } },
      chats: { [PAIR]: { messages: { m1: { text: 'hi' } } } },
      reveals: { [PAIR]: { grants: { [UID]: { granteeUid: OTHER } } } },
      sparkConsent: { [PAIR]: { [UID]: true } },
      blurredPhotos: { [UID]: { p1: 'url' } },
      waitingRoomChat: { messages: { w1: { senderUid: UID, text: 'hey' }, w2: { senderUid: OTHER, text: 'yo' } } },
      appeals: { a1: { uid: UID, reason: 'please' } },
      deletionFeedback: { f1: { uid: UID, reason: 'leaving' } },
      reports: { r1: { reportedUid: UID, reporterUid: OTHER, reason: 'harassment' } },
    });

    const buckets = {
      [`originals/${UID}`]: [`originals/${UID}/p1.jpg`],
      [`blurred/${UID}`]: [`blurred/${UID}/p1.jpg`],
    };

    const callOrder = [];
    const storage = {
      isConfigured: () => true,
      listPrefix: async (prefix) => buckets[prefix] || [],
      deleteFiles: async (paths) => {
        callOrder.push('storage');
        for (const p of paths) {
          for (const k of Object.keys(buckets)) {
            buckets[k] = buckets[k].filter((x) => x !== p);
          }
        }
        return true;
      },
    };

    const adminAuth = {
      deleteUser: async (deletedUid) => {
        callOrder.push(`auth:${deletedUid}`);
      },
    };

    const res = await performAccountDeletion({ uid: UID, adminDb: db, adminAuth, storage });
    assert.deepEqual(res, { deleted: true, verified: true, retainedSafetyReports: true });
    assert.deepEqual(callOrder, ['storage', `auth:${UID}`]);

    assert.equal(db.state.users[UID], undefined);
    assert.equal(db.state.publicProfiles[UID], undefined);
    assert.equal(db.state.userLikes[OTHER][UID], undefined);
    assert.equal(db.state.blocks[OTHER][UID], undefined);
    assert.equal(db.state.userConnections[OTHER][PAIR], undefined);
    assert.equal(db.state.connections[PAIR], undefined);
    assert.equal(db.state.chats[PAIR], undefined);
    assert.equal(db.state.reveals[PAIR], undefined);
    assert.equal(db.state.sparkConsent[PAIR], undefined);
    assert.equal(db.state.waitingRoomChat.messages.w1, undefined);
    assert.ok(db.state.waitingRoomChat.messages.w2);
    // Safety report against user is preserved
    assert.ok(db.state.reports.r1);
    assert.equal(db.state.reports.r1.reportedUid, UID);
  });

  it('aborts and does NOT delete Firebase Auth if Supabase deletion fails', async () => {
    const UID = 'user_del_fail';
    const db = createFakeDb({ users: { [UID]: { name: 'A' } } });
    let authDeleted = false;

    await assert.rejects(
      () =>
        performAccountDeletion({
          uid: UID,
          adminDb: db,
          adminAuth: {
            deleteUser: async () => {
              authDeleted = true;
            },
          },
          storage: {
            isConfigured: () => true,
            listPrefix: async (prefix) => (prefix.startsWith('originals') ? [`${prefix}/p1.jpg`] : []),
            deleteFiles: async () => false,
          },
        }),
      /Failed to delete photos/
    );

    assert.equal(authDeleted, false);
    assert.ok(db.state.users[UID]);
  });
});
