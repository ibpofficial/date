import { createContext, useContext, useEffect, useMemo, useRef, useState } from 'react';
import {
  onAuthStateChanged,
  signInWithPopup,
  signInWithRedirect,
  getRedirectResult,
  signOut,
  deleteUser,
  reauthenticateWithPopup,
} from 'firebase/auth';
import { get, onValue, push, ref, remove, set, update } from 'firebase/database';
import { auth, db, googleProvider } from '../firebase';
import { INITIAL_USER } from '../data/demoData';
import { toStoredPhotos } from '../utils/photos';
import { validateSafeText } from '../utils/safetyGuard';
import {
  showPwaNotification,
  requestNotificationPermission,
  registerFcmPushToken,
} from '../utils/notifications';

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

export const ADMIN_EMAIL = '25tec2cs089@vgu.ac.in';

export function isAdminEmail(email) {
  return (email || '').trim().toLowerCase() === ADMIN_EMAIL;
}

export function getPairKey(uidA, uidB) {
  return [uidA, uidB].sort().join('_');
}

export function AppProvider({ children }) {
  const [user, setUser] = useState(INITIAL_USER);
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [authLoading, setAuthLoading] = useState(true);
  const [publicProfiles, setPublicProfiles] = useState([]);
  const [connectionsMap, setConnectionsMap] = useState({});
  const [chatMessagesMap, setChatMessagesMap] = useState({});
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

        pendingAuthModeRef.current = null;
        setUser((prev) => ({
          ...prev,
          ...savedUser,
          id: firebaseUser.uid,
          name: savedUser.name || prev.name || firebaseUser.displayName || '',
          email: firebaseUser.email || '',
          photoURL: firebaseUser.photoURL || '',
          isAdmin: Boolean(savedUser.isAdmin || isAdminEmail(firebaseUser.email)),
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
      const safePublic = sanitizeForFirebase({
        uid,
        codename: user.name || 'Member',
        age: Number(user.age || 18),
        gender: user.gender || 'Man',
        interestedIn: user.interestedIn || 'Everyone',
        ageRange: user.preferences?.ageRange || [18, 99],
        lookingFor: user.preferences?.lookingFor || '',
        city: user.city || '',
        college: user.college || '',
        pronouns: user.pronouns || '',
        bio: user.bio || '',
        occupation: user.occupation || '',
        education: user.education || '',
        languages: user.languages || '',
        describeYourself: user.describeYourself || '',
        perfectDay: user.perfectDay || '',
        lookingForNote: user.lookingForNote || '',
        isPaused: Boolean(user.isPaused),
        likesSummary: user.likesSummary || '',
        looks: user.looks || {},
        profileAvatar: user.profileAvatarPublic && user.profileAvatar ? user.profileAvatar : null,
        selectedAvatar: user.selectedAvatar || '',
        vibeImages: user.vibeImages || [],
        photoIds: (user.photos || []).map((p) => p.photoId).filter(Boolean),
        psychologyProfile: user.psychologyProfile || {},
        hiddenSections: user.hiddenSections || {
          about: false,
          vibe: false,
          situations: false,
          emotional: false,
        },
        lastActive: 'Just now',
        updatedAt: Date.now(),
      });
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
    });

    return () => {
      unsubs.forEach((u) => u());
    };
  }, [connectionsMap, user.id]);

  const signInWithGoogle = async (mode = 'login') => {
    if (!auth || !googleProvider) {
      throw new Error('Authentication is not initialized.');
    }
    pendingAuthModeRef.current = mode;
    try {
      const result = await signInWithPopup(auth, googleProvider);
      const fbUser = result.user;
      if (fbUser) {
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
            createdAt: Date.now(),
          };
          await set(ref(db, `users/${fbUser.uid}`), starter);
          savedUser = starter;
        }

        pendingAuthModeRef.current = null;
        setUser((prev) => ({
          ...prev,
          ...savedUser,
          id: fbUser.uid,
          name: savedUser.name || prev.name || fbUser.displayName || '',
          email: fbUser.email || '',
          photoURL: fbUser.photoURL || '',
          isAdmin: Boolean(savedUser.isAdmin || isAdminEmail(fbUser.email)),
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
    const uid = currentUser?.uid || user.id;
    deletingAccountRef.current = true;

    try {
      // Clear local user state first so self-heal never re-creates publicProfiles/{uid}
      setUser(INITIAL_USER);
      setPublicProfiles((prev) => prev.filter((p) => p.uid !== uid));

      if (db && uid && uid !== 'user-self') {
        try {
          await wipeUserDataFromDb(uid);
        } catch (err) {
          console.error('Failed to wipe database data on account deletion:', err);
        }
      }

      if (currentUser) {
        try {
          await deleteUser(currentUser);
        } catch (err) {
          if (err?.code === 'auth/requires-recent-login' && googleProvider) {
            await reauthenticateWithPopup(currentUser, googleProvider);
            await deleteUser(currentUser);
          } else {
            throw err;
          }
        }
      }

      try {
        sessionStorage.removeItem('unblur_auth_mode');
      } catch {
        // Ignore storage errors
      }

      setPublicProfiles([]);
      setConnectionsMap({});
      setChatMessagesMap({});
      setRevealsMap({});
      setSparkConsentMap({});
      setBlockedIds([]);
      setIsAuthenticated(false);
    } finally {
      deletingAccountRef.current = false;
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
          updates.describeYourself !== undefined ||
          updates.perfectDay !== undefined ||
          updates.lookingForNote !== undefined ||
          updates.isPaused !== undefined
        ) {
          const publicPatch = {};
          if (updates.hiddenSections) publicPatch.hiddenSections = updates.hiddenSections;
          if (updates.bio !== undefined) publicPatch.bio = updates.bio;
          if (updates.likesSummary !== undefined) publicPatch.likesSummary = updates.likesSummary;
          if (updates.city !== undefined) publicPatch.city = updates.city;
          if (updates.pronouns !== undefined) publicPatch.pronouns = updates.pronouns;
          if (updates.hideFromExplore !== undefined) publicPatch.hideFromExplore = updates.hideFromExplore;
          if (updates.selectedAvatar !== undefined) publicPatch.selectedAvatar = updates.selectedAvatar;
          if (updates.vibeImages !== undefined) publicPatch.vibeImages = updates.vibeImages;
          if (updates.photos !== undefined) publicPatch.photoIds = toStoredPhotos(updates.photos).map((p) => p.photoId);
          // Match-relevant fields must stay in sync, or the other person
          // filters against stale values and you never see each other.
          if (updates.gender !== undefined) publicPatch.gender = updates.gender;
          if (updates.interestedIn !== undefined) publicPatch.interestedIn = updates.interestedIn;
          if (updates.age !== undefined) publicPatch.age = Number(updates.age) || updates.age;
          if (updates.name !== undefined) publicPatch.codename = updates.name;
          if (updates.preferences?.ageRange !== undefined) publicPatch.ageRange = updates.preferences.ageRange;
          if (updates.preferences?.lookingFor !== undefined) publicPatch.lookingFor = updates.preferences.lookingFor;
          if (updates.looks !== undefined) publicPatch.looks = updates.looks;
          if (updates.occupation !== undefined) publicPatch.occupation = updates.occupation;
          if (updates.education !== undefined) publicPatch.education = updates.education;
          if (updates.languages !== undefined) publicPatch.languages = updates.languages;
          if (updates.describeYourself !== undefined) publicPatch.describeYourself = updates.describeYourself;
          if (updates.perfectDay !== undefined) publicPatch.perfectDay = updates.perfectDay;
          if (updates.lookingForNote !== undefined) publicPatch.lookingForNote = updates.lookingForNote;
          if (updates.isPaused !== undefined) publicPatch.isPaused = Boolean(updates.isPaused);
          if (updates.profileAvatar !== undefined || updates.profileAvatarPublic !== undefined) {
            const nextAvatar = updates.profileAvatar !== undefined ? updates.profileAvatar : user.profileAvatar;
            const nextPublic = updates.profileAvatarPublic !== undefined ? updates.profileAvatarPublic : user.profileAvatarPublic;
            publicPatch.profileAvatar = nextPublic && nextAvatar ? nextAvatar : null;
          }
          await update(ref(db, `publicProfiles/${auth.currentUser.uid}`), sanitizeForFirebase(publicPatch));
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

        const safePublic = sanitizeForFirebase({
          uid,
          codename: finalData.name || user.name || 'Member',
          age: Number(finalData.age || user.age || 18),
          gender: finalData.gender || user.gender || 'Man',
          interestedIn: finalData.interestedIn || user.interestedIn || 'Everyone',
          ageRange: finalData.preferences?.ageRange || user.preferences?.ageRange || [18, 99],
          lookingFor: finalData.preferences?.lookingFor || user.preferences?.lookingFor || '',
          city: finalData.city || user.city || '',
          college: finalData.college || user.college || '',
          pronouns: finalData.pronouns || user.pronouns || '',
          bio: finalData.bio || user.bio || '',
          occupation: finalData.occupation || user.occupation || '',
          education: finalData.education || user.education || '',
          languages: finalData.languages || user.languages || '',
          describeYourself: finalData.describeYourself || user.describeYourself || '',
          perfectDay: finalData.perfectDay || user.perfectDay || '',
          lookingForNote: finalData.lookingForNote || user.lookingForNote || '',
          isPaused: Boolean(finalData.isPaused ?? user.isPaused),
          likesSummary: finalData.likesSummary || user.likesSummary || '',
          looks: finalData.looks || user.looks || {},
          profileAvatar:
            (finalData.profileAvatarPublic ?? user.profileAvatarPublic) &&
            (finalData.profileAvatar ?? user.profileAvatar)
              ? finalData.profileAvatar ?? user.profileAvatar
              : null,
          selectedAvatar: finalData.selectedAvatar ?? user.selectedAvatar ?? '',
          vibeImages: finalData.vibeImages || user.vibeImages || [],
          photoIds: (finalData.photos || user.photos || []).map((p) => p.photoId).filter(Boolean),
          psychologyProfile: finalData.psychologyProfile || user.psychologyProfile || {},
          hiddenSections: user.hiddenSections || {
            about: false,
            vibe: false,
            situations: false,
            emotional: false,
          },
          lastActive: 'Just now',
          updatedAt: Date.now(),
        });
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

  const sendConnectionRequest = async (targetProfile) => {
    if (!db || !user.id) return null;
    const targetUid = targetProfile.uid || targetProfile.id;
    const pairKey = getPairKey(user.id, targetUid);
    await set(ref(db, `connections/${pairKey}`), {
      pairKey,
      status: 'pending',
      fromUid: user.id,
      toUid: targetUid,
      users: { [user.id]: true, [targetUid]: true },
      createdAt: Date.now(),
    });
    await set(ref(db, `userConnections/${user.id}/${pairKey}`), true).catch(() => {});
    await set(ref(db, `userConnections/${targetUid}/${pairKey}`), true).catch(() => {});
    return pairKey;
  };

  const acceptConnection = async (pairKey) => {
    if (!db) return;
    await update(ref(db, `connections/${pairKey}`), { status: 'accepted', acceptedAt: Date.now() });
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

  const sendMessage = async (pairKey, text) => {
    const trimmed = text.trim();
    if (!trimmed || !db || !user.id) return;
    const check = validateSafeText(trimmed, {
      checkAbuse: user.detectAbuseAndFoulPlay !== false,
    });
    if (!check.ok) {
      throw new Error(check.error);
    }
    const timestamp = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    await push(ref(db, `chats/${pairKey}/messages`), {
      senderUid: user.id,
      sender: 'self',
      text: trimmed,
      timestamp,
      createdAt: Date.now(),
    });
  };

  const addSparkMessage = async (pairKey, text) => {
    if (!db) return;
    const timestamp = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    await push(ref(db, `chats/${pairKey}/messages`), {
      senderUid: 'spark',
      sender: 'spark',
      text,
      timestamp,
      createdAt: Date.now(),
    });
  };

  const setRevealConsent = async (pairKey, value) => {
    if (!db || !user.id) return;
    await update(ref(db, `reveals/${pairKey}`), { [user.id]: Boolean(value) });
  };

  const requestImageAccess = async (pairKey) => {
    if (!db || !user.id) return;
    await set(ref(db, `reveals/${pairKey}/requests/${user.id}`), Date.now());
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
  };

  // Build normalized chats array from accepted connections
  const chats = useMemo(() => {
    return Object.entries(connectionsMap)
      .filter(([, conn]) => conn.status === 'accepted')
      .map(([pairKey, conn]) => {
        const otherUid = conn.fromUid === user.id ? conn.toUid : conn.fromUid;
        if (blockedIds.includes(otherUid)) return null;
        const otherProfile = publicProfiles.find((p) => p.uid === otherUid) || {};
        const msgs = (chatMessagesMap[pairKey] || []).map((m) => ({
          ...m,
          sender: m.senderUid === 'spark' ? 'spark' : m.senderUid === user.id ? 'self' : 'match',
        }));
        const rev = revealsMap[pairKey] || {};
        const userConsented = Boolean(rev[user.id]);
        const matchConsented = Boolean(rev[otherUid]);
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
          userConsentedReveal: userConsented,
          matchConsentedReveal: matchConsented,
          isRevealed: userConsented && matchConsented,
          imageAccess: {
            iRequested: Boolean(rev.requests?.[user.id]),
            otherRequested: Boolean(rev.requests?.[otherUid]),
            myGrantToOther: rev.grants?.[user.id] || null,
            otherGrantToMe: rev.grants?.[otherUid] || null,
          },
          userConsentedSpark: Boolean(sparkC[user.id]),
          bothSparkEnabled: Boolean(sparkC[user.id] && sparkC[otherUid]),
          lastActive: otherProfile.lastActive || 'recently',
        };
      })
      .filter(Boolean);
  }, [connectionsMap, publicProfiles, chatMessagesMap, revealsMap, sparkConsentMap, user.id, blockedIds]);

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
      const fcmToken = await registerFcmPushToken();
      if (fcmToken && db && auth?.currentUser) {
        await set(ref(db, `users/${auth.currentUser.uid}/fcmTokens/${fcmToken}`), true).catch(() => {});
      }
    }
    return perm;
  };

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
        addSparkMessage,
        setRevealConsent,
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
