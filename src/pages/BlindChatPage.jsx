import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import {
  ArrowLeft,
  ArrowDown,
  Lock,
  ShieldAlert,
  Send,
  Unlock,
  Sparkles,
  Clock,
  Eye,
  X,
  RefreshCw,
  Ban,
  Smile,
  Frown,
  Reply,
  Zap,
  Search,
  Timer,
  MoreVertical,
} from 'lucide-react';
import { get, ref } from 'firebase/database';
import { auth, db } from '../firebase';
import { useApp } from '../context/AppContext';
import { getSparkSuggestions } from '../services/geminiService';
import { screen } from '../utils/safetyDetector';
import {
  detectChatSituation,
  extractVisibleProfileChunks,
  findSharedHighlights,
} from '../utils/sparkRag';
import {
  ALL_EMOJIS,
  EMOJI_CATEGORIES,
  QUICK_SHORTCUT_EMOJIS,
  expandEmojiShortcuts,
  markChatRead,
  searchEmojiShortcuts,
} from '../data/chatEmojis';

function formatDayLabel(ts) {
  if (!ts) return '';
  const d = new Date(ts);
  const now = new Date();
  const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
  const startOfMsgDay = new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
  const diffDays = Math.round((startOfToday - startOfMsgDay) / 86_400_000);
  if (diffDays === 0) return 'Today';
  if (diffDays === 1) return 'Yesterday';
  return d.toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: now.getFullYear() !== d.getFullYear() ? 'numeric' : undefined });
}

function parseQuotedMessage(text) {
  if (typeof text !== 'string' || !text.startsWith('↩ "')) {
    return { quote: '', body: text };
  }
  const match = text.match(/^↩ "([^"\n]{1,140})"\n([\s\S]+)$/);
  if (!match) return { quote: '', body: text };
  return { quote: match[1], body: match[2] };
}

function BetterHeartIcon({ className = 'w-3.5 h-3.5', filled = true }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden="true"
      className={className}
    >
      <path
        d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z"
        fill={filled ? '#F43F5E' : 'none'}
        stroke={filled ? '#E11D48' : 'currentColor'}
        strokeWidth="1.75"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      {filled && (
        <path
          d="M7.2 6.4c-.9.35-1.6 1.15-1.8 2.1"
          stroke="#FFE4E6"
          strokeWidth="1.5"
          strokeLinecap="round"
        />
      )}
    </svg>
  );
}

const DISAPPEAR_OPTIONS = [
  { label: 'Off', ms: 0 },
  { label: '1m', ms: 60_000 },
  { label: '1h', ms: 3_600_000 },
  { label: '24h', ms: 86_400_000 },
  { label: '7d', ms: 604_800_000 },
];

function formatRemainingShort(ms) {
  if (ms <= 0) return '0s';
  const sec = Math.ceil(ms / 1000);
  if (sec < 60) return `${sec}s`;
  const min = Math.ceil(sec / 60);
  if (min < 60) return `${min}m`;
  const hr = Math.ceil(min / 60);
  if (hr < 24) return `${hr}h`;
  return `${Math.ceil(hr / 24)}d`;
}

function isScreenshotShortcut(e) {
  const key = String(e.key || '').toLowerCase();
  if (e.key === 'PrintScreen') return true;
  if ((e.ctrlKey || e.metaKey) && (key === 's' || key === 'p')) return true;
  if (e.metaKey && e.shiftKey && ['3', '4', '5', 's'].includes(key)) return true;
  return false;
}

const REACTION_OPTIONS = [
  { key: 'heart', label: 'Heart' },
  { key: 'smile', label: 'Smile' },
  { key: 'sad', label: 'Sad' },
];

const SPARK_TOPIC_OPTIONS = [
  'Faith & Life Purpose',
  'Travel & Adventure',
  'Childhood & Dreams',
  'Music & Late-Night Talks',
];

