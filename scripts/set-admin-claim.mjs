/**
 * Usage:
 *   FIREBASE_SERVICE_ACCOUNT_JSON='{"type":"service_account",...}' node scripts/set-admin-claim.mjs <uid> [true|false]
 * or with GOOGLE_APPLICATION_CREDENTIALS pointing to a service account JSON file.
 */
import { initializeApp, applicationDefault, cert } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';

const uid = process.argv[2];
const grant = process.argv[3] !== 'false';

if (!uid) {
  console.error('Usage: node scripts/set-admin-claim.mjs <uid> [true|false]');
  process.exit(1);
}

const serviceAccountJson = process.env.FIREBASE_SERVICE_ACCOUNT_JSON;
initializeApp({
  credential: serviceAccountJson ? cert(JSON.parse(serviceAccountJson)) : applicationDefault(),
});

await getAuth().setCustomUserClaims(uid, { admin: grant });
console.log(`Set admin=${grant} custom claim for uid=${uid}. User must sign out and back in to refresh token.`);
