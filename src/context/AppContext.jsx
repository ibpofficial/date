import { createContext, useContext, useEffect, useMemo, useState } from 'react';
import {
  onAuthStateChanged,
  signInWithPopup,
  signInWithRedirect,
  getRedirectResult,
  signOut,
} from 'firebase/auth';
import { get, onValue, push, ref, remove, set, update } from 'firebase/database';
import { auth, db, googleProvider } from '../firebase';
import { INITIAL_USER } from '../data/demoData';

const AppContext = createContext(null);

export function getPairKey(uidA, uidB) {
  return [uidA, uidB].sort().join('_');
}

function matchesGender(interestedIn, targetGender) {
  if (!interestedIn || interestedIn === 'Everyone') return true;
  if (interestedIn === 'Women') return targetGender === 'Woman';
  if (interestedIn === 'Men') return targetGender === 'Man';
  return true;
}

export function AppProvider({ children }) {
  const [user, setUser] = useState(INITIAL_USER);
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [authLoading, setAuthLoading] = useState(true);
  const [publicProfiles, setPublicProfiles] = useState([]);
  const [connectionsMap, setConnectionsMap] = useState({});
  const [chatMessagesMap, setChatMessagesMap] = useState({});
  const [revealsMap, setRevealsMap] = useState({});
  const [blockedIds, setBlockedIds] = useState([]);
  const [reports, setReports] = useState([]);

  useEffect(() => {
    if (!auth) {
      setAuthLoading(false);
      return;
    }
    getRedirectResult(auth).catch(() => {});

    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
      if (firebaseUser) {
        let savedUser = {};
        try {
          if (db) {
            const snap = await get(ref(db, `users/${firebaseUser.uid}`));
            if (snap.exists()) {
              savedUser = snap.val() || {};
            }
          }
        } catch {
          // Ignore DB read error
        }

        setUser((prev) => ({
          ...prev,
          ...savedUser,
          id: firebaseUser.uid,
          name: savedUser.name || prev.name || firebaseUser.displayName || '',
          email: firebaseUser.email || '',
          photoURL: firebaseUser.photoURL || '',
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

  // Live subscription to publicProfiles, blocks, and connections when signed in
  useEffect(() => {
    if (!isAuthenticated || !db || !user.id || user.id === 'user-self') {
      setPublicProfiles([]);
      setBlockedIds([]);
      setConnectionsMap({});
      return;
    }

    const unsubProfiles = onValue(ref(db, 'publicProfiles'), (snap) => {
      const val = snap.val() || {};
      setPublicProfiles(Object.entries(val).map(([uid, data]) => ({ uid, id: uid, ...data })));
    });

    const unsubBlocks = onValue(ref(db, `blocks/${user.id}`), (snap) => {
      const val = snap.val() || {};
      setBlockedIds(Object.keys(val).filter((k) => val[k] === true));
    });

    const unsubConns = onValue(ref(db, 'connections'), (snap) => {
      const val = snap.val() || {};
      const mine = {};
      for (const [pairKey, conn] of Object.entries(val)) {
        if (pairKey.includes(user.id) && conn?.status !== 'unmatched') {
          mine[pairKey] = conn;
        }
      }
      setConnectionsMap(mine);
    });

    return () => {
      unsubProfiles();
      unsubBlocks();
      unsubConns();
    };
  }, [isAuthenticated, user.id]);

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
    });

    return () => {
      unsubs.forEach((u) => u());
    };
  }, [connectionsMap, user.id]);

  const signInWithGoogle = async () => {
    try {
      const result = await signInWithPopup(auth, googleProvider);
      return result.user;
    } catch (err) {
      if (err?.code === 'auth/popup-blocked' || err?.code === 'auth/operation-not-supported-in-this-environment') {
        await signInWithRedirect(auth, googleProvider);
        return null;
      }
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

  const updateUser = async (updates) => {
    setUser((prev) => ({ ...prev, ...updates }));
    if (db && auth?.currentUser) {
      try {
        await update(ref(db, `users/${auth.currentUser.uid}`), updates);
        if (
          updates.hiddenSections ||
          updates.bio !== undefined ||
          updates.city !== undefined ||
          updates.pronouns !== undefined ||
          updates.showLastOnline !== undefined ||
          updates.hideFromExplore !== undefined
        ) {
          const publicPatch = {};
          if (updates.hiddenSections) publicPatch.hiddenSections = updates.hiddenSections;
          if (updates.bio !== undefined) publicPatch.bio = updates.bio;
          if (updates.city !== undefined) publicPatch.city = updates.city;
          if (updates.pronouns !== undefined) publicPatch.pronouns = updates.pronouns;
          if (updates.hideFromExplore !== undefined) publicPatch.hideFromExplore = updates.hideFromExplore;
          await update(ref(db, `publicProfiles/${auth.currentUser.uid}`), publicPatch);
        }
      } catch {
        // Ignore offline write errors
      }
    }
  };

  const saveOnboardingStep = async (stepNumber, partialUpdates) => {
    const next = { ...partialUpdates, onboardingStep: stepNumber };
    setUser((prev) => ({ ...prev, ...next }));
    if (db && auth?.currentUser) {
      try {
        await update(ref(db, `users/${auth.currentUser.uid}`), next);
      } catch {
        // Ignore offline write errors
      }
    }
  };

  const finishOnboarding = async (finalData) => {
    const uid = auth?.currentUser?.uid || user.id;
    const fullPrivate = {
      ...user,
      ...finalData,
      onboardingComplete: true,
      onboardingStep: 99,
      updatedAt: Date.now(),
    };
    setUser(fullPrivate);

    if (db && auth?.currentUser) {
      await set(ref(db, `users/${uid}`), fullPrivate);

      const safePublic = {
        uid,
        codename: finalData.name || user.name || 'Member',
        age: Number(finalData.age || user.age || 18),
        gender: finalData.gender || user.gender,
        interestedIn: finalData.interestedIn || user.interestedIn,
        ageRange: finalData.preferences?.ageRange || user.preferences?.ageRange || [18, 99],
        city: finalData.city || user.city || '',
        pronouns: finalData.pronouns || user.pronouns || '',
        bio: finalData.bio || user.bio || '',
        looks: finalData.looks || user.looks || {},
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
      };
      await set(ref(db, `publicProfiles/${uid}`), safePublic);
    }
  };

  const discoverableProfiles = useMemo(() => {
    const myAge = Number(user.age) || 25;
    const [myMinAge, myMaxAge] = user.preferences?.ageRange || [18, 99];

    return publicProfiles.filter((p) => {
      if (p.uid === user.id || blockedIds.includes(p.uid) || p.hideFromExplore) return false;
      if (!matchesGender(user.interestedIn, p.gender)) return false;
      if (!matchesGender(p.interestedIn, user.gender)) return false;

      const theirAge = Number(p.age) || 25;
      const [theirMinAge, theirMaxAge] = p.ageRange || [18, 99];
      if (theirAge < myMinAge || theirAge > myMaxAge) return false;
      if (myAge < theirMinAge || myAge > theirMaxAge) return false;

      return true;
    });
  }, [publicProfiles, user.id, user.age, user.gender, user.interestedIn, user.preferences?.ageRange, blockedIds]);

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

  const sendMessage = async (pairKey, text) => {
    const trimmed = text.trim();
    if (!trimmed || !db || !user.id) return;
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
        return {
          id: pairKey,
          pairKey,
          otherUid,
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
          lastActive: otherProfile.lastActive || 'recently',
        };
      })
      .filter(Boolean);
  }, [connectionsMap, publicProfiles, chatMessagesMap, revealsMap, user.id, blockedIds]);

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

  return (
    <AppContext.Provider
      value={{
        user,
        isAuthenticated,
        authLoading,
        signInWithGoogle,
        adminSkip,
        logout,
        updateUser,
        saveOnboardingStep,
        finishOnboarding,
        discoverableProfiles,
        connectionsMap,
        pendingIncoming,
        sendConnectionRequest,
        acceptConnection,
        unmatchConnection,
        chats,
        sendMessage,
        addSparkMessage,
        setRevealConsent,
        blockedIds,
        blockUser,
        unblockUser,
        blockChat: blockUser,
        reports,
        submitReport,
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
