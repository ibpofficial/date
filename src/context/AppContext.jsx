import { createContext, useContext, useEffect, useState } from 'react';
import {
  onAuthStateChanged,
  signInWithPopup,
  signInWithRedirect,
  getRedirectResult,
  signOut,
} from 'firebase/auth';
import { get, ref, set } from 'firebase/database';
import { auth, googleProvider, db } from '../firebase';
import { INITIAL_USER } from '../data/demoData';

const AppContext = createContext(null);
const key = (uid) => `unblur:profile:${uid}`;

async function loadProfile(uid) {
  try {
    const local = localStorage.getItem(key(uid));
    if (local) return JSON.parse(local);
  } catch { /* storage unavailable */ }
  try {
    const snap = await Promise.race([get(ref(db, `users/${uid}`)), new Promise((res) => setTimeout(res, 4000))]);
    return snap?.val() || {};
  } catch {
    return {};
  }
}

export function AppProvider({ children }) {
  const [user, setUser] = useState(INITIAL_USER);
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [authLoading, setAuthLoading] = useState(true);
  const [chats, setChats] = useState([]);
  const [blockedIds, setBlockedIds] = useState([]);
  const [reports, setReports] = useState([]);

  useEffect(() => {
    if (!isAuthenticated || user.id === INITIAL_USER.id) return;
    const data = JSON.stringify(user);
    try { localStorage.setItem(key(user.id), data); } catch { /* full or blocked */ }
    try { set(ref(db, `users/${user.id}`), JSON.parse(data)).catch(() => {}); } catch { /* invalid key */ }
  }, [user, isAuthenticated]);

  useEffect(() => {
    if (!auth) {
      setAuthLoading(false);
      return;
    }
    getRedirectResult(auth).catch(() => {});
    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
      if (firebaseUser) {
        const saved = await loadProfile(firebaseUser.uid);
        setUser({
          ...INITIAL_USER,
          ...saved,
          id: firebaseUser.uid,
          name: saved.name || firebaseUser.displayName || '',
          email: firebaseUser.email || '',
          photoURL: firebaseUser.photoURL || '',
        });
        setIsAuthenticated(true);
      } else {
        setIsAuthenticated(false);
      }
      setAuthLoading(false);
    });
    return () => unsubscribe();
  }, []);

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
    setIsAuthenticated(false);
  };

  const updateUser = (updates) => {
    setUser((prev) => ({ ...prev, ...updates }));
  };

  const sendMessage = (chatId, text) => {
    const trimmed = text.trim();
    if (!trimmed) return;

    const now = new Date();
    const timestamp = now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

    setChats((prev) =>
      prev.map((chat) => {
        if (chat.id !== chatId) return chat;
        const nextSent = chat.messagesSent + 1;
        const nextProgress = Math.min(100, Math.round((nextSent / chat.messagesRequired) * 100));
        return {
          ...chat,
          messagesSent: nextSent,
          revealProgress: nextProgress,
          lastActive: 'Just now',
          unreadCount: 0,
          messages: [
            ...chat.messages,
            { id: `m-${Date.now()}`, sender: 'self', text: trimmed, timestamp },
          ],
        };
      })
    );
  };

  const addSparkMessage = (chatId, text) => {
    const now = new Date();
    const timestamp = now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    setChats((prev) =>
      prev.map((chat) =>
        chat.id === chatId
          ? {
              ...chat,
              messages: [
                ...chat.messages,
                { id: `spark-${Date.now()}`, sender: 'spark', text, timestamp },
              ],
            }
          : chat
      )
    );
  };

  const consentToReveal = (chatId) => {
    setChats((prev) =>
      prev.map((chat) => {
        if (chat.id !== chatId) return chat;
        const bothConsented = chat.matchConsentedReveal;
        return {
          ...chat,
          userConsentedReveal: true,
          isRevealed: bothConsented,
        };
      })
    );
  };

  const toggleLike = (chatId) => {
    setChats((prev) =>
      prev.map((chat) =>
        chat.id === chatId ? { ...chat, liked: !chat.liked } : chat
      )
    );
  };

  const blockChat = (chatId) => {
    setBlockedIds((prev) => [...prev, chatId]);
  };

  const submitReport = (report) => {
    setReports((prev) => [
      { id: `rep-${Date.now()}`, createdAt: 'Just now', ...report },
      ...prev,
    ]);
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
