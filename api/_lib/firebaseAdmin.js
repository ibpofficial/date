import { initializeApp, getApps, cert, applicationDefault } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';
import { getDatabase } from 'firebase-admin/database';
import { readServerEnv } from './env.js';

let adminApp = null;

export function isFirebaseAdminConfigured() {
  return Boolean(
    readServerEnv('FIREBASE_SERVICE_ACCOUNT_JSON') ||
      process.env.GOOGLE_APPLICATION_CREDENTIALS
  );
}

export function getFirebaseAdminApp() {
  if (adminApp) return adminApp;
  if (getApps().length > 0) {
    adminApp = getApps()[0];
    return adminApp;
  }

  const databaseURL = (
    readServerEnv('FIREBASE_DATABASE_URL') ||
    readServerEnv('VITE_FIREBASE_DATABASE_URL') ||
    'https://unblur-1852a-default-rtdb.firebaseio.com'
  ).replace(/\/$/, '');

  const saJson = readServerEnv('FIREBASE_SERVICE_ACCOUNT_JSON');
  if (saJson) {
    adminApp = initializeApp({
      credential: cert(JSON.parse(saJson)),
      databaseURL,
    });
  } else {
    adminApp = initializeApp({
      credential: applicationDefault(),
      databaseURL,
    });
  }
  return adminApp;
}

export function getAdminAuth() {
  return getAuth(getFirebaseAdminApp());
}

export function getAdminDb() {
  return getDatabase(getFirebaseAdminApp());
}