export default function BlindChatPage() {
  const { id } = useParams();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const {
    user,
    chats,
    sendMessage,
    reactToMessage,
    reportScreenshotAttempt,
    setDisappearingMessages,
    setSparkConsent,
    blockUser,
    submitReport,
    requestImageAccess,
    grantImageAccess,
    revokeImageAccess,
  } = useApp();
  const [draft, setDraft] = useState(() => searchParams.get('draft') || '');
  const [sendError, setSendError] = useState('');
  const [helplineBanner, setHelplineBanner] = useState('');
  const [sending, setSending] = useState(false);
  const [pendingWarn, setPendingWarn] = useState(null);
  const [revealedWarnedIds, setRevealedWarnedIds] = useState({});
  const [showReportModal, setShowReportModal] = useState(false);
  const [reportReason, setReportReason] = useState('Harassment or disrespectful language');
  const [reportDetails, setReportDetails] = useState('');
  const [includeEvidence, setIncludeEvidence] = useState(true);
  const [alsoBlockOnReport, setAlsoBlockOnReport] = useState(true);
  const [submittingReport, setSubmittingReport] = useState(false);
  const [showTopicPicker, setShowTopicPicker] = useState(false);
  const [sparkChips, setSparkChips] = useState([]);
  const [sparkLoading, setSparkLoading] = useState(false);
  const [nowMs, setNowMs] = useState(() => Date.now());
  const [showTimedImage, setShowTimedImage] = useState(false);
  const [grantedImageUrls, setGrantedImageUrls] = useState([]);
  const [grantedImageIdx, setGrantedImageIdx] = useState(0);
  const [grantedImageError, setGrantedImageError] = useState('');
  const [shieldBlurred, setShieldBlurred] = useState(false);
  const [showEmojiPicker, setShowEmojiPicker] = useState(false);
  const [emojiCategory, setEmojiCategory] = useState('smileys');
  const [emojiSearch, setEmojiSearch] = useState('');
  const [instantEmojiSend, setInstantEmojiSend] = useState(false);
  const [replyingTo, setReplyingTo] = useState(null);
  const [showScrollBottom, setShowScrollBottom] = useState(false);
  const [grantPreset, setGrantPreset] = useState('5');
  const [customGrantMins, setCustomGrantMins] = useState('10');
  const [heartBurst, setHeartBurst] = useState({ msgId: null, key: 0 });
  const [showMoreMenu, setShowMoreMenu] = useState(false);
  const [screenshotWarningPopup, setScreenshotWarningPopup] = useState(null);
  const [optimisticReactions, setOptimisticReactions] = useState({});
  const [activeReactionMsgId, setActiveReactionMsgId] = useState(null);
  const [swipeState, setSwipeState] = useState({ msgId: null, offsetX: 0 });
  const touchGestureRef = useRef({
    msgId: null,
    startX: 0,
    startY: 0,
    timerId: null,
    swiping: false,
  });
  const moreMenuRef = useRef(null);
  const messagesContainerRef = useRef(null);
  const messagesEndRef = useRef(null);
  const inputRef = useRef(null);
  const screenshotAlertSentRef = useRef(false);
  const seenScreenshotAlertsRef = useRef(new Set());
  const mountedAtRef = useRef(0);

  const chat = chats.find((c) => c.id === id);

  useEffect(() => {
    const t = setInterval(() => setNowMs(Date.now()), 1000);
    return () => clearInterval(t);
  }, []);

  // Show an instant popup when the other user triggers a screenshot alert
  useEffect(() => {
    if (!mountedAtRef.current) mountedAtRef.current = Date.now();
    if (!chat?.messages?.length) return;
    for (const m of chat.messages) {
      if (
        m.sender === 'system' &&
        m.systemType === 'screenshot_alert' &&
        m.actorUid !== user.id &&
        !seenScreenshotAlertsRef.current.has(m.id)
      ) {
        seenScreenshotAlertsRef.current.add(m.id);
        const isFresh = Number(m.createdAt || 0) >= mountedAtRef.current - 120_000;
        if (isFresh) {
          setScreenshotWarningPopup({ id: m.id, text: m.text });
        }
      }
    }
  }, [chat?.messages, user.id]);

  useEffect(() => {
    if (!showMoreMenu) return undefined;
    const onPointerDown = (e) => {
      if (moreMenuRef.current && !moreMenuRef.current.contains(e.target)) {
        setShowMoreMenu(false);
      }
    };
    const onKeyDown = (e) => {
      if (e.key === 'Escape') setShowMoreMenu(false);
    };
    document.addEventListener('mousedown', onPointerDown);
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('mousedown', onPointerDown);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [showMoreMenu]);

  // Detect screenshot attempts in DMs and on private images; alert the other user on first attempt
  useEffect(() => {
    if (!chat?.pairKey) return undefined;
    const notifyOnce = (source) => {
      if (screenshotAlertSentRef.current) return;
      screenshotAlertSentRef.current = true;
      reportScreenshotAttempt(chat.pairKey, source);
    };

    const onKeyDown = (e) => {
      if (isScreenshotShortcut(e)) {
        e.preventDefault();
        if (showTimedImage) setShieldBlurred(true);
        notifyOnce(showTimedImage ? 'image' : 'dm');
      }
    };
    const onKeyUp = (e) => {
      if (e.key === 'PrintScreen') {
        if (showTimedImage) setShieldBlurred(true);
        notifyOnce(showTimedImage ? 'image' : 'dm');
      }
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);

    if (!showTimedImage) {
      setShieldBlurred(false);
      return () => {
        window.removeEventListener('keydown', onKeyDown);
        window.removeEventListener('keyup', onKeyUp);
      };
    }

    const onBlur = () => {
      setShieldBlurred(true);
      notifyOnce('image');
    };
    const onFocus = () => setShieldBlurred(false);
    const onVis = () => {
      if (document.hidden) {
        setShieldBlurred(true);
        notifyOnce('image');
      }
    };

    window.addEventListener('blur', onBlur);
    window.addEventListener('focus', onFocus);
    document.addEventListener('visibilitychange', onVis);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', onBlur);
      window.removeEventListener('focus', onFocus);
      document.removeEventListener('visibilitychange', onVis);
    };
  }, [showTimedImage, chat?.pairKey, reportScreenshotAttempt]);

  // Individual Spark: user can turn on Spark anytime for themselves without waiting for the other person
  useEffect(() => {
    if (!chat?.userConsentedSpark) {
      setSparkChips([]);
      return;
    }

    const situation = detectChatSituation(chat.messages);
    if (situation === 'active' && chat.messages.length > 0) {
      return;
    }

    let cancelled = false;
    const lastMsgId = chat.messages[chat.messages.length - 1]?.id || 'empty';
    const cacheKey = `${chat.pairKey}:${situation}:${lastMsgId}`;
    const sharedHighlights = findSharedHighlights(user, chat.otherProfile);
    const visibleContext = extractVisibleProfileChunks(chat.otherProfile).join(' | ');

    setSparkLoading(true);
    getSparkSuggestions({
      cacheKey,
      sharedHighlights,
      visibleContext,
      recentMessages: chat.messages,
      situation,
      matchName: chat.codename,
    }).then((chips) => {
      if (!cancelled) {
        setSparkChips(chips);
        setSparkLoading(false);
      }
    });

    return () => {
      cancelled = true;
    };
  }, [chat?.userConsentedSpark, chat?.pairKey, chat?.messages?.length, chat?.otherProfile, chat?.codename, user]);

  // Mark chat as read & auto-scroll to newest message
  useEffect(() => {
    if (!chat?.pairKey) return;
    markChatRead(chat.pairKey, Date.now());
  }, [chat?.pairKey, chat?.messages?.length]);

  useEffect(() => {
    if (!showScrollBottom) {
      messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [chat?.messages?.length, showScrollBottom]);

  // Live :shortcode autocomplete matches
  const colonMatch = useMemo(() => {
    const m = draft.match(/(?:^|\s):([a-z0-9_]{1,20})$/i);
    if (!m) return null;
    const items = searchEmojiShortcuts(m[1], 7);
    return items.length > 0 ? { query: m[1], items } : null;
  }, [draft]);

  const filteredPickerEmojis = useMemo(() => {
    const q = emojiSearch.trim().toLowerCase();
    if (q) {
      return ALL_EMOJIS.filter(
        (item) =>
          item.code.toLowerCase().includes(q) ||
          (item.keywords || '').toLowerCase().includes(q) ||
          item.char.includes(q)
      );
    }
    return EMOJI_CATEGORIES.find((c) => c.id === emojiCategory)?.items || [];
  }, [emojiCategory, emojiSearch]);

  if (!chat) {
    return (
      <div className="min-h-screen bg-[#F8FAFC] text-[#0F172A] flex flex-col items-center justify-center p-6 space-y-4">
        <h1 className="font-display text-3xl font-semibold">Conversation not found</h1>
        <Link to="/dms" className="text-sm font-medium text-[#1D4ED8] underline">
          Return to DMs
        </Link>
      </div>
    );
  }

  const LOCAL_BLOCK_MESSAGES = {
    number: 'Sharing phone numbers is not permitted for your safety.',
    link: 'Sharing external links or email addresses is not permitted.',
    threat: 'Threatening language is not allowed.',
    blackmail: 'Blackmail or sharing private media threats are not allowed.',
    sexual: 'Explicit sexual content or requests are not allowed.',
    money: 'Asking for money, UPI, or OTPs is not allowed.',
    abuse: 'Abusive language is not allowed. Please keep conversations respectful.',
  };

  const sendRawText = async (rawText, { clearDraft = false } = {}) => {
    setSendError('');
    setPendingWarn(null);
    const expanded = expandEmojiShortcuts(rawText).trim();
    if (!expanded || sending) return;

    const finalBody =
      clearDraft && replyingTo
        ? `↩ "${String(replyingTo.text || '').replace(/\s+/g, ' ').slice(0, 80)}"\n${expanded}`
        : expanded;

    if (finalBody.length > 1000) {
      setSendError('Message is too long (max 1000 characters).');
      return;
    }

    const local = screen(finalBody);
    if (local.category === 'selfharm') {
      setHelplineBanner('14416');
    }
    if (local.action === 'block') {
      setSendError(LOCAL_BLOCK_MESSAGES[local.category] || 'This message cannot be sent.');
      return;
    }

    setSending(true);
    try {
      const res = await sendMessage(chat.pairKey, finalBody);
      if (res?.helpline) {
        setHelplineBanner(res.helpline);
      }
      if (res?.result === 'warn') {
        setPendingWarn({
          text: finalBody,
          gentlerRewrite: res.gentlerRewrite || '',
          prompt: res.prompt || 'This might make them uncomfortable. Want to say it differently?',
        });
      } else {
        if (clearDraft) {
          setDraft('');
          setReplyingTo(null);
        }
        setShowScrollBottom(false);
        setTimeout(() => messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' }), 40);
      }
    } catch (err) {
      if (err?.helpline) {
        setHelplineBanner(err.helpline);
      }
      setSendError(err?.message || 'Message blocked by safety rules.');
    } finally {
      setSending(false);
    }
  };

  const handleSend = async (e) => {
    e.preventDefault();
    await sendRawText(draft, { clearDraft: true });
  };

  const insertEmojiIntoDraft = (emojiChar) => {
    const el = inputRef.current;
    if (el && typeof el.selectionStart === 'number') {
      const start = el.selectionStart;
      const end = el.selectionEnd;
      const next = draft.slice(0, start) + emojiChar + draft.slice(end);
      setDraft(next);
      requestAnimationFrame(() => {
        el.focus();
        const pos = start + emojiChar.length;
        el.setSelectionRange(pos, pos);
      });
    } else {
      setDraft((prev) => prev + emojiChar);
      inputRef.current?.focus();
    }
  };

  const applyColonShortcut = (emojiChar) => {
    setDraft((prev) => prev.replace(/:([a-z0-9_]{1,20})$/i, `${emojiChar} `));
    inputRef.current?.focus();
  };

  const handleQuickEmojiClick = async (emojiChar) => {
    if (instantEmojiSend) {
      await sendRawText(emojiChar, { clearDraft: false });
    } else {
      insertEmojiIntoDraft(emojiChar);
    }
  };

  const handleMessagesScroll = () => {
    const el = messagesContainerRef.current;
    if (!el) return;
    const distanceFromBottom = el.scrollHeight - el.scrollTop - el.clientHeight;
    setShowScrollBottom(distanceFromBottom > 140);
  };

  const handleReact = async (msg, reactionKey) => {
    const hasOpt = Object.prototype.hasOwnProperty.call(optimisticReactions, msg.id);
    const currentMine = hasOpt
      ? optimisticReactions[msg.id]
      : msg.reactions?.[user.id] || null;
    const nextVal = currentMine === reactionKey ? null : reactionKey;
    setOptimisticReactions((prev) => ({ ...prev, [msg.id]: nextVal }));
    setActiveReactionMsgId(null);

    if (nextVal === 'heart') {
      setHeartBurst({ msgId: msg.id, key: Date.now() });
    }
    try {
      await reactToMessage(chat.pairKey, msg.id, reactionKey);
    } catch (err) {
      setOptimisticReactions((prev) => {
        const copy = { ...prev };
        delete copy[msg.id];
        return copy;
      });
      setSendError(err?.message || 'Could not update reaction.');
    }
  };

  const handleConfirmSendAnyway = async () => {
    if (!pendingWarn || sending) return;
    setSending(true);
    setSendError('');
    try {
      await sendMessage(chat.pairKey, pendingWarn.text, { confirmWarn: true });
      setPendingWarn(null);
      setDraft('');
    } catch (err) {
      setSendError(err?.message || 'Message could not be sent.');
    } finally {
      setSending(false);
    }
  };

  const handlePickTopic = async (topic) => {
    if (!chat.userConsentedSpark || sparkLoading) return;
    setShowTopicPicker(false);
    setSparkLoading(true);
    const sharedHighlights = findSharedHighlights(user, chat.otherProfile);
    const visibleContext = extractVisibleProfileChunks(chat.otherProfile).join(' | ');
    const chips = await getSparkSuggestions({
      cacheKey: `${chat.pairKey}:topic:${topic}`,
      sharedHighlights,
      visibleContext,
      recentMessages: chat.messages,
      situation: 'topic',
      topic,
      matchName: chat.codename,
      forceFresh: true,
    });
    setSparkChips(chips);
    setSparkLoading(false);
  };

  const handleRefreshSpark = async () => {
    if (!chat.userConsentedSpark || sparkLoading) return;
    setSparkLoading(true);
    const situation = detectChatSituation(chat.messages);
    const sharedHighlights = findSharedHighlights(user, chat.otherProfile);
    const visibleContext = extractVisibleProfileChunks(chat.otherProfile).join(' | ');
    const chips = await getSparkSuggestions({
      cacheKey: `${chat.pairKey}:fresh:${Date.now()}`,
      sharedHighlights,
      visibleContext,
      recentMessages: chat.messages,
      situation,
      matchName: chat.codename,
      forceFresh: true,
    });
    setSparkChips(chips);
    setSparkLoading(false);
  };

  const handleOneTapBlock = async () => {
    await blockUser(chat.otherUid);
    navigate('/dms');
  };

  const handleSubmitChatReport = async (e) => {
    e.preventDefault();
    if (submittingReport) return;
    setSubmittingReport(true);
    try {
      await submitReport({
        pairKey: chat.pairKey,
        reportedUid: chat.otherUid,
        reason: reportReason,
        details: reportDetails,
        includeEvidence,
      });
      if (alsoBlockOnReport) {
        await blockUser(chat.otherUid);
        navigate('/dms');
        return;
      }
      setShowReportModal(false);
      setReportDetails('');
    } finally {
      setSubmittingReport(false);
    }
  };

  return (
    <div className="h-[100dvh] w-full flex flex-col bg-[#F8FAFC] text-[#0F172A]">
      <header className="px-4 sm:px-6 h-16 border-b border-[#E2E8F0] bg-white flex items-center justify-between gap-2 flex-shrink-0">
        <div className="flex items-center gap-3 min-w-0">
          <Link
            to="/dms"
            aria-label="Back to DMs"
            className="p-2 rounded-full hover:bg-[#F1F5F9] text-[#475569] hover:text-[#0F172A] min-w-[44px] min-h-[44px] flex items-center justify-center flex-shrink-0"
          >
            <ArrowLeft className="w-5 h-5" aria-hidden="true" />
          </Link>
          <Link to={`/profile/${chat.otherUid}`} className="min-w-0 hover:opacity-80 transition-opacity">
            <h1 className="font-display text-xl sm:text-2xl font-semibold text-[#0F172A] truncate underline-offset-2 hover:underline">
              {chat.codename}{chat.age ? `, ${chat.age}` : ''}
            </h1>
            <p className="text-xs text-[#64748B] truncate">{chat.city || 'Nearby'} · Tap to view profile</p>
          </Link>
        </div>

        <div className="flex items-center gap-1.5 flex-shrink-0">
          <button
            type="button"
            onClick={() => setSparkConsent(chat.pairKey, !chat.userConsentedSpark)}
            className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-full text-xs font-semibold min-h-[40px] transition-colors ${
              chat.userConsentedSpark
                ? 'bg-[#DBEAFE] text-[#1D4ED8]'
                : 'bg-[#F1F5F9] text-[#475569]'
            }`}
          >
            <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
            <span className="hidden sm:inline">
              {chat.userConsentedSpark ? 'Spark On' : 'Spark Off'}
            </span>
          </button>

          {chat.userConsentedSpark && (
            <button
              type="button"
              onClick={() => setShowTopicPicker((v) => !v)}
              className="px-3 py-2 rounded-full border border-[#E2E8F0] bg-white hover:bg-[#F8FAFC] text-xs font-medium text-[#0F172A] min-h-[40px]"
            >
              Topics
            </button>
          )}

          <div className="relative" ref={moreMenuRef}>
            <button
              type="button"
              onClick={() => setShowMoreMenu((v) => !v)}
              aria-label="Conversation options"
              aria-expanded={showMoreMenu}
              title="Reveal, Disappearing messages, Block, or Report"
              className="relative p-2 rounded-full border border-[#E2E8F0] bg-white hover:bg-[#F1F5F9] text-[#475569] hover:text-[#0F172A] min-w-[40px] min-h-[40px] flex items-center justify-center transition-colors"
            >
              <MoreVertical className="w-4 h-4" aria-hidden="true" />
              {chat.disappearAfterMs > 0 && (
                <span
                  aria-label="Disappearing messages active"
                  className="absolute -top-0.5 -right-0.5 w-2.5 h-2.5 rounded-full bg-amber-500 border-2 border-white"
                />
              )}
            </button>

            {showMoreMenu && (
              <div
                role="menu"
                className="absolute right-0 mt-2 w-56 rounded-2xl bg-white border border-[#E2E8F0] shadow-xl py-1.5 z-40"
              >
                <Link
                  to={`/reveal/${chat.id}`}
                  role="menuitem"
                  onClick={() => setShowMoreMenu(false)}
                  className={`flex items-center gap-2.5 px-3.5 py-2.5 text-xs font-medium hover:bg-[#F8FAFC] ${
                    chat.isRevealed ? 'text-[#166534]' : 'text-[#0F172A]'
                  }`}
                >
                  {chat.isRevealed ? <Unlock className="w-4 h-4" aria-hidden="true" /> : <Lock className="w-4 h-4" aria-hidden="true" />}
                  <span>{chat.isRevealed ? 'Revealed' : 'Reveal'}</span>
                </Link>

                <div className="my-1 border-t border-[#E2E8F0] px-3.5 py-2 space-y-1.5">
                  <div className="flex items-center gap-1.5 text-[11px] font-semibold text-[#475569]">
                    <Timer className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Disappearing messages</span>
                  </div>
                  <div className="flex flex-wrap gap-1">
                    {DISAPPEAR_OPTIONS.map((opt) => {
                      const active = Number(chat.disappearAfterMs || 0) === opt.ms;
                      return (
                        <button
                          key={opt.ms}
                          type="button"
                          onClick={() => {
                            setDisappearingMessages(chat.pairKey, opt.ms).catch(() => {});
                            setShowMoreMenu(false);
                          }}
                          className={`px-2 py-1 rounded-full text-[11px] font-semibold transition-colors ${
                            active
                              ? 'bg-[#0F172A] text-white'
                              : 'bg-[#F1F5F9] text-[#475569] hover:text-[#0F172A]'
                          }`}
                        >
                          {opt.label}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="my-1 border-t border-[#E2E8F0]" />

                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    setShowMoreMenu(false);
                    handleOneTapBlock();
                  }}
                  className="w-full flex items-center gap-2.5 px-3.5 py-2.5 text-xs font-medium text-red-600 hover:bg-red-50 text-left"
                >
                  <Ban className="w-4 h-4" aria-hidden="true" />
                  <span>Block</span>
                </button>
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    setShowMoreMenu(false);
                    setShowReportModal(true);
                  }}
                  className="w-full flex items-center gap-2.5 px-3.5 py-2.5 text-xs font-medium text-amber-700 hover:bg-amber-50 text-left"
                >
                  <ShieldAlert className="w-4 h-4" aria-hidden="true" />
                  <span>Report</span>
                </button>
              </div>
            )}
          </div>
        </div>
      </header>

      {screenshotWarningPopup && (
        <div role="alertdialog" aria-modal="true" className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-sm w-full p-6 space-y-4 shadow-2xl border border-red-200">
            <div className="flex items-start gap-3">
              <div className="w-10 h-10 rounded-full bg-red-50 text-red-600 flex items-center justify-center flex-shrink-0">
                <ShieldAlert className="w-5 h-5" aria-hidden="true" />
              </div>
              <div className="space-y-1">
                <h2 className="font-display text-lg font-semibold text-[#0F172A]">Screenshot Attempt Detected</h2>
                <p className="text-xs text-[#475569] leading-relaxed">{screenshotWarningPopup.text}</p>
              </div>
            </div>
            <div className="flex flex-wrap justify-end gap-2 pt-1">
              {chat.imageAccess?.myGrantToOther && Number(chat.imageAccess.myGrantToOther.expiresAt) > nowMs && (
                <button
                  type="button"
                  onClick={() => {
                    revokeImageAccess(chat.pairKey);
                    setScreenshotWarningPopup(null);
                  }}
                  className="px-3.5 py-2 rounded-full bg-red-600 hover:bg-red-700 text-white text-xs font-semibold"
                >
                  Revoke Photo Access
                </button>
              )}
              <button
                type="button"
                onClick={() => {
                  setScreenshotWarningPopup(null);
                  setShowReportModal(true);
                }}
                className="px-3.5 py-2 rounded-full border border-[#E2E8F0] text-xs font-medium text-[#475569] hover:bg-[#F8FAFC]"
              >
                Report
              </button>
              <button
                type="button"
                onClick={() => setScreenshotWarningPopup(null)}
                className="px-4 py-2 rounded-full bg-[#0F172A] hover:bg-[#1E293B] text-white text-xs font-semibold"
              >
                Got it
              </button>
            </div>
          </div>
        </div>
      )}

      {showReportModal && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4">
          <form onSubmit={handleSubmitChatReport} className="bg-white rounded-2xl max-w-md w-full p-6 space-y-4 shadow-2xl">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-xl font-semibold text-[#0F172A]">Report {chat.codename}</h2>
              <button
                type="button"
                onClick={() => setShowReportModal(false)}
                aria-label="Close report modal"
                className="p-1.5 rounded-full hover:bg-slate-100"
              >
                <X className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>
            <div className="space-y-1.5">
              <label htmlFor="chat-rep-reason" className="block text-xs font-semibold text-[#475569]">Reason</label>
              <select
                id="chat-rep-reason"
                value={reportReason}
                onChange={(e) => setReportReason(e.target.value)}
                className="w-full px-3 py-2 rounded-lg bg-[#F8FAFC] border border-[#E2E8F0] text-sm"
              >
                <option>Harassment or disrespectful language</option>
                <option>Pressuring for photos, number, or meeting</option>
                <option>Spam, money request, or scam</option>
                <option>Threats or unsafe behavior</option>
                <option>Suspected fake profile</option>
              </select>
            </div>
            <div className="space-y-1.5">
              <label htmlFor="chat-rep-details" className="block text-xs font-semibold text-[#475569]">Details (optional)</label>
              <textarea
                id="chat-rep-details"
                rows={3}
                value={reportDetails}
                onChange={(e) => setReportDetails(e.target.value)}
                placeholder="Tell our safety team what happened..."
                className="w-full px-3 py-2 rounded-lg bg-[#F8FAFC] border border-[#E2E8F0] text-sm"
              />
            </div>
            <label className="flex items-start gap-2.5 text-xs text-[#475569] cursor-pointer">
              <input
                type="checkbox"
                checked={includeEvidence}
                onChange={(e) => setIncludeEvidence(e.target.checked)}
                className="mt-0.5 w-4 h-4 accent-[#0F172A]"
              />
              <span>Save the last 20 messages as safety evidence (kept even if they delete their account).</span>
            </label>
            <label className="flex items-center gap-2.5 text-xs text-[#475569] cursor-pointer">
              <input
                type="checkbox"
                checked={alsoBlockOnReport}
                onChange={(e) => setAlsoBlockOnReport(e.target.checked)}
                className="w-4 h-4 accent-[#0F172A]"
              />
              <span>Also block {chat.codename} and end this chat</span>
            </label>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setShowReportModal(false)}
                className="px-4 py-2 rounded-full border border-[#E2E8F0] text-xs font-medium text-[#475569]"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={submittingReport}
                className="px-5 py-2 rounded-full bg-red-600 hover:bg-red-700 text-white text-xs font-semibold disabled:opacity-60"
              >
                {submittingReport ? 'Submitting...' : 'Submit Report'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Timed Private Image Access Bar (only visible between these 2 users) */}
      {(() => {
        const imgAcc = chat.imageAccess || {};
        const otherGrant = imgAcc.otherGrantToMe;
        const otherGrantActive =
          otherGrant && otherGrant.granteeUid === user.id && otherGrant.expiresAt > nowMs;
        const otherRemainingSec = otherGrantActive
          ? Math.max(0, Math.floor((otherGrant.expiresAt - nowMs) / 1000))
          : 0;
        const myGrant = imgAcc.myGrantToOther;
        const myGrantActive = myGrant && myGrant.expiresAt > nowMs;
        const myRemainingMin = myGrantActive
          ? Math.max(1, Math.ceil((myGrant.expiresAt - nowMs) / 60000))
          : 0;

        const handleOpenGrantedImage = async () => {
          if (!otherGrantActive) return;
          setShieldBlurred(false);
          setGrantedImageError('');
          let resolvedPhotoIds = Array.isArray(chat.photoIds) ? chat.photoIds.filter(Boolean) : [];

          if (resolvedPhotoIds.length === 0 && db) {
            const snap = await get(ref(db, `blurredPhotos/${chat.otherUid}`)).catch(() => null);
            if (snap?.exists()) {
              resolvedPhotoIds = Object.keys(snap.val() || {});
            }
          }

          let urls = [];
          let errMsg = '';
          if (resolvedPhotoIds.length && auth?.currentUser) {
            try {
              const token = await auth.currentUser.getIdToken();
              const res = await fetch('/api/photos/reveal', {
                method: 'POST',
                headers: {
                  'Content-Type': 'application/json',
                  Authorization: `Bearer ${token}`,
                },
                body: JSON.stringify({ targetUid: chat.otherUid, photoIds: resolvedPhotoIds }),
              });
              const data = await res.json().catch(() => ({}));
              if (res.ok && Array.isArray(data?.signedUrls)) {
                urls = data.signedUrls.filter(Boolean);
              } else {
                errMsg = data?.error || 'Could not load private photos.';
              }
            } catch {
              errMsg = 'Could not load private photos. Please try again.';
            }
          }

          setGrantedImageUrls(urls);
          setGrantedImageIdx(0);
          setGrantedImageError(errMsg);
          setShowTimedImage(true);
        };

        return (
          <div className="px-4 sm:px-6 py-1.5 bg-[#F8FAFC] border-b border-[#E2E8F0] flex-shrink-0">
            <div className="max-w-4xl mx-auto flex flex-wrap items-center justify-between gap-2 text-[11px]">
              <div className="flex flex-wrap items-center gap-1.5">
                {otherGrantActive ? (
                  <button
                    type="button"
                    onClick={handleOpenGrantedImage}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-emerald-600 hover:bg-emerald-700 text-white font-semibold"
                  >
                    <Eye className="w-3 h-3" aria-hidden="true" />
                    <span>
                      Private Photo ({Math.floor(otherRemainingSec / 60)}m {otherRemainingSec % 60}s)
                    </span>
                  </button>
                ) : imgAcc.iRequested ? (
                  <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-white border border-[#E2E8F0] text-[#475569] font-medium">
                    <Clock className="w-3 h-3" aria-hidden="true" />
                    Photo requested
                  </span>
                ) : (
                  <button
                    type="button"
                    onClick={() => requestImageAccess(chat.pairKey)}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-white border border-[#E2E8F0] hover:bg-[#F1F5F9] text-[#0F172A] font-medium"
                  >
                    <Lock className="w-3 h-3" aria-hidden="true" />
                    <span>Request Photo</span>
                  </button>
                )}

                {myGrantActive && (
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#DBEAFE] text-[#1D4ED8] font-medium">
                    <span>Sharing ({myRemainingMin}m)</span>
                    <button
                      type="button"
                      onClick={() => revokeImageAccess(chat.pairKey)}
                      className="underline font-semibold"
                    >
                      Revoke
                    </button>
                  </span>
                )}
              </div>

              {imgAcc.otherRequested && (
                <div className="flex items-center gap-1.5">
                  <span className="font-medium text-[#475569] hidden sm:inline">Photo request:</span>
                  <select
                    aria-label="Choose image access duration"
                    value={grantPreset}
                    onChange={(e) => setGrantPreset(e.target.value)}
                    className="px-2 py-1 rounded-full bg-white border border-[#E2E8F0] text-[#0F172A] font-medium"
                  >
                    <option value="5">5m</option>
                    <option value="15">15m</option>
                    <option value="60">1h</option>
                    <option value="1440">24h</option>
                    <option value="custom">Custom</option>
                  </select>
                  {grantPreset === 'custom' && (
                    <div className="flex items-center gap-1">
                      <input
                        type="number"
                        min={1}
                        max={1440}
                        aria-label="Custom minutes"
                        value={customGrantMins}
                        onChange={(e) => setCustomGrantMins(e.target.value)}
                        className="w-14 px-2 py-1 rounded-full bg-white border border-[#E2E8F0] text-[#0F172A] text-center font-medium"
                      />
                      <span className="text-[#64748B]">m</span>
                    </div>
                  )}
                  <button
                    type="button"
                    onClick={() => {
                      const rawMins = grantPreset === 'custom' ? Number(customGrantMins) : Number(grantPreset);
                      const mins = Number.isFinite(rawMins) ? Math.min(1440, Math.max(1, Math.round(rawMins))) : 5;
                      grantImageAccess(chat.pairKey, chat.otherUid, mins);
                    }}
                    className="px-2.5 py-1 rounded-full bg-[#0F172A] hover:bg-[#1E293B] text-white font-semibold"
                  >
                    Allow
                  </button>
                </div>
              )}
            </div>

            {showTimedImage && otherGrantActive && (
              <div className="fixed inset-0 z-50 bg-slate-950/75 backdrop-blur-sm flex items-center justify-center p-6">
                <div className="bg-white rounded-2xl max-w-sm w-full p-5 space-y-4 text-center shadow-2xl">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-emerald-700 bg-emerald-50 px-2.5 py-1 rounded-full">
                      Private · Expires in {Math.floor(otherRemainingSec / 60)}m {otherRemainingSec % 60}s
                    </span>
                    <button
                      type="button"
                      onClick={() => setShowTimedImage(false)}
                      aria-label="Close"
                      className="p-1.5 rounded-full hover:bg-slate-100"
                    >
                      <X className="w-4 h-4" aria-hidden="true" />
                    </button>
                  </div>
                  {grantedImageUrls.length > 0 ? (
                    <div className="space-y-2.5">
                      <div
                        className="relative overflow-hidden rounded-xl border border-[#E2E8F0] select-none"
                        onContextMenu={(e) => e.preventDefault()}
                      >
                        <img
                          src={grantedImageUrls[grantedImageIdx] || grantedImageUrls[0]}
                          alt={`${chat.codename} private photo ${grantedImageIdx + 1}`}
                          draggable={false}
                          className={`w-full h-72 object-cover transition-all duration-150 ${
                            shieldBlurred ? 'blur-2xl scale-105' : ''
                          }`}
                          style={{ WebkitTouchCallout: 'none', userSelect: 'none' }}
                        />
                        <div
                          aria-hidden="true"
                          className="pointer-events-none absolute inset-0 flex items-center justify-center -rotate-12 opacity-25 text-white text-xs font-bold tracking-widest drop-shadow"
                        >
                          {user.name || 'unblur'} · PRIVATE
                        </div>
                        {shieldBlurred && (
                          <div
                            onClick={() => setShieldBlurred(false)}
                            className="absolute inset-0 bg-slate-950/75 text-white flex flex-col items-center justify-center gap-1 cursor-pointer p-4"
                          >
                            <Lock className="w-6 h-6" aria-hidden="true" />
                            <span className="text-xs font-semibold">Privacy Shield Active</span>
                            <span className="text-[11px] text-slate-300">Tap to resume viewing</span>
                          </div>
                        )}
                      </div>
                      {grantedImageUrls.length > 1 && (
                        <div className="flex items-center justify-center gap-2">
                          {grantedImageUrls.map((_, idx) => (
                            <button
                              key={idx}
                              type="button"
                              onClick={() => setGrantedImageIdx(idx)}
                              className={`px-2.5 py-1 rounded-full text-[11px] font-semibold transition-colors ${
                                grantedImageIdx === idx
                                  ? 'bg-[#0F172A] text-white'
                                  : 'bg-[#F1F5F9] text-[#475569] hover:text-[#0F172A]'
                              }`}
                            >
                              Photo {idx + 1}
                            </button>
                          ))}
                        </div>
                      )}
                    </div>
                  ) : (
                    <p className="text-sm text-[#64748B] py-12">
                      {grantedImageError || `No private image uploaded by ${chat.codename} yet.`}
                    </p>
                  )}
                  <p className="text-[11px] text-[#64748B]">
                    Only you can view this image during the allowed time window.
                  </p>
                </div>
              </div>
            )}
          </div>
        );
      })()}

      <div
        ref={messagesContainerRef}
        onScroll={handleMessagesScroll}
        className="flex-1 overflow-y-auto px-4 sm:px-6 py-5 relative"
      >
        <div className="max-w-4xl mx-auto">
          {(() => {
            const visibleMessages = chat.messages.filter(
              (m) => !m.expiresAt || Number(m.expiresAt) > nowMs
            );
            if (visibleMessages.length === 0) {
              return (
                <div className="text-center py-12 space-y-2">
                  <p className="text-sm text-[#64748B]">
                    Say hello, or turn on <strong>Spark</strong> for conversation starters.
                  </p>
                </div>
              );
            }
            return visibleMessages.map((msg, idx) => {
              const prevMsg = idx > 0 ? visibleMessages[idx - 1] : null;
              const nextMsg = idx < visibleMessages.length - 1 ? visibleMessages[idx + 1] : null;
              const prevDay = prevMsg?.createdAt ? formatDayLabel(prevMsg.createdAt) : '';
              const currDay = msg.createdAt ? formatDayLabel(msg.createdAt) : '';
              const showDayDivider = Boolean(currDay && currDay !== prevDay);

              if (msg.sender === 'system') {
                const isScreenshotAlert = msg.systemType === 'screenshot_alert';
                return (
                  <div key={msg.id}>
                    {showDayDivider && (
                      <div className="flex items-center justify-center my-4">
                        <span className="px-3 py-1 rounded-full bg-[#E2E8F0]/70 text-[#475569] text-[11px] font-medium">
                          {currDay}
                        </span>
                      </div>
                    )}
                    <div className="flex justify-center my-3">
                      <div
                        role={isScreenshotAlert ? 'alert' : 'status'}
                        className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-medium border ${
                          isScreenshotAlert
                            ? 'bg-red-50 border-red-200 text-red-700'
                            : 'bg-[#F1F5F9] border-[#E2E8F0] text-[#475569]'
                        }`}
                      >
                        {isScreenshotAlert ? (
                          <ShieldAlert className="w-3.5 h-3.5 flex-shrink-0" aria-hidden="true" />
                        ) : (
                          <Timer className="w-3.5 h-3.5 flex-shrink-0" aria-hidden="true" />
                        )}
                        <span>{msg.text}</span>
                      </div>
                    </div>
                  </div>
                );
              }

              const isSelf = msg.sender === 'self';
              const isSparkMsg = msg.sender === 'spark';
              const isCoveredWarned = !isSelf && Boolean(msg.warned) && !revealedWarnedIds[msg.id];
              const sameAsPrev =
                Boolean(prevMsg) &&
                !showDayDivider &&
                prevMsg.sender === msg.sender &&
                !prevMsg.warned;
              const sameAsNext =
                Boolean(nextMsg) &&
                (!nextMsg.createdAt || formatDayLabel(nextMsg.createdAt) === currDay) &&
                nextMsg.sender === msg.sender &&
                !msg.warned;
              const { quote, body } = parseQuotedMessage(msg.text);
              const expiresInMs = msg.expiresAt ? Number(msg.expiresAt) - nowMs : 0;

              return (
                <div key={msg.id}>
                  {showDayDivider && (
                    <div className="flex items-center justify-center my-4">
                      <span className="px-3 py-1 rounded-full bg-[#E2E8F0]/70 text-[#475569] text-[11px] font-medium">
                        {currDay}
                      </span>
                    </div>
                  )}
                  <div
                    className={`group flex flex-col ${isSelf ? 'items-end' : 'items-start'} ${
                      sameAsPrev ? 'mt-1' : 'mt-3.5'
                    }`}
                  >
                    {isSparkMsg && !sameAsPrev && (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 mb-1 rounded-full bg-[#DBEAFE] text-[#1D4ED8] text-[10px] font-semibold">
                        <Sparkles className="w-2.5 h-2.5" aria-hidden="true" />
                        AI Message · Conversation Helper
                      </span>
                    )}
                    {isCoveredWarned ? (
                      <div className="max-w-[82%] sm:max-w-[68%] rounded-xl px-4 py-3 bg-amber-50 border border-amber-200 text-amber-950 space-y-2 rounded-bl-sm">
                        <p className="text-xs font-medium">
                          This message was flagged as potentially uncomfortable.
                        </p>
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => setRevealedWarnedIds((prev) => ({ ...prev, [msg.id]: true }))}
                            className="px-3 py-1 rounded-full bg-white border border-amber-300 text-xs font-semibold text-[#0F172A] hover:bg-amber-100"
                          >
                            Tap to view
                          </button>
                          <Link
                            to="/safety"
                            className="px-3 py-1 rounded-full bg-red-600 text-white text-xs font-semibold hover:bg-red-700"
                          >
                            Report
                          </Link>
                        </div>
                      </div>
                    ) : (
                      <div
                        className={`relative flex items-end gap-1.5 max-w-[85%] sm:max-w-[70%] ${isSelf ? 'flex-row-reverse' : 'flex-row'}`}
                        style={{
                          transform: swipeState.msgId === msg.id && swipeState.offsetX > 0 ? `translateX(${swipeState.offsetX}px)` : undefined,
                          transition: swipeState.msgId === msg.id ? 'none' : 'transform 180ms ease-out',
                        }}
                        onTouchStart={(e) => {
                          if (isSparkMsg || !e.touches?.[0]) return;
                          const t = e.touches[0];
                          if (touchGestureRef.current.timerId) {
                            clearTimeout(touchGestureRef.current.timerId);
                          }
                          const timerId = setTimeout(() => {
                            setActiveReactionMsgId(msg.id);
                          }, 420);
                          touchGestureRef.current = {
                            msgId: msg.id,
                            startX: t.clientX,
                            startY: t.clientY,
                            timerId,
                            swiping: false,
                          };
                        }}
                        onTouchMove={(e) => {
                          if (isSparkMsg || !e.touches?.[0]) return;
                          const g = touchGestureRef.current;
                          if (g.msgId !== msg.id) return;
                          const t = e.touches[0];
                          const dx = t.clientX - g.startX;
                          const dy = t.clientY - g.startY;
                          if (Math.abs(dx) > 10 || Math.abs(dy) > 10) {
                            if (g.timerId) {
                              clearTimeout(g.timerId);
                              g.timerId = null;
                            }
                          }
                          if (dx > 12 && Math.abs(dx) > Math.abs(dy) * 1.25) {
                            g.swiping = true;
                            setSwipeState({ msgId: msg.id, offsetX: Math.min(72, dx) });
                          }
                        }}
                        onTouchEnd={() => {
                          const g = touchGestureRef.current;
                          if (g.timerId) {
                            clearTimeout(g.timerId);
                            g.timerId = null;
                          }
                          if (swipeState.msgId === msg.id && swipeState.offsetX >= 48) {
                            setReplyingTo(msg);
                            inputRef.current?.focus();
                          }
                          setSwipeState({ msgId: null, offsetX: 0 });
                        }}
                        onTouchCancel={() => {
                          if (touchGestureRef.current.timerId) {
                            clearTimeout(touchGestureRef.current.timerId);
                            touchGestureRef.current.timerId = null;
                          }
                          setSwipeState({ msgId: null, offsetX: 0 });
                        }}
                        onContextMenu={(e) => {
                          if (!isSparkMsg) {
                            e.preventDefault();
                            setActiveReactionMsgId(msg.id);
                          }
                        }}
                      >
                        {swipeState.msgId === msg.id && swipeState.offsetX > 14 && (
                          <span
                            aria-hidden="true"
                            className={`absolute -left-7 top-1/2 -translate-y-1/2 p-1.5 rounded-full transition-colors ${
                              swipeState.offsetX >= 48
                                ? 'bg-[#0F172A] text-white'
                                : 'bg-[#E2E8F0] text-[#475569]'
                            }`}
                          >
                            <Reply className="w-3.5 h-3.5" />
                          </span>
                        )}

                        <div className="relative">
                          {/* Mobile hold-to-react floating picker */}
                          {activeReactionMsgId === msg.id && !isSparkMsg && (
                            <>
                              <div
                                className="fixed inset-0 z-30"
                                onClick={() => setActiveReactionMsgId(null)}
                              />
                              <div
                                className={`absolute -top-12 ${isSelf ? 'right-0' : 'left-0'} z-40 flex items-center gap-1 bg-white border border-[#E2E8F0] rounded-full px-2 py-1 shadow-xl`}
                              >
                                <button
                                  type="button"
                                  onClick={() => handleReact(msg, 'heart')}
                                  aria-label="React with heart"
                                  className="p-1.5 rounded-full hover:bg-rose-50 active:scale-90 transition-transform"
                                >
                                  <BetterHeartIcon className="w-5 h-5" filled />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleReact(msg, 'smile')}
                                  aria-label="React with smile"
                                  className="p-1.5 rounded-full hover:bg-amber-50 text-amber-500 active:scale-90 transition-transform"
                                >
                                  <Smile className="w-5 h-5" aria-hidden="true" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleReact(msg, 'sad')}
                                  aria-label="React with sad"
                                  className="p-1.5 rounded-full hover:bg-sky-50 text-sky-600 active:scale-90 transition-transform"
                                >
                                  <Frown className="w-5 h-5" aria-hidden="true" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => {
                                    setActiveReactionMsgId(null);
                                    setReplyingTo(msg);
                                    inputRef.current?.focus();
                                  }}
                                  aria-label="Reply to message"
                                  className="p-1.5 rounded-full hover:bg-[#F1F5F9] text-[#475569] active:scale-90 transition-transform"
                                >
                                  <Reply className="w-4 h-4" aria-hidden="true" />
                                </button>
                              </div>
                            </>
                          )}

                          <div
                            onDoubleClick={() => {
                              if (!isSparkMsg) handleReact(msg, 'heart');
                            }}
                            className={`rounded-2xl px-4 py-2.5 text-sm leading-relaxed whitespace-pre-wrap break-words select-text ${
                              isSelf
                                ? 'bg-[#0F172A] text-white rounded-br-sm'
                                : isSparkMsg
                                  ? 'bg-[#EFF6FF] text-[#0F172A] border border-[#BFDBFE] rounded-bl-sm'
                                  : 'bg-white text-[#0F172A] border border-[#E2E8F0] rounded-bl-sm shadow-xs'
                            }`}
                          >
                            {quote && (
                              <div
                                className={`mb-1.5 pl-2.5 border-l-2 text-xs opacity-80 line-clamp-2 ${
                                  isSelf ? 'border-white/50 text-slate-200' : 'border-[#2563EB] text-[#475569]'
                                }`}
                              >
                                {quote}
                              </div>
                            )}
                            {body}
                          </div>

                          {/* Heart burst animation overlay */}
                          <AnimatePresence>
                            {heartBurst.msgId === msg.id && (
                              <motion.div
                                key={heartBurst.key}
                                initial={{ opacity: 0, scale: 0.4, y: 8 }}
                                animate={{ opacity: [0, 1, 1, 0], scale: [0.5, 1.35, 1.15, 0.9], y: [8, -14, -28, -42] }}
                                exit={{ opacity: 0 }}
                                transition={{ duration: 0.85, ease: 'easeOut' }}
                                className="pointer-events-none absolute -top-3 left-1/2 -translate-x-1/2 flex items-center gap-1"
                              >
                                <BetterHeartIcon className="w-7 h-7 drop-shadow-md" filled />
                                <motion.span
                                  initial={{ opacity: 0, x: -4, y: 4, scale: 0.5 }}
                                  animate={{ opacity: [0, 0.9, 0], x: -12, y: -16, scale: 0.8 }}
                                  transition={{ duration: 0.75 }}
                                >
                                  <BetterHeartIcon className="w-3.5 h-3.5" filled />
                                </motion.span>
                                <motion.span
                                  initial={{ opacity: 0, x: 4, y: 4, scale: 0.5 }}
                                  animate={{ opacity: [0, 0.9, 0], x: 12, y: -18, scale: 0.75 }}
                                  transition={{ duration: 0.8 }}
                                >
                                  <BetterHeartIcon className="w-3 h-3" filled />
                                </motion.span>
                              </motion.div>
                            )}
                          </AnimatePresence>

                          {/* Active reaction badges (persists visibly on the message) */}
                          {(() => {
                            const mergedReactions = { ...(msg.reactions || {}) };
                            if (Object.prototype.hasOwnProperty.call(optimisticReactions, msg.id)) {
                              const optVal = optimisticReactions[msg.id];
                              if (optVal) mergedReactions[user.id] = optVal;
                              else delete mergedReactions[user.id];
                            }
                            if (Object.keys(mergedReactions).length === 0) return null;
                            return (
                              <div className={`flex items-center gap-1 mt-1 ${isSelf ? 'justify-end' : 'justify-start'}`}>
                                {REACTION_OPTIONS.map(({ key, label }) => {
                                  const entries = Object.entries(mergedReactions).filter(([, val]) => val === key);
                                  if (entries.length === 0) return null;
                                  const isMine = mergedReactions[user.id] === key;
                                  return (
                                    <motion.button
                                      key={key}
                                      type="button"
                                      initial={{ scale: 0.7 }}
                                      animate={{ scale: 1 }}
                                      whileTap={{ scale: 0.9 }}
                                      onClick={() => handleReact(msg, key)}
                                      aria-label={`${label} reaction (${entries.length})`}
                                      className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full border text-[11px] font-medium shadow-2xs transition-colors ${
                                        isMine
                                          ? key === 'heart'
                                            ? 'bg-rose-50 border-rose-200 text-rose-700'
                                            : key === 'smile'
                                              ? 'bg-amber-50 border-amber-200 text-amber-700'
                                              : 'bg-sky-50 border-sky-200 text-sky-700'
                                          : 'bg-white border-[#E2E8F0] text-[#475569] hover:bg-[#F8FAFC]'
                                      }`}
                                    >
                                      {key === 'heart' && <BetterHeartIcon className="w-3.5 h-3.5" filled />}
                                      {key === 'smile' && <Smile className="w-3.5 h-3.5 text-amber-500" aria-hidden="true" />}
                                      {key === 'sad' && <Frown className="w-3.5 h-3.5 text-sky-600" aria-hidden="true" />}
                                      {entries.length > 1 && <span>{entries.length}</span>}
                                    </motion.button>
                                  );
                                })}
                              </div>
                            );
                          })()}
                        </div>

                        {!isSparkMsg && (
                          <div className="hidden sm:flex opacity-0 group-hover:opacity-100 focus-within:opacity-100 items-center gap-0.5 bg-white/95 border border-[#E2E8F0] rounded-full px-1 py-0.5 shadow-xs transition-opacity">
                            <button
                              type="button"
                              onClick={() => handleReact(msg, 'heart')}
                              title="Heart"
                              aria-label="React with heart"
                              className="p-1 rounded-full hover:bg-rose-50 text-[#64748B] hover:text-rose-600"
                            >
                              <BetterHeartIcon
                                className="w-3.5 h-3.5"
                                filled={(optimisticReactions[msg.id] ?? msg.reactions?.[user.id]) === 'heart'}
                              />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleReact(msg, 'smile')}
                              title="Smile"
                              aria-label="React with smile"
                              className={`p-1 rounded-full hover:bg-amber-50 ${
                                (optimisticReactions[msg.id] ?? msg.reactions?.[user.id]) === 'smile' ? 'text-amber-500' : 'text-[#64748B] hover:text-amber-600'
                              }`}
                            >
                              <Smile className="w-3.5 h-3.5" aria-hidden="true" />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleReact(msg, 'sad')}
                              title="Sad"
                              aria-label="React with sad"
                              className={`p-1 rounded-full hover:bg-sky-50 ${
                                (optimisticReactions[msg.id] ?? msg.reactions?.[user.id]) === 'sad' ? 'text-sky-600' : 'text-[#64748B] hover:text-sky-600'
                              }`}
                            >
                              <Frown className="w-3.5 h-3.5" aria-hidden="true" />
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setReplyingTo(msg);
                                inputRef.current?.focus();
                              }}
                              title="Reply to message"
                              aria-label="Reply to message"
                              className="p-1 rounded-full text-[#64748B] hover:text-[#0F172A] hover:bg-[#F1F5F9]"
                            >
                              <Reply className="w-3.5 h-3.5" aria-hidden="true" />
                            </button>
                          </div>
                        )}
                      </div>
                    )}
                    {(!sameAsNext || expiresInMs > 0) && (
                      <div className="flex items-center gap-1.5 mt-1 px-1 text-[11px] text-[#64748B]">
                        {!sameAsNext && <span>{msg.timestamp}</span>}
                        {expiresInMs > 0 && (
                          <span className="inline-flex items-center gap-0.5 text-amber-700" title="Disappearing message">
                            <Timer className="w-2.5 h-2.5" aria-hidden="true" />
                            {formatRemainingShort(expiresInMs)}
                          </span>
                        )}
                      </div>
                    )}
                  </div>
                </div>
              );
            });
          })()}
          <div ref={messagesEndRef} />
        </div>

        {showScrollBottom && (
          <button
            type="button"
            onClick={() => {
              setShowScrollBottom(false);
              messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
            }}
            className="sticky bottom-3 left-1/2 -translate-x-1/2 mx-auto flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-[#0F172A] text-white text-xs font-medium shadow-lg hover:bg-[#1E293B]"
          >
            <ArrowDown className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Latest</span>
          </button>
        )}
      </div>

      {/* Topic Picker */}
      {showTopicPicker && chat.userConsentedSpark && (
        <div className="px-4 sm:px-6 py-2.5 bg-[#EFF6FF] border-t border-[#BFDBFE] flex-shrink-0">
          <div className="max-w-4xl mx-auto flex flex-wrap items-center gap-2">
            <span className="text-xs font-semibold text-[#1D4ED8]">Choose a topic:</span>
            {SPARK_TOPIC_OPTIONS.map((topic) => (
              <button
                key={topic}
                type="button"
                onClick={() => handlePickTopic(topic)}
                className="px-3 py-1 rounded-full bg-white border border-[#BFDBFE] hover:border-[#1D4ED8] text-xs font-medium text-[#0F172A]"
              >
                {topic}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Private Tappable Spark Chips (fills input box, never sends automatically) */}
      {chat.userConsentedSpark && (sparkLoading || sparkChips.length > 0) && (
        <div className="px-4 sm:px-6 py-2.5 bg-white border-t border-[#E2E8F0] flex-shrink-0">
          <div className="max-w-4xl mx-auto space-y-1.5">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5 text-[11px] font-semibold text-[#1D4ED8]">
                <Sparkles className="w-3 h-3" aria-hidden="true" />
                <span className="px-2 py-0.5 rounded-full bg-[#DBEAFE] text-[#1D4ED8] text-[10px]">
                  AI Message · Helps Conversation
                </span>
                <span>{sparkLoading ? 'Generating unique ideas...' : 'Tap a suggestion to fill your reply:'}</span>
              </div>
              <button
                type="button"
                disabled={sparkLoading}
                onClick={handleRefreshSpark}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full border border-[#E2E8F0] bg-[#F8FAFC] hover:bg-[#EFF6FF] text-[11px] font-semibold text-[#0F172A] disabled:opacity-50"
              >
                <RefreshCw className={`w-3 h-3 ${sparkLoading ? 'animate-spin' : ''}`} aria-hidden="true" />
                <span>Refresh AI</span>
              </button>
            </div>
            {!sparkLoading && (
              <div className="flex flex-wrap gap-2">
                {sparkChips.map((chip, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => setDraft(chip)}
                    className="text-left px-3 py-1.5 rounded-full bg-[#F8FAFC] hover:bg-[#EFF6FF] border border-[#E2E8F0] hover:border-[#BFDBFE] text-xs text-[#0F172A] transition-colors"
                  >
                    {chip}
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      <form onSubmit={handleSend} className="relative p-3 sm:p-4 border-t border-[#E2E8F0] bg-white flex-shrink-0">
        {helplineBanner === '14416' && (
          <div role="status" className="max-w-4xl mx-auto mb-2.5 rounded-xl bg-sky-50 border border-sky-200 p-3.5 text-xs text-sky-950 flex flex-wrap items-center justify-between gap-2">
            <span>
              If you are going through a hard time, free confidential support is available 24/7 at{' '}
              <strong>Tele-MANAS: 14416</strong>.
            </span>
            <a href="tel:14416" className="px-3 py-1 rounded-full bg-sky-700 text-white font-semibold">
              Call 14416
            </a>
          </div>
        )}
        {pendingWarn && (
          <div role="status" className="max-w-4xl mx-auto mb-2.5 rounded-xl bg-amber-50 border border-amber-200 p-3.5 space-y-2.5">
            <p className="text-xs font-semibold text-amber-950">{pendingWarn.prompt}</p>
            {pendingWarn.gentlerRewrite && (
              <p className="text-xs text-[#0F172A] bg-white border border-amber-200 rounded-lg px-3 py-2">
                Suggested rewrite: &ldquo;{pendingWarn.gentlerRewrite}&rdquo;
              </p>
            )}
            <div className="flex flex-wrap items-center gap-2">
              {pendingWarn.gentlerRewrite && (
                <button
                  type="button"
                  onClick={() => {
                    setDraft(pendingWarn.gentlerRewrite);
                    setPendingWarn(null);
                  }}
                  className="px-3 py-1.5 rounded-full bg-[#0F172A] text-white text-xs font-semibold hover:bg-[#1E293B]"
                >
                  Use rewrite
                </button>
              )}
              <button
                type="button"
                onClick={() => setPendingWarn(null)}
                className="px-3 py-1.5 rounded-full bg-white border border-[#E2E8F0] text-xs font-semibold text-[#0F172A] hover:bg-[#F8FAFC]"
              >
                Edit
              </button>
              <button
                type="button"
                disabled={sending}
                onClick={handleConfirmSendAnyway}
                className="px-3 py-1.5 rounded-full border border-amber-300 text-xs font-medium text-amber-900 hover:bg-amber-100"
              >
                Send anyway
              </button>
            </div>
          </div>
        )}
        {sendError && (
          <div role="alert" className="max-w-4xl mx-auto mb-2.5 rounded-xl bg-red-50 border border-red-200 px-3.5 py-2 text-xs text-red-700 flex items-center gap-2">
            <ShieldAlert className="w-4 h-4 flex-shrink-0" aria-hidden="true" />
            <span>{sendError}</span>
          </div>
        )}

        {/* Replying-to preview */}
        {replyingTo && (
          <div className="max-w-4xl mx-auto mb-2 rounded-xl bg-[#F8FAFC] border border-[#E2E8F0] px-3 py-2 flex items-center justify-between gap-2 text-xs">
            <div className="min-w-0 border-l-2 border-[#2563EB] pl-2.5">
              <span className="font-semibold text-[#0F172A]">
                Replying to {replyingTo.sender === 'self' ? 'yourself' : chat.codename}
              </span>
              <p className="text-[#475569] truncate">{replyingTo.text}</p>
            </div>
            <button
              type="button"
              onClick={() => setReplyingTo(null)}
              aria-label="Cancel reply"
              className="p-1 rounded-full hover:bg-[#E2E8F0] text-[#64748B]"
            >
              <X className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
          </div>
        )}

        {/* Live :shortcode autocomplete */}
        {colonMatch && (
          <div className="max-w-4xl mx-auto mb-2 rounded-xl bg-white border border-[#E2E8F0] shadow-lg p-1.5 flex flex-wrap gap-1">
            {colonMatch.items.map((item) => (
              <button
                key={item.code}
                type="button"
                onClick={() => applyColonShortcut(item.char)}
                className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg hover:bg-[#EFF6FF] text-xs text-[#0F172A]"
              >
                <span className="text-base leading-none">{item.char}</span>
                <span className="text-[#64748B] font-mono text-[11px]">:{item.code}:</span>
              </button>
            ))}
          </div>
        )}

        {/* Emoji & Kaomoji Picker Popover (only shown when user opens it) */}
        {showEmojiPicker && (
          <div className="max-w-4xl mx-auto mb-2.5 rounded-2xl bg-white border border-[#E2E8F0] shadow-xl p-3 space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <div className="relative flex-1">
                <Search className="w-3.5 h-3.5 text-[#64748B] absolute left-3 top-1/2 -translate-y-1/2" aria-hidden="true" />
                <input
                  type="text"
                  value={emojiSearch}
                  onChange={(e) => setEmojiSearch(e.target.value)}
                  placeholder="Search emojis or vibes (e.g. heart, hug, coffee)..."
                  className="w-full pl-8 pr-3 py-1.5 rounded-full bg-[#F8FAFC] border border-[#E2E8F0] text-xs text-[#0F172A]"
                />
              </div>
              <button
                type="button"
                onClick={() => setInstantEmojiSend((v) => !v)}
                title={instantEmojiSend ? '1-Tap Send ON' : 'Tap to insert (click to enable 1-tap send)'}
                className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-semibold flex-shrink-0 border transition-colors ${
                  instantEmojiSend
                    ? 'bg-[#DBEAFE] border-[#93C5FD] text-[#1D4ED8]'
                    : 'bg-[#F8FAFC] border-[#E2E8F0] text-[#475569] hover:text-[#0F172A]'
                }`}
              >
                <Zap className="w-3 h-3" aria-hidden="true" />
                <span>{instantEmojiSend ? '1-Tap Send' : 'Insert'}</span>
              </button>
              <button
                type="button"
                onClick={() => setShowEmojiPicker(false)}
                aria-label="Close emoji picker"
                className="p-1.5 rounded-full hover:bg-[#F1F5F9] text-[#64748B]"
              >
                <X className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>
            {!emojiSearch.trim() && (
              <>
                <div className="flex items-center gap-1 overflow-x-auto no-scrollbar pb-0.5">
                  {QUICK_SHORTCUT_EMOJIS.map((item) => (
                    <button
                      key={item.code}
                      type="button"
                      disabled={sending}
                      title={`${item.label} (:${item.code}:)`}
                      onClick={() => handleQuickEmojiClick(item.char)}
                      className="px-2 py-1 rounded-lg bg-[#F8FAFC] hover:bg-[#EFF6FF] border border-[#E2E8F0] text-base leading-none flex-shrink-0"
                    >
                      {item.char}
                    </button>
                  ))}
                </div>
                <div className="flex items-center gap-1 overflow-x-auto no-scrollbar pb-0.5">
                  {EMOJI_CATEGORIES.map((cat) => (
                    <button
                      key={cat.id}
                      type="button"
                      onClick={() => setEmojiCategory(cat.id)}
                      className={`px-2.5 py-1 rounded-full text-xs font-medium whitespace-nowrap transition-colors ${
                        emojiCategory === cat.id
                          ? 'bg-[#0F172A] text-white'
                          : 'bg-[#F1F5F9] text-[#475569] hover:text-[#0F172A]'
                      }`}
                    >
                      {cat.label}
                    </button>
                  ))}
                </div>
              </>
            )}
            <div className="max-h-44 overflow-y-auto flex flex-wrap gap-1.5">
              {filteredPickerEmojis.length === 0 ? (
                <p className="text-xs text-[#64748B] py-4 px-2">No matching emojis found.</p>
              ) : (
                filteredPickerEmojis.map((item) => (
                  <button
                    key={`${item.code}-${item.char}`}
                    type="button"
                    title={`:${item.code}:`}
                    onClick={() => handleQuickEmojiClick(item.char)}
                    className={`px-2.5 py-1.5 rounded-lg hover:bg-[#EFF6FF] transition-colors ${
                      item.char.length > 3 ? 'text-xs font-medium text-[#0F172A] bg-[#F8FAFC] border border-[#E2E8F0]' : 'text-xl leading-none'
                    }`}
                  >
                    {item.char}
                  </button>
                ))
              )}
            </div>
          </div>
        )}

        <div className="w-full flex items-end gap-1.5 rounded-3xl bg-[#F8FAFC] border border-[#E2E8F0] px-2 py-1.5 focus-within:border-[#0F172A] transition-colors">
          <button
            type="button"
            onClick={() => setShowEmojiPicker((v) => !v)}
            aria-label="Toggle emoji picker"
            title="All emojis & text vibes"
            className={`p-2 rounded-full min-w-[38px] min-h-[38px] flex items-center justify-center flex-shrink-0 transition-colors ${
              showEmojiPicker
                ? 'bg-[#0F172A] text-white'
                : 'text-[#475569] hover:text-[#0F172A] hover:bg-[#E2E8F0]/60'
            }`}
          >
            <Smile className="w-5 h-5" aria-hidden="true" />
          </button>
          <label htmlFor="chat-input" className="sr-only">Express</label>
          <textarea
            ref={inputRef}
            id="chat-input"
            rows={1}
            value={draft}
            onChange={(e) => {
              setDraft(e.target.value);
              if (sendError) setSendError('');
            }}
            onKeyDown={(e) => {
              if (colonMatch && (e.key === 'Tab' || (e.key === 'Enter' && !e.shiftKey))) {
                e.preventDefault();
                applyColonShortcut(colonMatch.items[0].char);
                return;
              }
              if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault();
                handleSend(e);
              }
            }}
            placeholder="Express"
            className="flex-1 bg-transparent px-2 py-2 text-sm text-[#0F172A] placeholder:text-[#94A3B8] min-h-[38px] max-h-28 resize-none focus:outline-none"
          />
          <button
            type="submit"
            disabled={sending || !draft.trim()}
            aria-label="Send message"
            className="p-2 sm:px-4 sm:py-2 rounded-full bg-[#0F172A] hover:bg-[#1E293B] disabled:opacity-40 text-white font-medium text-sm min-w-[38px] min-h-[38px] flex items-center justify-center gap-1.5 transition-colors flex-shrink-0"
          >
            <Send className="w-4 h-4" aria-hidden="true" />
            <span className="hidden sm:inline">Send</span>
          </button>
        </div>
        {draft.length > 800 && (
          <p className="w-full mt-1 text-right text-[11px] text-[#64748B]">
            {draft.length}/1000
          </p>
        )}
      </form>
    </div>
  );
}
