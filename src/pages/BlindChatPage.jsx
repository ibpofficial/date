import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, Lock, ShieldAlert, Send, Unlock, Sparkles, UserMinus } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { suggestSharedIcebreaker } from '../services/geminiService';

const SPARK_TOPIC_OPTIONS = [
  'Faith & Life Purpose',
  'Travel & Adventure',
  'Childhood & Dreams',
  'Music & Late-Night Talks',
  'Random Surprise',
];

export default function BlindChatPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user, chats, sendMessage, addSparkMessage, unmatchConnection } = useApp();
  const [draft, setDraft] = useState('');
  const [showSparkOptions, setShowSparkOptions] = useState(false);
  const [sparkLoading, setSparkLoading] = useState(false);

  const chat = chats.find((c) => c.id === id);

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
    if (!draft.trim()) return;
    const text = draft;
    setDraft('');
    await sendMessage(chat.pairKey, text);
  };

  const handlePickSparkTopic = async (topic) => {
    if (sparkLoading) return;
    setSparkLoading(true);
    setShowSparkOptions(false);
    const suggestion = await suggestSharedIcebreaker({
      personAName: (user.name || 'Friend').split(' ')[0],
      personBName: chat.codename,
      sharedInterests: chat.sharedInterests,
      topic,
    });
    await addSparkMessage(chat.pairKey, suggestion);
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

        <div className="flex items-center gap-2 flex-shrink-0">
          <button
            type="button"
            disabled={sparkLoading}
            onClick={() => setShowSparkOptions((v) => !v)}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-full bg-[#DBEAFE] hover:bg-[#BFDBFE] text-[#1D4ED8] text-xs font-semibold min-h-[40px] disabled:opacity-50"
          >
            <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
            <span className="hidden sm:inline">{sparkLoading ? 'Thinking...' : 'Spark Topic'}</span>
          </button>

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
              Say hello or tap <strong>Spark Topic</strong> to break the ice.
            </p>
          )}
          {chat.messages.map((msg) => {
            if (msg.sender === 'spark') {
              return (
                <div key={msg.id} className="my-2 mx-auto max-w-xl bg-[#EFF6FF] border border-[#BFDBFE] rounded-xl p-4 text-center space-y-1">
                  <div className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-[#1D4ED8]">
                    <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Spark Shared Topic (Visible to both)</span>
                  </div>
                  <p className="text-sm text-[#0F172A] font-medium leading-relaxed">{msg.text}</p>
                </div>
              );
            }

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

      {showSparkOptions && (
        <div className="px-4 sm:px-6 py-3 bg-[#EFF6FF] border-t border-[#BFDBFE] flex-shrink-0">
          <div className="max-w-4xl mx-auto space-y-2">
            <p className="text-xs font-semibold text-[#1D4ED8]">Pick a topic for Spark to suggest to both of you:</p>
            <div className="flex flex-wrap gap-2">
              {SPARK_TOPIC_OPTIONS.map((topic) => (
                <button
                  key={topic}
                  type="button"
                  onClick={() => handlePickSparkTopic(topic)}
                  className="px-3 py-1.5 rounded-full bg-white border border-[#BFDBFE] hover:border-[#1D4ED8] text-xs font-medium text-[#0F172A]"
                >
                  {topic}
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      <form onSubmit={handleSend} className="p-3 sm:p-4 border-t border-[#E2E8F0] bg-white flex-shrink-0">
        <div className="max-w-4xl mx-auto flex items-center gap-2.5">
          <label htmlFor="chat-input" className="sr-only">Write a message</label>
          <input
            id="chat-input"
            type="text"
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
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
