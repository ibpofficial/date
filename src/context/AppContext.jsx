import { createContext, useContext, useEffect, useState } from 'react';
import {
  onAuthStateChanged,
  signInWithPopup,
  signInWithRedirect,
  getRedirectResult,
  signOut,
} from 'firebase/auth';
import { auth, googleProvider } from '../firebase';
import { INITIAL_CHATS, INITIAL_USER } from '../data/demoData';

const AppContext = createContext(null);

export function AppProvider({ children }) {
  const [user, setUser] = useState(INITIAL_USER);
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [authLoading, setAuthLoading] = useState(true);
  const [chats, setChats] = useState(INITIAL_CHATS);
  const [blockedIds, setBlockedIds] = useState([]);
  const [reports, setReports] = useState([]);

  useEffect(() => {
    if (!auth) {
      setAuthLoading(false);
      return;
    }
    getRedirectResult(auth).catch(() => {});
    const unsubscribe = onAuthStateChanged(auth, (firebaseUser) => {
      if (firebaseUser) {
        setUser((prev) => ({
          ...prev,
          id: firebaseUser.uid,
          name: prev.name || firebaseUser.displayName || '',
          email: firebaseUser.email || '',
          photoURL: firebaseUser.photoURL || '',
        }));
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
      const fbUser = result.user;
      setUser((prev) => ({
        ...prev,
        id: fbUser.uid,
        name: prev.name || fbUser.displayName || '',
        email: fbUser.email || '',
        photoURL: fbUser.photoURL || '',
      }));
      setIsAuthenticated(true);
      return fbUser;
    } catch (err) {
      if (err?.code === 'auth/popup-blocked' || err?.code === 'auth/operation-not-supported-in-this-environment') {
        await signInWithRedirect(auth, googleProvider);
        return null;
      }
      throw err;
    }
  };

  // Admin-only bypass for quick testing
  const adminSkip = () => {
    setUser((prev) => ({
      ...prev,
      name: prev.name || 'Admin',
      age: prev.age || 28,
      city: prev.city || 'Chicago, IL',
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

  const addNewMatch = () => {
    const id = `chat-${Math.floor(200 + Math.random() * 700)}`;
    const targetGender = user.interestedIn === 'Men' ? 'Man' : 'Woman';
    const newChat = {
      id,
      codename: `Amber #${id.split('-')[1]}`,
      realName: targetGender === 'Man' ? 'Soren Lindqvist' : 'Nora Vance',
      gender: targetGender,
      age: 28,
      city: user.city || 'Chicago, IL',
      occupation: 'Ceramicist',
      sharedInterests: ['Espresso', 'Architecture', 'Night Markets'],
      compatibilityNote: 'Matched on your shared appreciation for slow mornings and honest conversation.',
      revealProgress: 7,
      messagesRequired: 15,
      messagesSent: 1,
      userConsentedReveal: false,
      matchConsentedReveal: true,
      isRevealed: false,
      lastActive: 'Just now',
      unreadCount: 1,
      avatarInitials: targetGender === 'Man' ? 'SL' : 'NV',
      avatarTone: '#E26D5C',
      blurredImageUrl: INITIAL_CHATS[0].blurredImageUrl,
      promptAnswer: 'I throw stoneware bowls at 6 AM before the city wakes up.',
      messages: [
        {
          id: 'm-welcome',
          sender: 'match',
          text: 'Hi there. Your situational answers caught my eye. What is something small that always makes you trust someone?',
          timestamp: 'Just now',
        },
      ],
    };
    setChats((prev) => [newChat, ...prev]);
    return id;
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
        addNewMatch,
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
