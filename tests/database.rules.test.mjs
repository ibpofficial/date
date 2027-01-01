import { describe, it, before, after, beforeEach } from 'node:test';
import fs from 'node:fs';
import path from 'node:path';
import {
  initializeTestEnvironment,
  assertFails,
  assertSucceeds,
} from '@firebase/rules-unit-testing';
import { get, ref, set, update, remove, push } from 'firebase/database';

const PROJECT_ID = 'unblur-phase1-test';
const ALICE = 'alice_uid_1';
const BOB = 'bob_uid_2';
const CHARLIE = 'charlie_uid_3';
const PAIR_AB = [ALICE, BOB].sort().join('_');

let testEnv;

describe('Phase 1 RTDB Security Rules', () => {
  before(async () => {
    const rules = fs.readFileSync(path.resolve(process.cwd(), 'database.rules.json'), 'utf8');
    testEnv = await initializeTestEnvironment({
      projectId: PROJECT_ID,
      database: {
        host: '127.0.0.1',
        port: 9000,
        rules,
      },
    });
  });

  after(async () => {
    await testEnv?.cleanup();
  });

  beforeEach(async () => {
    await testEnv.clearDatabase();
  });

  it('1. Only the recipient may accept a pending connection; sender cannot self-accept', async () => {
    const aliceDb = testEnv.authenticatedContext(ALICE).database();
    const bobDb = testEnv.authenticatedContext(BOB).database();

    await assertSucceeds(
      set(ref(aliceDb, `connections/${PAIR_AB}`), {
        pairKey: PAIR_AB,
        status: 'pending',
        fromUid: ALICE,
        toUid: BOB,
        users: { [ALICE]: true, [BOB]: true },
        createdAt: Date.now(),
      })
    );

    // Attack: sender (Alice) tries to accept her own request
    await assertFails(
      update(ref(aliceDb, `connections/${PAIR_AB}`), { status: 'accepted', acceptedAt: Date.now() })
    );

    // Recipient (Bob) accepts
    await assertSucceeds(
      update(ref(bobDb, `connections/${PAIR_AB}`), { status: 'accepted', acceptedAt: Date.now() })
    );
  });

  it('2. Neither person can write the other’s reveal grant, old boolean reveal, or Spark AI consent', async () => {
    const aliceDb = testEnv.authenticatedContext(ALICE).database();
    const bobDb = testEnv.authenticatedContext(BOB).database();

    // Attack: Alice tries to grant herself access to Bob's photos
    await assertFails(
      set(ref(aliceDb, `reveals/${PAIR_AB}/grants/${BOB}`), {
        granteeUid: ALICE,
        expiresAt: Date.now() + 60_000,
        grantedAt: Date.now(),
      })
    );

    // Attack: Alice tries to write legacy boolean reveal consent
    await assertFails(set(ref(aliceDb, `reveals/${PAIR_AB}/${BOB}`), true));
    await assertFails(set(ref(aliceDb, `reveals/${PAIR_AB}/${ALICE}`), true));

    // Bob can write his own timed grant to Alice
    await assertSucceeds(
      set(ref(bobDb, `reveals/${PAIR_AB}/grants/${BOB}`), {
        granteeUid: ALICE,
        expiresAt: Date.now() + 60_000,
        grantedAt: Date.now(),
      })
    );

    // Attack: Alice tries to toggle Bob's sparkConsent
    await assertFails(set(ref(aliceDb, `sparkConsent/${PAIR_AB}/${BOB}`), true));
    // Alice can toggle her own sparkConsent
    await assertSucceeds(set(ref(aliceDb, `sparkConsent/${PAIR_AB}/${ALICE}`), true));
  });

  it('3. Clients (including admins) cannot write, edit, or delete messages in chats', async () => {
    await testEnv.withSecurityRulesDisabled(async (ctx) => {
      const db = ctx.database();
      await set(ref(db, `connections/${PAIR_AB}`), {
        pairKey: PAIR_AB,
        status: 'accepted',
        fromUid: ALICE,
        toUid: BOB,
      });
      await set(ref(db, `chats/${PAIR_AB}/messages/msg1`), {
        senderUid: BOB,
        text: 'Hello',
        createdAt: Date.now(),
      });
    });

    const aliceDb = testEnv.authenticatedContext(ALICE).database();
    const adminDb = testEnv.authenticatedContext('admin_uid', { admin: true }).database();

    // Attack: Alice tries to post, edit, or delete messages directly
    await assertFails(push(ref(aliceDb, `chats/${PAIR_AB}/messages`), { senderUid: ALICE, text: 'Hi' }));
    await assertFails(update(ref(aliceDb, `chats/${PAIR_AB}/messages/msg1`), { text: 'Tampered' }));
    await assertFails(remove(ref(aliceDb, `chats/${PAIR_AB}/messages/msg1`)));

    // Attack: Admin tries to post a message
    await assertFails(push(ref(adminDb, `chats/${PAIR_AB}/messages`), { senderUid: 'admin', text: 'Hi' }));

    // Participant can still read accepted chat
    await assertSucceeds(get(ref(aliceDb, `chats/${PAIR_AB}/messages`)));
  });

  it('4. Restrict userConnections and prevent overwriting reports', async () => {
    const aliceDb = testEnv.authenticatedContext(ALICE).database();
    const charlieDb = testEnv.authenticatedContext(CHARLIE).database();

    // Attack: Charlie cannot write to Bob's userConnections without a valid connection
    await assertFails(set(ref(charlieDb, `userConnections/${BOB}/${PAIR_AB}`), true));

    // Attack: Charlie cannot overwrite an existing report or forge reporterUid
    await assertFails(
      set(ref(charlieDb, 'reports/rep1'), {
        reporterUid: ALICE,
        reason: 'Forged',
        createdAt: Date.now(),
      })
    );

    await assertSucceeds(
      set(ref(aliceDb, 'reports/rep1'), {
        reporterUid: ALICE,
        reason: 'Harassment',
        createdAt: Date.now(),
      })
    );

    // Attack: Alice or Charlie cannot overwrite rep1
    await assertFails(
      set(ref(aliceDb, 'reports/rep1'), {
        reporterUid: ALICE,
        reason: 'Overwritten',
        createdAt: Date.now(),
      })
    );
  });

  it('5. waitingRoomChat is locked for all clients', async () => {
    const aliceDb = testEnv.authenticatedContext(ALICE).database();
    await assertFails(get(ref(aliceDb, 'waitingRoomChat/messages')));
    await assertFails(push(ref(aliceDb, 'waitingRoomChat/messages'), { text: 'hi' }));
  });

  it('6. Legacy hardcoded email has no admin access; admin custom claim cannot write consent or messages', async () => {
    const legacyEmailDb = testEnv
      .authenticatedContext('random_uid', { email: '25tec2cs089@vgu.ac.in' })
      .database();
    const adminDb = testEnv.authenticatedContext('admin_uid', { admin: true }).database();

    await assertFails(get(ref(legacyEmailDb, 'users')));
    await assertFails(get(ref(legacyEmailDb, 'reports')));

    await assertSucceeds(get(ref(adminDb, 'users')));
    await assertSucceeds(get(ref(adminDb, 'reports')));

    // Admin cannot write sparkConsent or reveals
    await assertFails(set(ref(adminDb, `sparkConsent/${PAIR_AB}/${ALICE}`), true));
    await assertFails(
      set(ref(adminDb, `reveals/${PAIR_AB}/grants/${ALICE}`), {
        granteeUid: BOB,
        expiresAt: Date.now() + 60_000,
        grantedAt: Date.now(),
      })
    );
  });
});
