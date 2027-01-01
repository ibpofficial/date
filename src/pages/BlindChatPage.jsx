import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { ArrowLeft, Lock, ShieldAlert, Send, Unlock, Sparkles, UserMinus, Clock, Eye, X, RefreshCw, Ban } from 'lucide-react';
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
    setSparkConsent,
    unmatchConnection,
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
  const [grantedImageUrl, setGrantedImageUrl] = useState('');
  const [shieldBlurred, setShieldBlurred] = useState(false);

  useEffect(() => {
    const t = setInterval(() => setNowMs(Date.now()), 1000);
    return () => clearInterval(t);
  }, []);

  useEffect(() => {
    if (!showTimedImage) {
      setShieldBlurred(false);
      return undefined;
    }
    const onBlur = () => setShieldBlurred(true);
    const onFocus = () => setShieldBlurred(false);
    const onVis = () => setShieldBlurred(document.hidden);
    const onKeyDown = (e) => {
      if (e.key === 'PrintScreen' || ((e.ctrlKey || e.metaKey) && (e.key.toLowerCase() === 's' || e.key.toLowerCase() === 'p'))) {
        e.preventDefault();
        setShieldBlurred(true);
      }
    };
    window.addEventListener('blur', onBlur);
    window.addEventListener('focus', onFocus);
    document.addEventListener('visibilitychange', onVis);
    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.removeEventListener('blur', onBlur);
      window.removeEventListener('focus', onFocus);
      document.removeEventListener('visibilitychange', onVis);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [showTimedImage]);

  const chat = chats.find((c) => c.id === id);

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

  const handleSend = async (e) => {
    e.preventDefault();
    setSendError('');
    setPendingWarn(null);
    if (!draft.trim() || sending) return;
    const local = screen(draft);
    if (local.category === 'selfharm') {
      setHelplineBanner('14416');
    }
    if (local.action === 'block') {
      setSendError(LOCAL_BLOCK_MESSAGES[local.category] || 'This message cannot be sent.');
      return;
    }
    const text = draft;
    setSending(true);
    try {
      const res = await sendMessage(chat.pairKey, text);
      if (res?.helpline) {
        setHelplineBanner(res.helpline);
      }
      if (res?.result === 'warn') {
        setPendingWarn({
          text,
          gentlerRewrite: res.gentlerRewrite || '',
          prompt: res.prompt || 'This might make them uncomfortable. Want to say it differently?',
        });
      } else {
        setDraft('');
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

  const handleEndChat = async () => {
    await unmatchConnection(chat.pairKey);
    navigate('/dms');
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
            onClick={handleOneTapBlock}
            title="Block user"
            aria-label="Block user"
            className="inline-flex items-center gap-1 px-2.5 py-2 rounded-full border border-[#E2E8F0] text-[#475569] hover:text-red-600 hover:bg-red-50 text-xs font-medium min-h-[40px]"
          >
            <Ban className="w-3.5 h-3.5" aria-hidden="true" />
            <span className="hidden md:inline">Block</span>
          </button>

          <button
            type="button"
            onClick={() => setShowReportModal(true)}
            title="Report user"
            aria-label="Report user"
            className="inline-flex items-center gap-1 px-2.5 py-2 rounded-full border border-[#E2E8F0] text-[#475569] hover:text-amber-700 hover:bg-amber-50 text-xs font-medium min-h-[40px]"
          >
            <ShieldAlert className="w-3.5 h-3.5" aria-hidden="true" />
            <span className="hidden md:inline">Report</span>
          </button>

          <button
            type="button"
            onClick={handleEndChat}
            title="End chat"
            aria-label="End chat"
            className="inline-flex items-center gap-1 px-2.5 py-2 rounded-full border border-[#E2E8F0] text-[#475569] hover:text-red-600 hover:bg-red-50 text-xs font-medium min-h-[40px]"
          >
            <UserMinus className="w-3.5 h-3.5" aria-hidden="true" />
            <span className="hidden md:inline">End chat</span>
          </button>
        </div>
      </header>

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
          let url = '';
          if (chat.photoIds?.length && auth?.currentUser) {
            try {
              const token = await auth.currentUser.getIdToken();
              const res = await fetch('/api/photos/reveal', {
                method: 'POST',
                headers: {
                  'Content-Type': 'application/json',
                  Authorization: `Bearer ${token}`,
                },
                body: JSON.stringify({ targetUid: chat.otherUid, photoIds: chat.photoIds }),
              });
              if (res.ok) {
                const data = await res.json();
                url = data?.signedUrls?.[0] || '';
              }
            } catch {
              // Fall back below if needed
            }
          }
          if (!url) {
            url = chat.otherProfile?.profileAvatar || chat.otherProfile?.selectedAvatar || '';
          }
          if (!url && db) {
            const snap = await get(ref(db, `blurredPhotos/${chat.otherUid}`)).catch(() => null);
            if (snap?.exists()) {
              url = Object.values(snap.val() || {})[0] || '';
            }
          }
          setGrantedImageUrl(url);
          setShowTimedImage(true);
        };

        return (
          <div className="px-4 sm:px-6 py-2 bg-[#F8FAFC] border-b border-[#E2E8F0] flex-shrink-0">
            <div className="max-w-4xl mx-auto flex flex-wrap items-center justify-between gap-2 text-xs">
              <div className="flex flex-wrap items-center gap-2">
                {otherGrantActive ? (
                  <button
                    type="button"
                    onClick={handleOpenGrantedImage}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-emerald-600 hover:bg-emerald-700 text-white font-semibold"
                  >
                    <Eye className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>
                      View Private Image ({Math.floor(otherRemainingSec / 60)}m {otherRemainingSec % 60}s)
                    </span>
                  </button>
                ) : imgAcc.iRequested ? (
                  <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white border border-[#E2E8F0] text-[#475569] font-medium">
                    <Clock className="w-3.5 h-3.5" aria-hidden="true" />
                    Image access requested
                  </span>
                ) : (
                  <button
                    type="button"
                    onClick={() => requestImageAccess(chat.pairKey)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white border border-[#E2E8F0] hover:bg-[#F1F5F9] text-[#0F172A] font-medium"
                  >
                    <Lock className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Request Image Access</span>
                  </button>
                )}

                {myGrantActive && (
                  <span className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-[#DBEAFE] text-[#1D4ED8] font-medium">
                    <span>Sharing your image ({myRemainingMin}m left)</span>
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
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="font-semibold text-[#0F172A]">
                    {chat.codename} asked for image access:
                  </span>
                  {[
                    { label: '5m', mins: 5 },
                    { label: '15m', mins: 15 },
                    { label: '1h', mins: 60 },
                    { label: '24h', mins: 1440 },
                  ].map((opt) => (
                    <button
                      key={opt.mins}
                      type="button"
                      onClick={() => grantImageAccess(chat.pairKey, chat.otherUid, opt.mins)}
                      className="px-2.5 py-1 rounded-full bg-[#0F172A] hover:bg-[#1E293B] text-white font-semibold"
                    >
                      Allow {opt.label}
                    </button>
                  ))}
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
                  {grantedImageUrl ? (
                    <div
                      className="relative overflow-hidden rounded-xl border border-[#E2E8F0] select-none"
                      onContextMenu={(e) => e.preventDefault()}
                    >
                      <img
                        src={grantedImageUrl}
                        alt={chat.codename}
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
                  ) : (
                    <p className="text-sm text-[#64748B] py-12">No private image uploaded by {chat.codename} yet.</p>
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

      <div className="flex-1 overflow-y-auto px-4 sm:px-6 py-6">
        <div className="max-w-4xl mx-auto space-y-4">
          {chat.messages.length === 0 && (
            <p className="text-center text-sm text-[#64748B] py-12">
              Say hello, or turn on <strong>Spark</strong> for AI conversation starters.
            </p>
          )}
          {chat.messages.map((msg) => {
            const isSelf = msg.sender === 'self';
            const isSparkMsg = msg.sender === 'spark';
            const isCoveredWarned = !isSelf && Boolean(msg.warned) && !revealedWarnedIds[msg.id];
            return (
              <div key={msg.id} className={`flex flex-col ${isSelf ? 'items-end' : 'items-start'}`}>
                {isSparkMsg && (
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
                    className={`max-w-[82%] sm:max-w-[68%] rounded-xl px-4 py-3 text-sm leading-relaxed ${
                      isSelf
                        ? 'bg-[#0F172A] text-white rounded-br-sm'
                        : isSparkMsg
                          ? 'bg-[#EFF6FF] text-[#0F172A] border border-[#BFDBFE] rounded-bl-sm'
                          : 'bg-white text-[#0F172A] border border-[#E2E8F0] rounded-bl-sm shadow-xs'
                    }`}
                  >
                    {msg.text}
                  </div>
                )}
                <span className="text-[11px] text-[#64748B] mt-1 px-1">{msg.timestamp}</span>
              </div>
            );
          })}
        </div>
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

      <form onSubmit={handleSend} className="p-3 sm:p-4 border-t border-[#E2E8F0] bg-white flex-shrink-0">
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
