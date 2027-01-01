import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, Lock, ShieldAlert, Send, Unlock, Sparkles, UserMinus } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { getSparkSuggestions } from '../services/geminiService';
import { validateSafeText } from '../utils/safetyGuard';
import {
  detectChatSituation,
  extractVisibleProfileChunks,
  findSharedHighlights,
} from '../utils/sparkRag';

const SPARK_TOPIC_OPTIONS = [
  'Faith & Life Purpose',
  'Travel & Adventure',
  'Childhood & Dreams',
  'Music & Late-Night Talks',
];

export default function BlindChatPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user, chats, sendMessage, setSparkConsent, unmatchConnection } = useApp();
  const [draft, setDraft] = useState('');
  const [sendError, setSendError] = useState('');
  const [showTopicPicker, setShowTopicPicker] = useState(false);
  const [sparkChips, setSparkChips] = useState([]);
  const [sparkLoading, setSparkLoading] = useState(false);

  const chat = chats.find((c) => c.id === id);

  // Proactive Spark: runs ONLY when both people opted in, and only for new_chat / stalled / short_replies
  useEffect(() => {
    if (!chat?.bothSparkEnabled) {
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
    }).then((chips) => {
      if (!cancelled) {
        setSparkChips(chips);
        setSparkLoading(false);
      }
    });

    return () => {
      cancelled = true;
    };
  }, [chat?.bothSparkEnabled, chat?.pairKey, chat?.messages?.length, chat?.otherProfile, user]);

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

  const handleSend = async (e) => {
    e.preventDefault();
    setSendError('');
    if (!draft.trim()) return;
    const check = validateSafeText(draft, {
      checkAbuse: user.detectAbuseAndFoulPlay !== false,
    });
    if (!check.ok) {
      setSendError(check.error);
      return;
    }
    const text = draft;
    setDraft('');
    try {
      await sendMessage(chat.pairKey, text);
    } catch (err) {
      setDraft(text);
      setSendError(err?.message || 'Message blocked by safety rules.');
    }
  };

  const handlePickTopic = async (topic) => {
    if (!chat.bothSparkEnabled || sparkLoading) return;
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
    });
    setSparkChips(chips);
    setSparkLoading(false);
  };

  const handleUnmatch = async () => {
    await unmatchConnection(chat.pairKey);
    navigate('/dms');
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
          <div className="min-w-0">
            <h1 className="font-display text-xl sm:text-2xl font-semibold text-[#0F172A] truncate">
              {chat.codename}{chat.age ? `, ${chat.age}` : ''}
            </h1>
            <p className="text-xs text-[#64748B] truncate">{chat.city || 'Nearby'}</p>
          </div>
        </div>

        <div className="flex items-center gap-1.5 flex-shrink-0">
          <button
            type="button"
            onClick={() => setSparkConsent(chat.pairKey, !chat.userConsentedSpark)}
            className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-full text-xs font-semibold min-h-[40px] transition-colors ${
              chat.bothSparkEnabled
                ? 'bg-[#DBEAFE] text-[#1D4ED8]'
                : chat.userConsentedSpark
                ? 'bg-[#EFF6FF] text-[#1D4ED8] border border-[#BFDBFE]'
                : 'bg-[#F1F5F9] text-[#475569]'
            }`}
          >
            <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
            <span className="hidden sm:inline">
              {chat.bothSparkEnabled ? 'Spark On' : chat.userConsentedSpark ? 'Spark Waiting' : 'Spark Off'}
            </span>
          </button>

          {chat.bothSparkEnabled && (
            <button
              type="button"
              onClick={() => setShowTopicPicker((v) => !v)}
              className="px-3 py-2 rounded-full border border-[#E2E8F0] bg-white hover:bg-[#F8FAFC] text-xs font-medium text-[#0F172A] min-h-[40px]"
            >
              Topics
            </button>
          )}

          <Link
            to={`/reveal/${chat.id}`}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full text-xs font-medium min-h-[40px] transition-colors ${
              chat.isRevealed
                ? 'bg-[#DCFCE7] text-[#166534]'
                : 'bg-[#0F172A] text-white hover:bg-[#1E293B]'
            }`}
          >
            {chat.isRevealed ? <Unlock className="w-3.5 h-3.5" /> : <Lock className="w-3.5 h-3.5" />}
            <span>{chat.isRevealed ? 'Revealed' : 'Reveal'}</span>
          </Link>

          <button
            type="button"
            onClick={handleUnmatch}
            aria-label="Unmatch"
            className="p-2.5 rounded-full border border-[#E2E8F0] text-[#475569] hover:text-red-600 hover:bg-red-50 min-w-[40px] min-h-[40px] flex items-center justify-center"
          >
            <UserMinus className="w-4 h-4" aria-hidden="true" />
          </button>

          <Link
            to="/safety"
            aria-label="Report or block in Safety Centre"
            className="p-2.5 rounded-full border border-[#E2E8F0] text-[#475569] hover:text-[#0F172A] hover:bg-[#F1F5F9] min-w-[40px] min-h-[40px] flex items-center justify-center"
          >
            <ShieldAlert className="w-4 h-4" aria-hidden="true" />
          </Link>
        </div>
      </header>

      <div className="flex-1 overflow-y-auto px-4 sm:px-6 py-6">
        <div className="max-w-4xl mx-auto space-y-4">
          {chat.messages.length === 0 && (
            <p className="text-center text-sm text-[#64748B] py-12">
              Say hello, or both turn on <strong>Spark</strong> for personal conversation starters.
            </p>
          )}
          {chat.messages.map((msg) => {
            const isSelf = msg.sender === 'self';
            return (
              <div key={msg.id} className={`flex flex-col ${isSelf ? 'items-end' : 'items-start'}`}>
                <div
                  className={`max-w-[82%] sm:max-w-[68%] rounded-xl px-4 py-3 text-sm leading-relaxed ${
                    isSelf
                      ? 'bg-[#0F172A] text-white rounded-br-sm'
                      : 'bg-white text-[#0F172A] border border-[#E2E8F0] rounded-bl-sm shadow-xs'
                  }`}
                >
                  {msg.text}
                </div>
                <span className="text-[11px] text-[#64748B] mt-1 px-1">{msg.timestamp}</span>
              </div>
            );
          })}
        </div>
      </div>

      {/* Topic Picker */}
      {showTopicPicker && chat.bothSparkEnabled && (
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
      {chat.bothSparkEnabled && (sparkLoading || sparkChips.length > 0) && (
        <div className="px-4 sm:px-6 py-2.5 bg-white border-t border-[#E2E8F0] flex-shrink-0">
          <div className="max-w-4xl mx-auto space-y-1.5">
            <div className="flex items-center gap-1.5 text-[11px] font-semibold text-[#1D4ED8]">
              <Sparkles className="w-3 h-3" aria-hidden="true" />
              <span>{sparkLoading ? 'Spark is finding personal ideas...' : 'Private suggestions (tap to fill message):'}</span>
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

      <form onSubmit={handleSend} className="p-3 sm:p-4 border-t border-[#E2E8F0] bg-white flex-shrink-0">
        {sendError && (
          <div role="alert" className="max-w-4xl mx-auto mb-2.5 rounded-xl bg-red-50 border border-red-200 px-3.5 py-2 text-xs text-red-700 flex items-center gap-2">
            <ShieldAlert className="w-4 h-4 flex-shrink-0" aria-hidden="true" />
            <span>{sendError}</span>
          </div>
        )}
        <div className="max-w-4xl mx-auto flex items-center gap-2.5">
          <label htmlFor="chat-input" className="sr-only">Write a message</label>
          <input
            id="chat-input"
            type="text"
            value={draft}
            onChange={(e) => {
              setDraft(e.target.value);
              if (sendError) setSendError('');
            }}
            placeholder="Write a thoughtful reply..."
            className="flex-1 px-4 py-2.5 rounded-full bg-[#F8FAFC] border border-[#E2E8F0] text-sm text-[#0F172A] placeholder:text-[#94A3B8] min-h-[44px]"
          />
          <button
            type="submit"
            aria-label="Send message"
            className="px-5 py-2.5 rounded-full bg-[#0F172A] hover:bg-[#1E293B] text-white font-medium text-sm min-w-[44px] min-h-[44px] flex items-center justify-center gap-2 transition-colors"
          >
            <Send className="w-4 h-4" aria-hidden="true" />
            <span className="hidden sm:inline">Send</span>
          </button>
        </div>
      </form>
    </div>
  );
}
