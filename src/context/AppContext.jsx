import { createContext, useContext, useEffect, useMemo, useState } from 'react';
import {
  onAuthStateChanged,
  signInWithPopup,
  signInWithRedirect,
  getRedirectResult,
  signOut,
} from 'firebase/auth';
import { get, onValue, ref, set, update } from 'firebase/database';
import { auth, db, googleProvider } from '../firebase';
import { INITIAL_USER } from '../data/demoData';

const AppContext = createContext(null);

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
  const [chats, setChats] = useState([]);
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
          // Ignore DB read error on initial sign-in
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

  // Live subscription to publicProfiles when signed in
  useEffect(() => {
    if (!isAuthenticated || !db) {
      setPublicProfiles([]);
      return;
    }
    const profilesRef = ref(db, 'publicProfiles');
    const unsub = onValue(
      profilesRef,
      (snap) => {
        const val = snap.val() || {};
        const list = Object.entries(val).map(([uid, data]) => ({
          uid,
          id: uid,
          ...data,
        }));
        setPublicProfiles(list);
      },
      () => {
        setPublicProfiles([]);
      }
    );
    return () => unsub();
  }, [isAuthenticated]);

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
    setIsAuthenticated(false);
  };

  const updateUser = async (updates) => {
    setUser((prev) => ({ ...prev, ...updates }));
    if (db && auth?.currentUser) {
      try {
        await update(ref(db, `users/${auth.currentUser.uid}`), updates);
        if (updates.hiddenSections || updates.bio !== undefined || updates.city !== undefined || updates.pronouns !== undefined) {
          const publicPatch = {};
          if (updates.hiddenSections) publicPatch.hiddenSections = updates.hiddenSections;
          if (updates.bio !== undefined) publicPatch.bio = updates.bio;
          if (updates.city !== undefined) publicPatch.city = updates.city;
          if (updates.pronouns !== undefined) publicPatch.pronouns = updates.pronouns;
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

  // Bidirectional match filter: excludes self, blocked users, and checks gender + interestedIn + ageRange both ways
  const discoverableProfiles = useMemo(() => {
    const myAge = Number(user.age) || 25;
    const [myMinAge, myMaxAge] = user.preferences?.ageRange || [18, 99];

    return publicProfiles.filter((p) => {
      if (p.uid === user.id || blockedIds.includes(p.uid)) return false;
      if (!matchesGender(user.interestedIn, p.gender)) return false;
      if (!matchesGender(p.interestedIn, user.gender)) return false;

      const theirAge = Number(p.age) || 25;
      const [theirMinAge, theirMaxAge] = p.ageRange || [18, 99];
      if (theirAge < myMinAge || theirAge > myMaxAge) return false;
      if (myAge < theirMinAge || myAge > theirMaxAge) return false;

      return true;
    });
  }, [publicProfiles, user.id, user.age, user.gender, user.interestedIn, user.preferences?.ageRange, blockedIds]);

  const sendMessage = (chatId, text) => {
    const trimmed = text.trim();
    if (!trimmed) return;
    const timestamp = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    setChats((prev) =>
      prev.map((chat) =>
        chat.id === chatId
          ? {
              ...chat,
              messagesSent: (chat.messagesSent || 0) + 1,
              lastActive: 'Just now',
              messages: [...(chat.messages || []), { id: `m-${Date.now()}`, sender: 'self', text: trimmed, timestamp }],
            }
          : chat
      )
    );
  };

  const addSparkMessage = (chatId, text) => {
    const timestamp = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    setChats((prev) =>
      prev.map((chat) =>
        chat.id === chatId
          ? {
              ...chat,
              messages: [...(chat.messages || []), { id: `spark-${Date.now()}`, sender: 'spark', text, timestamp }],
            }
          : chat
      )
    );
  };

  const consentToReveal = (chatId) => {
    setChats((prev) =>
      prev.map((chat) =>
        chat.id === chatId
          ? { ...chat, userConsentedReveal: true, isRevealed: Boolean(chat.matchConsentedReveal) }
          : chat
      )
    );
  };

  const toggleLike = (chatId) => {
    setChats((prev) =>
      prev.map((chat) => (chat.id === chatId ? { ...chat, liked: !chat.liked } : chat))
    );
  };

  const blockChat = (chatId) => {
    setBlockedIds((prev) => [...prev, chatId]);
  };

  const submitReport = (report) => {
    setReports((prev) => [{ id: `rep-${Date.now()}`, createdAt: 'Just now', ...report }, ...prev]);
  };

  const visibleChats = chats.filter((c) => !blockedIds.includes(c.id));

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
        chats: visibleChats,
        sendMessage,
        addSparkMessage,
        toggleLike,
        consentToReveal,
        blockChat,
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
