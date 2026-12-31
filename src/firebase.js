import { initializeApp } from 'firebase/app';
import { getAuth, GoogleAuthProvider } from 'firebase/auth';
import { getDatabase } from 'firebase/database';

// Firebase Web SDK config is a public client identifier (restricted by Authorized Domains in Firebase Console).
const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY || 'AIzaSyCE0_rW2kt_zRXKAL4N3TM_QsZkTPpzdm4',
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN || 'unblur-1852a.firebaseapp.com',
  databaseURL: import.meta.env.VITE_FIREBASE_DATABASE_URL || 'https://unblur-1852a-default-rtdb.firebaseio.com',
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID || 'unblur-1852a',
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET || 'unblur-1852a.firebasestorage.app',
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID || '602615497902',
  appId: import.meta.env.VITE_FIREBASE_APP_ID || '1:602615497902:web:b2fea340e522858a67993f',
};

const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const googleProvider = new GoogleAuthProvider();
export const db = getDatabase(app);
