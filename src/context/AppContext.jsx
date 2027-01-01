import { createContext, useContext, useEffect, useMemo, useRef, useState } from 'react';
import {
  onAuthStateChanged,
  signInWithPopup,
  signInWithRedirect,
  signInWithCredential,
  GoogleAuthProvider,
  getRedirectResult,
  signOut,
  deleteUser,
  reauthenticateWithPopup,
} from 'firebase/auth';
import { Capacitor } from '@capacitor/core';
import { FirebaseAuthentication } from '@capacitor-firebase/authentication';
import { get, onValue, push, ref, remove, set, update } from 'firebase/database';
import { auth, db, googleProvider } from '../firebase';
import { INITIAL_USER } from '../data/demoData';
import { toStoredPhotos } from '../utils/photos';
import { screen } from '../utils/safetyDetector';
import {
  showPwaNotification,
  requestNotificationPermission,
  registerFcmPushToken,
  getNotificationPermission,
} from '../utils/notifications';

const ADMIN_EMAILS = new Set(['25tec2cs089@vgu.ac.in']);
const isAdminEmail = (email) => ADMIN_EMAILS.has(String(email || '').trim().toLowerCase());

const AppContext =
  (import.meta.env.DEV && globalThis.__UNBLUR_APP_CONTEXT__) ||
  createContext(null);
if (import.meta.env.DEV) {
  globalThis.__UNBLUR_APP_CONTEXT__ = AppContext;
}

function sanitizeForFirebase(value) {
  if (value === undefined) return null;
  if (value === null || typeof value !== 'object') {
    return typeof value === 'number' && Number.isNaN(value) ? null : value;
  }
  if (Array.isArray(value)) {
    return value.map((item) => sanitizeForFirebase(item)).filter((item) => item !== null);
  }
  const clean = {};
  for (const [k, v] of Object.entries(value)) {
    if (v !== undefined) {
      clean[k] = sanitizeForFirebase(v);
    }
  }
  return clean;
}

export function getPairKey(uidA, uidB) {
  return [uidA, uidB].sort().join('_');
}

function buildPublicProfilePayload(source, uid) {
  const hidden = source.hiddenSections || {
    about: false,
    vibe: false,
    situations: false,
    emotional: false,
  };
  const psych = source.psychologyProfile || {};
  const safePsych = {
    ...(psych.archetype ? { archetype: psych.archetype } : {}),
    ...(!hidden.vibe && psych.vibe ? { vibe: psych.vibe } : {}),
    ...(!hidden.situations && psych.scenarios ? { scenarios: psych.scenarios } : {}),
    ...(!hidden.situations && psych.dealbreakers ? { dealbreakers: psych.dealbreakers } : {}),
    ...(!hidden.situations && psych.deepQuestions ? { deepQuestions: psych.deepQuestions } : {}),
    ...(!hidden.emotional && psych.emotionalProfile ? { emotionalProfile: psych.emotionalProfile } : {}),
    ...(!hidden.emotional && psych.lifeCompass ? { lifeCompass: psych.lifeCompass } : {}),
  };

  return sanitizeForFirebase({
    uid,
    codename: source.name || 'Member',
    age: Number(source.age || 18),
    gender: source.gender || 'Man',
    interestedIn: source.showInterestedInPublic ? (source.interestedIn || null) : null,
    ageRange: source.preferences?.ageRange || [18, 35],
    lookingFor: source.preferences?.lookingFor || '',
    city: source.hideCityFromPublic ? 'Nearby' : (source.city || ''),
    pronouns: hidden.about ? '' : (source.pronouns || ''),
    bio: hidden.about ? '' : (source.bio || ''),
    education: hidden.about ? '' : (source.education || ''),
    languages: hidden.about ? '' : (source.languages || ''),
    religion: hidden.about ? '' : (source.religion || ''),
    pets: hidden.about ? '' : (source.pets || ''),
    gym: hidden.about ? '' : (source.gym || ''),
    introvertExtrovert: hidden.about ? '' : (source.introvertExtrovert || ''),
    diet: hidden.about ? '' : (source.diet || ''),
    sleepSchedule: hidden.about ? '' : (source.sleepSchedule || ''),
    describeYourself: hidden.about ? '' : (source.describeYourself || ''),
    perfectDay: hidden.about ? '' : (source.perfectDay || ''),
    lookingForNote: hidden.about ? '' : (source.lookingForNote || ''),
    likesSummary: hidden.about ? '' : (source.likesSummary || ''),
    looks: hidden.about ? {} : (source.looks || {}),
    isPaused: Boolean(source.isPaused),
    hideFromExplore: Boolean(source.hideFromExplore),
    profileAvatar:
      source.profileAvatarPublic && source.profileAvatar ? source.profileAvatar : null,
    selectedAvatar: source.selectedAvatar || '',
    vibeImages: hidden.vibe ? [] : (source.vibeImages || []),
    photoIds: (source.photos || []).map((p) => p.photoId).filter(Boolean),
    psychologyProfile: safePsych,
    hiddenSections: hidden,
    lastActive: source.showLastOnline ? 'Just now' : 'Recently',
    onlyICanSendFirstMessage: Boolean(source.onlyICanSendFirstMessage),
    requireNoteWithRequest: Boolean(source.requireNoteWithRequest),
    updatedAt: Date.now(),
  });
}

export function AppProvider({ children }) {
  const [user, setUser] = useState(INITIAL_USER);
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [authLoading, setAuthLoading] = useState(true);
  const [publicProfiles, setPublicProfiles] = useState([]);
  const [connectionsMap, setConnectionsMap] = useState({});
  const [chatMessagesMap, setChatMessagesMap] = useState({});
  const [chatMetaMap, setChatMetaMap] = useState({});
  const [revealsMap, setRevealsMap] = useState({});
  const [sparkConsentMap, setSparkConsentMap] = useState({});
  const [blockedIds, setBlockedIds] = useState([]);
  const [likedIds, setLikedIds] = useState({});
  const [reports, setReports] = useState([]);
  const [dbError, setDbError] = useState('');
  const pendingAuthModeRef = useRef(null);
  const deletingAccountRef = useRef(false);

  useEffect(() => {
    if (!auth) {
      setAuthLoading(false);
      return;
    }
    const redirectMode = sessionStorage.getItem('unblur_auth_mode');
    if (redirectMode) {
      pendingAuthModeRef.current = redirectMode;
      sessionStorage.removeItem('unblur_auth_mode');
    }
    getRedirectResult(auth).catch(() => {});

    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
      if (firebaseUser) {
        let savedUser = {};
        let exists = false;
        try {
          if (db) {
            const snap = await get(ref(db, `users/${firebaseUser.uid}`));
            exists = snap.exists();
            if (exists) {
              savedUser = snap.val() || {};
            }
          }
        } catch {
          // Ignore DB read error
        }

        const mode = pendingAuthModeRef.current;
        if (mode === 'login' && db && !exists) {
          pendingAuthModeRef.current = null;
          await signOut(auth).catch(() => {});
          setUser(INITIAL_USER);
          setIsAuthenticated(false);
          setAuthLoading(false);
          return;
        }

        if (mode === 'signup' && db && !exists) {
          const starter = {
            id: firebaseUser.uid,
            email: firebaseUser.email || '',
            name: firebaseUser.displayName || '',
            onboardingComplete: false,
            createdAt: Date.now(),
          };
          try {
            await set(ref(db, `users/${firebaseUser.uid}`), starter);
            savedUser = starter;
          } catch {
            // Ignore DB write error
          }
        }

        if (savedUser.banned === true) {
          pendingAuthModeRef.current = null;
          await signOut(auth).catch(() => {});
          setUser(INITIAL_USER);
          setIsAuthenticated(false);
          setDbError('This Google account has been permanently banned from unblur.');
          setAuthLoading(false);
          return;
        }

        let isAdminClaim = false;
        try {
          const tokenResult = await firebaseUser.getIdTokenResult();
          isAdminClaim = Boolean(tokenResult?.claims?.admin);
        } catch {
          isAdminClaim = false;
        }

        pendingAuthModeRef.current = null;
        setUser((prev) => ({
          ...prev,
          ...savedUser,
          id: firebaseUser.uid,
          name: savedUser.name || prev.name || firebaseUser.displayName || '',
          email: firebaseUser.email || '',
          photoURL: firebaseUser.photoURL || '',
          isAdmin: isAdminClaim || isAdminEmail(firebaseUser.email),
        }));
        setIsAuthenticated(true);
      } else {
        setUser(INITIAL_USER);
        setIsAuthenticated(false);
      }
      setAuthLoading(false);
    });
    return () => unsubscribe();
  }, []);

  // Live subscription to publicProfiles (always attempted when authenticated, including dev admin)
  useEffect(() => {
    if (!isAuthenticated || !db) {
      setPublicProfiles([]);
      return;
    }

    setDbError('');
    const unsubProfiles = onValue(
      ref(db, 'publicProfiles'),
      (snap) => {
        const val = snap.val() || {};
        setPublicProfiles(
          Object.entries(val)
            .filter(([, data]) => data && typeof data === 'object')
            .map(([uid, data]) => ({ ...data, uid, id: uid }))
        );
      },
      (err) => {
        console.error('Firebase publicProfiles read error:', err);
        setDbError(err?.message || 'Unable to read profiles from Firebase Realtime Database.');
      }
    );

    return () => unsubProfiles();
  }, [isAuthenticated]);

  // Live subscription to blocks and userConnections for signed-in Firebase users
  useEffect(() => {
    if (!isAuthenticated || !db || !user.id || user.id === 'user-self') {
      setBlockedIds([]);
      setLikedIds({});
      setConnectionsMap({});
      return;
    }

    const unsubLikes = onValue(
      ref(db, `userLikes/${user.id}`),
      (snap) => {
        const val = snap.val() || {};
        setLikedIds(Object.fromEntries(Object.entries(val).filter(([, v]) => Boolean(v))));
      },
      () => {}
    );

    const unsubBlocks = onValue(
      ref(db, `blocks/${user.id}`),
      (snap) => {
        const val = snap.val() || {};
        setBlockedIds(Object.keys(val).filter((k) => val[k] === true));
      },
      () => {}
    );

    let pairUnsubs = [];
    const unsubUserConns = onValue(
      ref(db, `userConnections/${user.id}`),
      (snap) => {
        pairUnsubs.forEach((u) => u());
        pairUnsubs = [];
        const pairKeys = Object.keys(snap.val() || {});
        if (pairKeys.length === 0) {
          setConnectionsMap({});
          return;
        }
        pairKeys.forEach((pairKey) => {
          const u = onValue(
            ref(db, `connections/${pairKey}`),
            (connSnap) => {
              const conn = connSnap.val();
              setConnectionsMap((prev) => {
                const next = { ...prev };
                if (!conn || conn.status === 'unmatched') {
                  delete next[pairKey];
                } else {
                  next[pairKey] = conn;
                }
                return next;
              });
            },
            () => {}
          );
          pairUnsubs.push(u);
        });
      },
      () => {}
    );

    return () => {
      unsubLikes();
      unsubBlocks();
      unsubUserConns();
      pairUnsubs.forEach((u) => u());
    };
  }, [isAuthenticated, user.id]);

  // Self-heal: if user finished onboarding previously but publicProfiles/{uid} is missing, sync it now
  const [profilesLoaded, setProfilesLoaded] = useState(false);
  useEffect(() => {
    if (!isAuthenticated || !db || !user.id || user.id === 'user-self') {
      setProfilesLoaded(false);
      return;
    }
    const unsubCheck = onValue(
      ref(db, 'publicProfiles'),
      () => setProfilesLoaded(true),
      () => {}
    );
    return () => unsubCheck();
  }, [isAuthenticated, user.id]);

  useEffect(() => {
    if (deletingAccountRef.current) return;
    if (!profilesLoaded || !db || !auth?.currentUser || !user.onboardingComplete) return;
    const uid = auth.currentUser.uid;
    const existsInPublic = publicProfiles.some((p) => p.uid === uid);
    if (!existsInPublic && !user.hideFromExplore) {
      const safePublic = buildPublicProfilePayload(user, uid);
      set(ref(db, `publicProfiles/${uid}`), safePublic).catch((err) => {
        console.error('Auto-sync publicProfile failed:', err);
      });
    }
  }, [profilesLoaded, publicProfiles, user]);

  // Live subscriptions for accepted chats & reveals
  useEffect(() => {
    if (!db || !user.id) return;
    const unsubs = [];

    Object.entries(connectionsMap).forEach(([pairKey, conn]) => {
      if (conn.status !== 'accepted') return;

      const unsubMsg = onValue(ref(db, `chats/${pairKey}/messages`), (snap) => {
        const val = snap.val() || {};
        const msgs = Object.entries(val)
          .map(([id, m]) => ({ id, ...m }))
          .sort((a, b) => (a.createdAt || 0) - (b.createdAt || 0));
        setChatMessagesMap((prev) => ({ ...prev, [pairKey]: msgs }));
      });
      unsubs.push(unsubMsg);

      const unsubRev = onValue(ref(db, `reveals/${pairKey}`), (snap) => {
        setRevealsMap((prev) => ({ ...prev, [pairKey]: snap.val() || {} }));
      });
      unsubs.push(unsubRev);

      const unsubSpark = onValue(ref(db, `sparkConsent/${pairKey}`), (snap) => {
        setSparkConsentMap((prev) => ({ ...prev, [pairKey]: snap.val() || {} }));
      });
      unsubs.push(unsubSpark);

      const unsubMeta = onValue(ref(db, `chats/${pairKey}/meta`), (snap) => {
        setChatMetaMap((prev) => ({ ...prev, [pairKey]: snap.val() || {} }));
      });
      unsubs.push(unsubMeta);
    });

    return () => {
      unsubs.forEach((u) => u());
    };
  }, [connectionsMap, user.id]);

  const signInWithGoogle = async (mode = 'login', options = {}) => {
    if (!auth || !googleProvider) {
      throw new Error('Authentication is not initialized.');
    }
    pendingAuthModeRef.current = mode;
    try {
      let result;
      if (Capacitor.isNativePlatform()) {
        const nativeRes = await FirebaseAuthentication.signInWithGoogle();
        const idToken = nativeRes?.credential?.idToken;
        if (!idToken) {
          throw new Error('Google sign-in did not return an ID token.');
        }
        const credential = GoogleAuthProvider.credential(idToken);
        result = await signInWithCredential(auth, credential);
      } else {
        result = await signInWithPopup(auth, googleProvider);
      }
      const fbUser = result.user;
      if (fbUser) {
        try {
          const token = await fbUser.getIdToken();
          const banRes = await fetch('/api/auth/check-banned', {
            method: 'POST',
            headers: { Authorization: `Bearer ${token}` },
          });
          const banData = await banRes.json().catch(() => ({}));
          if (banData.banned) {
            pendingAuthModeRef.current = null;
            await signOut(auth).catch(() => {});
            setUser(INITIAL_USER);
            setIsAuthenticated(false);
            throw new Error('This Google account has been permanently banned from unblur.');
          }
        } catch (banErr) {
          if (banErr?.message?.includes('permanently banned')) throw banErr;
        }
        let savedUser = {};
        let exists = false;
        if (db) {
          const snap = await get(ref(db, `users/${fbUser.uid}`));
          exists = snap.exists();
          if (exists) savedUser = snap.val() || {};
        }

        if (mode === 'login' && db && !exists) {
          pendingAuthModeRef.current = null;
          await signOut(auth).catch(() => {});
          setUser(INITIAL_USER);
          setIsAuthenticated(false);
          throw new Error('Invalid login: no account found. Please sign up first.');
        }

        if (mode === 'signup' && db && !exists) {
          const starter = {
            id: fbUser.uid,
            email: fbUser.email || '',
            name: fbUser.displayName || '',
            onboardingComplete: false,
            ...(options.aiModerationConsent ? { aiModerationConsentAt: Date.now() } : {}),
            createdAt: Date.now(),
          };
          await set(ref(db, `users/${fbUser.uid}`), starter);
          savedUser = starter;
        }

        if (savedUser.banned === true) {
          pendingAuthModeRef.current = null;
          await signOut(auth).catch(() => {});
          setUser(INITIAL_USER);
          setIsAuthenticated(false);
          setDbError('This Google account has been permanently banned from unblur.');
          setAuthLoading(false);
          return;
        }

        let isAdminClaim = false;
        try {
          const tokenResult = await fbUser.getIdTokenResult();
          isAdminClaim = Boolean(tokenResult?.claims?.admin);
        } catch {
          isAdminClaim = false;
        }

        pendingAuthModeRef.current = null;
        setUser((prev) => ({
          ...prev,
          ...savedUser,
          id: fbUser.uid,
          name: savedUser.name || prev.name || fbUser.displayName || '',
          email: fbUser.email || '',
          photoURL: fbUser.photoURL || '',
          isAdmin: isAdminClaim || isAdminEmail(fbUser.email),
        }));
        setIsAuthenticated(true);
      }
      return fbUser;
    } catch (err) {
      if (err?.code === 'auth/popup-blocked' || err?.code === 'auth/operation-not-supported-in-this-environment') {
        sessionStorage.setItem('unblur_auth_mode', mode);
        await signInWithRedirect(auth, googleProvider);
        return null;
      }
      pendingAuthModeRef.current = null;
      throw err;
    }
  };

  const adminSkip = () => {
    if (!import.meta.env.DEV) return;
    setUser((prev) => ({
      ...prev,
      name: prev.name || 'Admin',
      age: prev.age || 28,
      city: prev.city || 'Chicago',
      gender: prev.gender || 'Man',
      interestedIn: prev.interestedIn || 'Women',
      bio: prev.bio || 'Admin preview profile.',
      isAdmin: true,
      onboardingComplete: true,
    }));
    setIsAuthenticated(true);
  };

  const logout = async () => {
    try {
      if (Capacitor.isNativePlatform()) {
        await FirebaseAuthentication.signOut().catch(() => {});
      }
      if (auth) await signOut(auth);
    } catch {
      // Ignore if signed in via admin skip
    }
    setUser(INITIAL_USER);
    setPublicProfiles([]);
    setConnectionsMap({});
    setIsAuthenticated(false);
  };

  const wipeUserDataFromDb = async (targetUid) => {
    if (!db || !targetUid || targetUid === 'user-self') return;
    const userConnsSnap = await get(ref(db, `userConnections/${targetUid}`)).catch(() => null);
    const dbPairKeys = userConnsSnap?.exists() ? Object.keys(userConnsSnap.val() || {}) : [];
    const extraPairs = targetUid === user.id ? Object.keys(connectionsMap) : [];
    const pairKeys = Array.from(new Set([...dbPairKeys, ...extraPairs]));

    await Promise.all(
      pairKeys.flatMap((pairKey) => {
        const parts = pairKey.split('_');
        const otherUid = parts.find((p) => p && p !== targetUid);
        return [
          remove(ref(db, `connections/${pairKey}`)).catch(() => {}),
          remove(ref(db, `chats/${pairKey}`)).catch(() => {}),
          remove(ref(db, `reveals/${pairKey}`)).catch(() => {}),
          remove(ref(db, `sparkConsent/${pairKey}`)).catch(() => {}),
          otherUid ? remove(ref(db, `userConnections/${otherUid}/${pairKey}`)).catch(() => {}) : Promise.resolve(),
        ];
      })
    );

    await Promise.all([
      remove(ref(db, `users/${targetUid}`)).catch(() => {}),
      remove(ref(db, `publicProfiles/${targetUid}`)).catch(() => {}),
      remove(ref(db, `blocks/${targetUid}`)).catch(() => {}),
      remove(ref(db, `userConnections/${targetUid}`)).catch(() => {}),
      remove(ref(db, `blurredPhotos/${targetUid}`)).catch(() => {}),
    ]);
  };

  const adminRemoveUser = async (targetUid) => {
    if (!user.isAdmin || !targetUid || targetUid === user.id) return;
    await wipeUserDataFromDb(targetUid);
    setPublicProfiles((prev) => prev.filter((p) => p.uid !== targetUid));
  };

  const adminCleanOrphanProfile = async (targetUid) => {
    if (!user.isAdmin || !db || !targetUid) return;
    await remove(ref(db, `publicProfiles/${targetUid}`));
    setPublicProfiles((prev) => prev.filter((p) => p.uid !== targetUid));
  };

  const deleteAccount = async () => {
    const currentUser = auth?.currentUser;
    if (!currentUser) {
      throw new Error('You must be signed in to delete your account.');
    }
    deletingAccountRef.current = true;

    try {
      const token = await currentUser.getIdToken(true);
      const res = await fetch('/api/auth/delete-account', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.deleted || !data.verified) {
        throw new Error(data.error || 'Account deletion could not be verified. Please retry.');
      }

      try {
        sessionStorage.removeItem('unblur_auth_mode');
      } catch {
        // Ignore storage errors
      }

      await signOut(auth).catch(() => {});
      setUser(INITIAL_USER);
      setPublicProfiles([]);
      setConnectionsMap({});
      setChatMessagesMap({});
      setChatMetaMap({});
      setRevealsMap({});
      setSparkConsentMap({});
      setBlockedIds([]);
      setLikedIds({});
      setIsAuthenticated(false);
      return data;
    } catch (err) {
      deletingAccountRef.current = false;
      throw err;
    }
  };

  const updateUser = async (rawUpdates) => {
    // Signed photo URLs expire in 1 hour: persist photo IDs only, everywhere.
    let updates = rawUpdates?.photos ? { ...rawUpdates, photos: toStoredPhotos(rawUpdates.photos) } : { ...rawUpdates };
    // Crucial onboarding identity fields are permanent once onboarding is complete
    if (user.onboardingComplete && !user.isAdmin) {
      delete updates.name;
      delete updates.age;
      delete updates.gender;
      delete updates.city;
      delete updates.looks;
    }
    setUser((prev) => ({ ...prev, ...updates }));
    if (db && auth?.currentUser) {
      try {
        await update(ref(db, `users/${auth.currentUser.uid}`), sanitizeForFirebase(updates));
        if (
          updates.hiddenSections ||
          updates.bio !== undefined ||
          updates.city !== undefined ||
          updates.pronouns !== undefined ||
          updates.showLastOnline !== undefined ||
          updates.hideFromExplore !== undefined ||
          updates.photos !== undefined ||
          updates.gender !== undefined ||
          updates.interestedIn !== undefined ||
          updates.age !== undefined ||
          updates.name !== undefined ||
          updates.preferences?.ageRange !== undefined ||
          updates.preferences?.lookingFor !== undefined ||
          updates.profileAvatar !== undefined ||
          updates.profileAvatarPublic !== undefined ||
          updates.selectedAvatar !== undefined ||
          updates.vibeImages !== undefined ||
          updates.likesSummary !== undefined ||
          updates.looks !== undefined ||
          updates.occupation !== undefined ||
          updates.education !== undefined ||
          updates.languages !== undefined ||
          updates.religion !== undefined ||
          updates.pets !== undefined ||
          updates.gym !== undefined ||
          updates.introvertExtrovert !== undefined ||
          updates.diet !== undefined ||
          updates.sleepSchedule !== undefined ||
          updates.describeYourself !== undefined ||
          updates.perfectDay !== undefined ||
          updates.lookingForNote !== undefined ||
          updates.isPaused !== undefined ||
          updates.onlyICanSendFirstMessage !== undefined ||
          updates.requireNoteWithRequest !== undefined ||
          updates.showInterestedInPublic !== undefined ||
          updates.hideCityFromPublic !== undefined ||
          updates.psychologyProfile !== undefined
        ) {
          const mergedForPublic = { ...user, ...updates };
          const safePublic = buildPublicProfilePayload(mergedForPublic, auth.currentUser.uid);
          await set(ref(db, `publicProfiles/${auth.currentUser.uid}`), safePublic);
        }
        return true;
      } catch (err) {
        console.error('Failed to update Firebase profile:', err);
        return false;
      }
    }
    return true;
  };

  const saveOnboardingStep = async (stepNumber, partialUpdates) => {
    const next = { ...partialUpdates, onboardingStep: stepNumber };
    setUser((prev) => ({ ...prev, ...next }));
    if (db && auth?.currentUser) {
      try {
        await update(ref(db, `users/${auth.currentUser.uid}`), sanitizeForFirebase(next));
      } catch (err) {
        console.error('Failed to save onboarding step:', err);
      }
    }
  };

  const finishOnboarding = async (finalData) => {
    const uid = auth?.currentUser?.uid || user.id;
    const fullPrivate = sanitizeForFirebase({
      ...user,
      ...finalData,
      // IDs only: signed URLs expire after 1 hour and must never be stored.
      photos: toStoredPhotos(finalData.photos || user.photos || []),
      id: uid,
      onboardingComplete: true,
      onboardingStep: 99,
      updatedAt: Date.now(),
    });
    setUser(fullPrivate);

    if (db && auth?.currentUser) {
      try {
        await set(ref(db, `users/${uid}`), fullPrivate);

        const safePublic = buildPublicProfilePayload(fullPrivate, uid);
        await set(ref(db, `publicProfiles/${uid}`), safePublic);
        setPublicProfiles((prev) => {
          const rest = prev.filter((p) => p.uid !== uid);
          return [{ id: uid, ...safePublic }, ...rest];
        });
      } catch (err) {
        console.error('Failed to save profile to Realtime Database:', err);
        setDbError(err?.message || 'Failed to save profile to Firebase Realtime Database.');
      }
    }
  };

  // Every signed-in user sees all public profiles on Home/Explore/Search.
  // No gender/age/preference filtering and no admin-only path: the only
  // exclusions are your own card (shown separately), people you blocked,
  // members who hid themselves from Explore, and members who paused
  // themselves in the Waiting Room (isPaused === true, synced publicly).
  const discoverableProfiles = useMemo(() => {
    return publicProfiles.filter((p) => {
      if (p.uid === user.id || blockedIds.includes(p.uid) || p.hideFromExplore || p.isPaused === true) return false;
      const ageNum = Number(p.age);
      if (Number.isFinite(ageNum) && (ageNum < 18 || ageNum > 35)) return false;
      return true;
    });
  }, [publicProfiles, user.id, blockedIds]);

  const notifyServerEvent = async ({ type, targetUid, pairKey = '' }) => {
    if (!auth?.currentUser || !targetUid || targetUid === user.id) return;
    try {
      const token = await auth.currentUser.getIdToken();
      await fetch('/api/notifications/event', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ type, targetUid, pairKey }),
      });
    } catch {
      // Non-blocking push notification trigger
    }
  };

  const sendConnectionRequest = async (targetProfile, note = '') => {
    if (!db || !user.id) return null;
    const targetUid = targetProfile.uid || targetProfile.id;
    const limit = Number(user.dailyRequestLimit || 10);
    const dayAgo = Date.now() - 24 * 60 * 60 * 1000;
    const sentLast24h = Object.values(connectionsMap).filter(
      (c) => c.fromUid === user.id && Number(c.createdAt || 0) >= dayAgo
    ).length;
    if (sentLast24h >= limit) {
      throw new Error(`Daily request limit reached (${limit}/day). Try again tomorrow.`);
    }
    const cleanNote = String(note || '').trim().slice(0, 240);
    if (targetProfile.requireNoteWithRequest && !cleanNote) {
      throw new Error('This person requires a short note with connection requests.');
    }
    const pairKey = getPairKey(user.id, targetUid);
    await set(ref(db, `connections/${pairKey}`), {
      pairKey,
      status: 'pending',
      fromUid: user.id,
      toUid: targetUid,
      users: { [user.id]: true, [targetUid]: true },
      ...(cleanNote ? { note: cleanNote } : {}),
      createdAt: Date.now(),
    });
    await set(ref(db, `userConnections/${user.id}/${pairKey}`), true).catch(() => {});
    await set(ref(db, `userConnections/${targetUid}/${pairKey}`), true).catch(() => {});
    notifyServerEvent({ type: 'like_sent', targetUid, pairKey });
    return pairKey;
  };

  const acceptConnection = async (pairKey) => {
    if (!db) return;
    await update(ref(db, `connections/${pairKey}`), { status: 'accepted', acceptedAt: Date.now() });
    const conn = connectionsMap[pairKey];
    const otherUid = conn ? (conn.fromUid === user.id ? conn.toUid : conn.fromUid) : '';
    if (otherUid) {
      notifyServerEvent({ type: 'match_accepted', targetUid: otherUid, pairKey });
    }
  };

  const unmatchConnection = async (pairKey) => {
    if (!db) return;
    await update(ref(db, `connections/${pairKey}`), { status: 'unmatched' });
  };

  // Heart/like toggle shared by Home, Explore, Search, and the Liked page.
  // Liking persists to userLikes/{uid}/{targetUid} (owner-only node) and
  // sends a connection request, matching the existing heart behaviour.
  // Unliking removes the like and unmatches. Accepted matches are locked.
  const toggleLikeProfile = async (targetProfile) => {
    const targetUid = targetProfile?.uid || targetProfile?.id;
    if (!targetUid || !user.id || targetUid === user.id) return;
    const pairKey = getPairKey(user.id, targetUid);
    const conn = connectionsMap[pairKey];
    if (conn?.status === 'accepted') return;

    const currentlyLiked = Boolean(likedIds[targetUid] || (conn && conn.status !== 'unmatched'));

    if (currentlyLiked) {
      setLikedIds((prev) => {
        const next = { ...prev };
        delete next[targetUid];
        return next;
      });
      if (db && auth?.currentUser) {
        remove(ref(db, `userLikes/${user.id}/${targetUid}`)).catch((err) =>
          console.error('Failed to remove like:', err)
        );
      }
      if (conn) await unmatchConnection(pairKey).catch(() => {});
    } else {
      setLikedIds((prev) => ({ ...prev, [targetUid]: Date.now() }));
      if (db && auth?.currentUser) {
        set(ref(db, `userLikes/${user.id}/${targetUid}`), Date.now()).catch((err) =>
          console.error('Failed to save like:', err)
        );
      }
      await sendConnectionRequest(targetProfile).catch(() => {});
    }
  };

  const sendMessage = async (pairKey, text, { confirmWarn = false } = {}) => {
    const trimmed = text.trim();
    if (!trimmed || !user.id || !auth?.currentUser) return null;
    const local = screen(trimmed);
    if (local.action === 'block') {
      throw new Error('This message violates our safety rules and cannot be sent.');
    }

    const token = await auth.currentUser.getIdToken();
    const res = await fetch('/api/chat/send', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ pairKey, text: trimmed, confirmWarn }),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      const err = new Error(data.reason || data.error || 'Message could not be sent.');
      err.code = data.result || 'error';
      err.helpline = data.helpline || '';
      err.accountPaused = Boolean(data.accountPaused);
      err.chatPausedUntil = data.chatPausedUntil || 0;
      throw err;
    }
    return data;
  };

  const reactToMessage = async (pairKey, messageId, reaction) => {
    if (!user.id || !auth?.currentUser || !pairKey || !messageId) return null;
    const token = await auth.currentUser.getIdToken();
    const res = await fetch('/api/chat/react', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ pairKey, messageId, reaction }),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      throw new Error(data.error || 'Could not update reaction.');
    }
    return data;
  };

  const reportScreenshotAttempt = async (pairKey, source = 'dm') => {
    if (!user.id || !auth?.currentUser || !pairKey) return null;
    try {
      const token = await auth.currentUser.getIdToken();
      const res = await fetch('/api/chat/screenshot-alert', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ pairKey, source }),
      });
      return await res.json().catch(() => null);
    } catch {
      return null;
    }
  };

  const setDisappearingMessages = async (pairKey, durationMs) => {
    if (!user.id || !auth?.currentUser || !pairKey) return null;
    const token = await auth.currentUser.getIdToken();
    const res = await fetch('/api/chat/disappearing', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ pairKey, durationMs }),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      throw new Error(data.error || 'Could not update disappearing messages.');
    }
    return data;
  };

  const requestImageAccess = async (pairKey) => {
    if (!db || !user.id) return;
    await set(ref(db, `reveals/${pairKey}/requests/${user.id}`), Date.now());
    const conn = connectionsMap[pairKey];
    const otherUid = conn ? (conn.fromUid === user.id ? conn.toUid : conn.fromUid) : '';
    if (otherUid) notifyServerEvent({ type: 'image_requested', targetUid: otherUid, pairKey });
  };

  const grantImageAccess = async (pairKey, granteeUid, durationMinutes) => {
    if (!db || !user.id) return;
    const expiresAt = Date.now() + Number(durationMinutes) * 60_000;
    await set(ref(db, `reveals/${pairKey}/grants/${user.id}`), {
      granteeUid,
      durationMinutes: Number(durationMinutes),
      expiresAt,
      grantedAt: Date.now(),
    });
    await remove(ref(db, `reveals/${pairKey}/requests/${granteeUid}`)).catch(() => {});
    if (granteeUid) notifyServerEvent({ type: 'image_granted', targetUid: granteeUid, pairKey });
  };

  const revokeImageAccess = async (pairKey) => {
    if (!db || !user.id) return;
    await remove(ref(db, `reveals/${pairKey}/grants/${user.id}`));
  };

  const setSparkConsent = async (pairKey, value) => {
    if (!db || !user.id) return;
    await update(ref(db, `sparkConsent/${pairKey}`), { [user.id]: Boolean(value) });
  };

  const blockUser = async (targetUid) => {
    setBlockedIds((prev) => [...new Set([...prev, targetUid])]);
    if (db && user.id) {
      await set(ref(db, `blocks/${user.id}/${targetUid}`), true);
      await set(ref(db, `blocks/${targetUid}/${user.id}`), true);
      const pairKey = getPairKey(user.id, targetUid);
      if (connectionsMap[pairKey]) {
        await update(ref(db, `connections/${pairKey}`), { status: 'unmatched' });
      }
    }
  };

  const unblockUser = async (targetUid) => {
    setBlockedIds((prev) => prev.filter((id) => id !== targetUid));
    if (db && user.id) {
      await remove(ref(db, `blocks/${user.id}/${targetUid}`));
    }
  };

  const submitReport = async (report) => {
    const pairKey = report.pairKey || report.chatId || '';
    if (auth?.currentUser) {
      const token = await auth.currentUser.getIdToken();
      const res = await fetch('/api/safety/report', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          pairKey,
          reportedUid: report.reportedUid || '',
          reason: report.reason,
          details: report.details || '',
          includeEvidence: report.includeEvidence !== false,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data.error || 'Could not submit report.');
      }
      setReports((prev) => [{ id: data.reportId, reporterUid: user.id, createdAt: Date.now(), ...report }, ...prev]);
      return data;
    }
    const entry = {
      id: `rep-${Date.now()}`,
      reporterUid: user.id,
      createdAt: Date.now(),
      ...report,
    };
    setReports((prev) => [entry, ...prev]);
    if (db) {
      await push(ref(db, 'reports'), entry);
    }
    return entry;
  };

  // Build normalized chats array from accepted connections
  const chats = useMemo(() => {
    return Object.entries(connectionsMap)
      .filter(([, conn]) => conn.status === 'accepted')
      .map(([pairKey, conn]) => {
        const otherUid = conn.fromUid === user.id ? conn.toUid : conn.fromUid;
        if (blockedIds.includes(otherUid)) return null;
        const otherProfile = publicProfiles.find((p) => p.uid === otherUid) || {};
        const nowTs = Date.now();
        const msgs = (chatMessagesMap[pairKey] || [])
          .filter((m) => !m.expiresAt || Number(m.expiresAt) > nowTs)
          .map((m) => ({
            ...m,
            sender:
              m.senderUid === 'system'
                ? 'system'
                : m.senderUid === 'spark'
                  ? 'spark'
                  : m.senderUid === user.id
                    ? 'self'
                    : 'match',
          }));
        const meta = chatMetaMap[pairKey] || {};
        const rev = revealsMap[pairKey] || {};
        const otherGrantToMe = rev.grants?.[otherUid] || null;
        const myGrantToOther = rev.grants?.[user.id] || null;
        const otherGrantActive = Boolean(
          otherGrantToMe &&
            otherGrantToMe.granteeUid === user.id &&
            Number(otherGrantToMe.expiresAt) > Date.now()
        );
        const sparkC = sparkConsentMap[pairKey] || {};
        return {
          id: pairKey,
          pairKey,
          otherUid,
          otherProfile,
          codename: otherProfile.codename || 'Match',
          age: otherProfile.age || '',
          city: otherProfile.city || '',
          photoIds: otherProfile.photoIds || [],
          sharedInterests: [],
          compatibilityNote: 'Private blind conversation',
          messages: msgs,
          isRevealed: otherGrantActive,
          imageAccess: {
            iRequested: Boolean(rev.requests?.[user.id]),
            otherRequested: Boolean(rev.requests?.[otherUid]),
            myGrantToOther,
            otherGrantToMe,
          },
          userConsentedSpark: Boolean(sparkC[user.id]),
          bothSparkEnabled: Boolean(sparkC[user.id] && sparkC[otherUid]),
          disappearAfterMs: Number(meta.disappearAfterMs || 0),
          lastActive: otherProfile.lastActive || 'recently',
        };
      })
      .filter(Boolean);
  }, [connectionsMap, publicProfiles, chatMessagesMap, chatMetaMap, revealsMap, sparkConsentMap, user.id, blockedIds]);

  const pendingIncoming = useMemo(() => {
    return Object.entries(connectionsMap)
      .filter(([, conn]) => conn.status === 'pending' && conn.toUid === user.id)
      .map(([pairKey, conn]) => {
        const fromProfile = publicProfiles.find((p) => p.uid === conn.fromUid) || {};
        return {
          pairKey,
          fromUid: conn.fromUid,
          codename: fromProfile.codename || 'Member',
          age: fromProfile.age || '',
          city: fromProfile.city || '',
          note: conn.note || '',
        };
      })
      .filter((r) => !blockedIds.includes(r.fromUid));
  }, [connectionsMap, publicProfiles, user.id, blockedIds]);

  // People this user liked: explicitly hearted, plus outgoing pending /
  // accepted connections (which the heart created). Unmatched excluded.
  const likedProfiles = useMemo(() => {
    return discoverableProfiles.filter((p) => {
      if (likedIds[p.uid]) return true;
      const conn = connectionsMap[getPairKey(user.id, p.uid)];
      return Boolean(
        conn && conn.fromUid === user.id && (conn.status === 'pending' || conn.status === 'accepted')
      );
    });
  }, [discoverableProfiles, likedIds, connectionsMap, user.id]);

  const [inAppNotifications, setInAppNotifications] = useState([]);
  const seenIncomingRef = useRef(new Set());
  const seenAcceptedRef = useRef(new Set());
  const seenImageReqRef = useRef(new Set());
  const seenImageGrantRef = useRef(new Set());
  const notifInitializedRef = useRef(false);

  useEffect(() => {
    if (!isAuthenticated || !user.id || user.id === 'user-self') {
      seenIncomingRef.current = new Set();
      seenAcceptedRef.current = new Set();
      seenImageReqRef.current = new Set();
      seenImageGrantRef.current = new Set();
      notifInitializedRef.current = false;
      return;
    }

    const incomingKeys = pendingIncoming.map((r) => r.pairKey);
    const acceptedKeys = Object.entries(connectionsMap)
      .filter(([, conn]) => conn.status === 'accepted')
      .map(([pairKey]) => pairKey);

    if (!notifInitializedRef.current) {
      if (Object.keys(connectionsMap).length > 0 || publicProfiles.length > 0) {
        incomingKeys.forEach((k) => seenIncomingRef.current.add(k));
        acceptedKeys.forEach((k) => seenAcceptedRef.current.add(k));
        chats.forEach((c) => {
          if (c.imageAccess?.otherRequested) seenImageReqRef.current.add(`${c.pairKey}:${c.otherUid}`);
          if (c.imageAccess?.otherGrantToMe?.grantedAt) {
            seenImageGrantRef.current.add(`${c.pairKey}:${c.imageAccess.otherGrantToMe.grantedAt}`);
          }
        });
        notifInitializedRef.current = true;
      }
      return;
    }

    const notifyEnabled = user.notifications?.newMatch !== false;

    for (const req of pendingIncoming) {
      if (!seenIncomingRef.current.has(req.pairKey)) {
        seenIncomingRef.current.add(req.pairKey);
        if (notifyEnabled) {
          const item = {
            id: `like-${req.pairKey}-${Date.now()}`,
            title: 'Someone liked your profile',
            body: `${req.codename} sent you a like! Tap to view.`,
            url: '/liked',
          };
          setInAppNotifications((prev) => [item, ...prev].slice(0, 5));
          showPwaNotification({ ...item, tag: `like-${req.pairKey}` });
        }
      }
    }

    for (const pairKey of acceptedKeys) {
      if (!seenAcceptedRef.current.has(pairKey)) {
        seenAcceptedRef.current.add(pairKey);
        const conn = connectionsMap[pairKey];
        if (conn?.fromUid === user.id && notifyEnabled) {
          const otherUid = conn.toUid;
          const other = publicProfiles.find((p) => p.uid === otherUid);
          const item = {
            id: `acc-${pairKey}-${Date.now()}`,
            title: 'Request Accepted ✨',
            body: `${other?.codename || 'Your match'} accepted your request! Start chatting.`,
            url: `/chat/${pairKey}`,
          };
          setInAppNotifications((prev) => [item, ...prev].slice(0, 5));
          showPwaNotification({ ...item, tag: `accept-${pairKey}` });
        }
      }
    }

    for (const c of chats) {
      const reqKey = `${c.pairKey}:${c.otherUid}`;
      if (c.imageAccess?.otherRequested && !seenImageReqRef.current.has(reqKey)) {
        seenImageReqRef.current.add(reqKey);
        const item = {
          id: `imgreq-${c.pairKey}-${Date.now()}`,
          title: 'Image Access Request',
          body: `${c.codename} requested temporary access to your image.`,
          url: `/chat/${c.pairKey}`,
        };
        setInAppNotifications((prev) => [item, ...prev].slice(0, 5));
        showPwaNotification({ ...item, tag: `imgreq-${c.pairKey}` });
      }
      const grant = c.imageAccess?.otherGrantToMe;
      if (grant?.grantedAt && grant.expiresAt > Date.now()) {
        const grantKey = `${c.pairKey}:${grant.grantedAt}`;
        if (!seenImageGrantRef.current.has(grantKey)) {
          seenImageGrantRef.current.add(grantKey);
          const item = {
            id: `imggrant-${c.pairKey}-${Date.now()}`,
            title: 'Temporary Image Access Granted',
            body: `${c.codename} shared image access with you for ${grant.durationMinutes} min.`,
            url: `/chat/${c.pairKey}`,
          };
          setInAppNotifications((prev) => [item, ...prev].slice(0, 5));
          showPwaNotification({ ...item, tag: `imggrant-${c.pairKey}` });
        }
      }
    }
  }, [isAuthenticated, user.id, user.notifications?.newMatch, pendingIncoming, connectionsMap, publicProfiles, chats]);

  const dismissNotification = (id) => {
    setInAppNotifications((prev) => prev.filter((n) => n.id !== id));
  };

  const enablePushNotifications = async () => {
    const perm = await requestNotificationPermission();
    if (perm === 'granted') {
      const saveToken = (fcmToken) => {
        if (fcmToken && db && auth?.currentUser) {
          set(ref(db, `users/${auth.currentUser.uid}/fcmTokens/${fcmToken}`), true).catch(() => {});
        }
      };
      const fcmToken = await registerFcmPushToken(saveToken);
      if (fcmToken) saveToken(fcmToken);
    }
    return perm;
  };

  // Auto-register push token on sign-in (native Capacitor always, or Web PWA if granted)
  useEffect(() => {
    if (!isAuthenticated || !db || !auth?.currentUser) return;
    const perm = getNotificationPermission();
    if (Capacitor.isNativePlatform() || perm === 'granted') {
      const saveToken = (fcmToken) => {
        if (fcmToken && db && auth?.currentUser) {
          set(ref(db, `users/${auth.currentUser.uid}/fcmTokens/${fcmToken}`), true).catch(() => {});
        }
      };
      registerFcmPushToken(saveToken).then((tok) => {
        if (tok) saveToken(tok);
      }).catch(() => {});
    }
  }, [isAuthenticated, user.id]);

  return (
    <AppContext.Provider
      value={{
        user,
        isAuthenticated,
        authLoading,
        signInWithGoogle,
        adminSkip,
        adminRemoveUser,
        adminCleanOrphanProfile,
        logout,
        deleteAccount,
        updateUser,
        saveOnboardingStep,
        finishOnboarding,
        publicProfiles,
        discoverableProfiles,
        dbError,
        connectionsMap,
        pendingIncoming,
        likedIds,
        likedProfiles,
        toggleLikeProfile,
        sendConnectionRequest,
        acceptConnection,
        unmatchConnection,
        chats,
        sendMessage,
        reactToMessage,
        reportScreenshotAttempt,
        setDisappearingMessages,
        requestImageAccess,
        grantImageAccess,
        revokeImageAccess,
        setSparkConsent,
        blockedIds,
        blockUser,
        unblockUser,
        blockChat: blockUser,
        reports,
        submitReport,
        inAppNotifications,
        dismissNotification,
        enablePushNotifications,
      }}
    >
      {children}
    </AppContext.Provider>
  );
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside AppProvider');
  return ctx;
}
