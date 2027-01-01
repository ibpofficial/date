import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Clock,
  Pause,
  Play,
  CheckCircle2,
  Circle,
  Eye,
  EyeOff,
  MapPin,
  Heart,
  Users,
  Ruler,
  Sparkles,
  ArrowRight,
  Loader2,
  Send,
  ShieldAlert,
  Lock,
  MessageSquare,
} from 'lucide-react';
import { onValue, push, ref } from 'firebase/database';
import { db } from '../firebase';
import { validateSafeText } from '../utils/safetyGuard';
import AppShell from '../components/AppShell';
import { useApp, isAdminEmail } from '../context/AppContext';

const OPEN_HOUR = 20; // 8:00 PM
const CLOSE_HOUR = 22; // 10:00 PM (2 hours daily)

function getWindowStatus(now = new Date()) {
  const hour = now.getHours();
  const isOpen = hour >= OPEN_HOUR && hour < CLOSE_HOUR;
  const target = new Date(now);
  if (isOpen) {
    target.setHours(CLOSE_HOUR, 0, 0, 0);
  } else {
    if (hour >= CLOSE_HOUR) {
      target.setDate(target.getDate() + 1);
    }
    target.setHours(OPEN_HOUR, 0, 0, 0);
  }
  const diffMs = Math.max(0, target.getTime() - now.getTime());
  const mins = Math.floor(diffMs / 60000);
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  return {
    isOpen,
    countdown: `${h}h ${m}m`,
  };
}

function getAnonAlias(uid) {
  let hash = 0;
  const str = String(uid || 'guest') + new Date().toISOString().slice(0, 10);
  for (let i = 0; i < str.length; i += 1) {
    hash = (hash * 31 + str.charCodeAt(i)) % 9000;
  }
  return `Anon #${1000 + Math.abs(hash)}`;
}

export default function WaitingRoomPage() {
  const { user, updateUser } = useApp();
  const [saving, setSaving] = useState(false);
  const [now, setNow] = useState(() => new Date());
  const [adminOverrideOpen, setAdminOverrideOpen] = useState(false);
  const [anonMessages, setAnonMessages] = useState([]);
  const [anonDraft, setAnonDraft] = useState('');
  const [anonError, setAnonError] = useState('');

  const isAdmin = Boolean(user.isAdmin || isAdminEmail(user.email));
  const { isOpen, countdown } = useMemo(() => getWindowStatus(now), [now]);
  const chatOpen = isOpen || (isAdmin && adminOverrideOpen);
  const myAlias = useMemo(() => getAnonAlias(user.id), [user.id]);

  useEffect(() => {
    const t = setInterval(() => setNow(new Date()), 30_000);
    return () => clearInterval(t);
  }, []);

  useEffect(() => {
    if (!db || !chatOpen) return undefined;
    const unsub = onValue(
      ref(db, 'waitingRoomChat/messages'),
      (snap) => {
        const val = snap.val() || {};
        const todayStart = new Date();
        todayStart.setHours(0, 0, 0, 0);
        const list = Object.entries(val)
          .map(([id, m]) => ({ id, ...m }))
          .filter((m) => (m.createdAt || 0) >= todayStart.getTime())
          .sort((a, b) => (a.createdAt || 0) - (b.createdAt || 0))
          .slice(-60);
        setAnonMessages(list);
      },
      () => {}
    );
    return () => unsub();
  }, [chatOpen]);

  const handleSendAnon = async (e) => {
    e.preventDefault();
    setAnonError('');
    if (!chatOpen || !anonDraft.trim() || !db) return;
    const check = validateSafeText(anonDraft, {
      checkAbuse: user.detectAbuseAndFoulPlay !== false,
    });
    if (!check.ok) {
      setAnonError(check.error);
      return;
    }
    const text = anonDraft.trim();
    setAnonDraft('');
    try {
      await push(ref(db, 'waitingRoomChat/messages'), {
        alias: myAlias,
        senderUid: user.id,
        text,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        createdAt: Date.now(),
      });
    } catch {
      setAnonDraft(text);
      setAnonError('Could not send message. Check your connection.');
    }
  };

  const paused = Boolean(user.isPaused);
  const prefs = user.preferences || {};
  const ageRange = Array.isArray(prefs.ageRange) ? prefs.ageRange : null;

  const handleToggle = async () => {
    if (saving) return;
    setSaving(true);
    try {
      await updateUser({ isPaused: !paused });
    } finally {
      setSaving(false);
    }
  };

  const looks = user.looks || {};
  const checklist = [
    { label: 'Nickname', done: Boolean(user.name?.trim()) },
    { label: 'Age (18+)', done: Number(user.age) >= 18 },
    { label: 'City', done: Boolean(user.city?.trim()) },
    { label: 'Pronouns', done: Boolean(user.pronouns?.trim()) },
    { label: 'About / bio', done: Boolean(user.bio?.trim()) },
    { label: 'What you like', done: Boolean(user.likesSummary?.trim()) },
    { label: 'At least one photo', done: (user.photos || []).length > 0 },
    {
      label: 'Appearance details',
      done: Boolean(looks.height && looks.build && looks.style && looks.lookDescription?.trim()),
    },
  ];
  const doneCount = checklist.filter((item) => item.done).length;
  const percent = Math.round((doneCount / checklist.length) * 100);

  const criteria = [
    { icon: Heart, label: 'Looking for', value: prefs.lookingFor || 'Not specified' },
    { icon: Users, label: 'Show me', value: user.interestedIn || 'Everyone' },
    {
      icon: Clock,
      label: 'Partner age',
      value: ageRange ? `${ageRange[0]}–${ageRange[1]} years` : 'Not specified',
    },
    { icon: MapPin, label: 'City / distance', value: `${user.city || 'Not specified'} · within ${prefs.maxDistanceKm || 25} km` },
    { icon: Sparkles, label: 'Reveal pace', value: prefs.blindModeStrictness || 'Not specified' },
    { icon: Ruler, label: 'Profile completeness', value: `${percent}% complete` },
  ];

  return (
    <AppShell>
      <div className="max-w-3xl mx-auto space-y-5">
        {/* Status hero */}
        <section className="relative overflow-hidden rounded-3xl bg-[#0F172A] text-white p-6 sm:p-8 shadow-md">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0"
            style={{
              background:
                'radial-gradient(circle at 85% 15%, rgba(59,130,246,0.35), transparent 55%), radial-gradient(circle at 10% 90%, rgba(16,185,129,0.18), transparent 50%)',
            }}
          />
          <div className="relative space-y-5">
            <div className="flex items-center justify-between gap-3 flex-wrap">
              <span className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.18em] text-blue-300">
                <Clock className="w-4 h-4" aria-hidden="true" />
                Waiting Room
              </span>
              <span
                className={`inline-flex items-center gap-2 text-xs font-semibold px-3 py-1.5 rounded-full ${
                  paused ? 'bg-amber-400/15 text-amber-300' : 'bg-emerald-400/15 text-emerald-300'
                }`}
              >
                <span className={`relative flex h-2 w-2`} aria-hidden="true">
                  {!paused && <span className="absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-60 animate-ping" />}
                  <span className={`relative inline-flex rounded-full h-2 w-2 ${paused ? 'bg-amber-400' : 'bg-emerald-400'}`} />
                </span>
                {paused ? 'Paused — hidden from discovery' : 'Active — visible on Home'}
              </span>
            </div>

            <div className="space-y-2">
              <h1 className="font-display text-3xl sm:text-4xl font-semibold leading-tight">
                {paused ? 'You are paused.' : 'You are in the waiting room.'}
              </h1>
              <p className="text-sm text-slate-300 leading-relaxed max-w-lg">
                {paused
                  ? 'Your profile is saved, but it is hidden from Home, Explore, and Search until you resume. Your existing chats stay open.'
                  : `Your profile is live${user.city ? ` near ${user.city}` : ''}. People can find you on Home and send a connection request — there is no queue to wait in.`}
              </p>
            </div>

            {Boolean(user.hideFromExplore) && !paused && (
              <p className="flex items-start gap-2 text-xs text-amber-200 bg-amber-400/10 border border-amber-400/25 rounded-xl px-3.5 py-2.5">
                <EyeOff className="w-4 h-4 flex-shrink-0 mt-0.5" aria-hidden="true" />
                <span>
                  You also have “Hide from Explore &amp; Search” on in Settings, so you will not appear in discovery even while active.{' '}
                  <Link to="/settings" className="underline font-semibold">Open Settings</Link>
                </span>
              </p>
            )}

            <div className="flex flex-col sm:flex-row gap-3 pt-1">
              <button
                type="button"
                disabled={saving}
                onClick={handleToggle}
                className={`w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-3 rounded-full text-sm font-semibold min-h-[48px] transition-colors disabled:opacity-60 ${
                  paused
                    ? 'bg-white text-[#0F172A] hover:bg-slate-200'
                    : 'bg-white/10 text-white border border-white/25 hover:bg-white/20'
                }`}
              >
                {saving ? (
                  <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                ) : paused ? (
                  <Play className="w-4 h-4" aria-hidden="true" />
                ) : (
                  <Pause className="w-4 h-4" aria-hidden="true" />
                )}
                <span>{saving ? 'Saving…' : paused ? 'Resume — show my profile' : 'Pause — hide my profile'}</span>
              </button>
              <Link
                to="/dashboard"
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-3 rounded-full text-sm font-medium min-h-[48px] text-slate-200 hover:text-white hover:bg-white/10 transition-colors"
              >
                <Eye className="w-4 h-4" aria-hidden="true" />
                <span>Browse Home</span>
              </Link>
            </div>
          </div>
        </section>

        {/* 2-Hour Daily Anonymous Waiting Room Lounge */}
        <section className="card-elevated rounded-2xl p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E2E8F0] pb-4">
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <MessageSquare className="w-4 h-4 text-[#1D4ED8]" aria-hidden="true" />
                <h2 className="font-display text-2xl font-semibold text-[#0F172A]">
                  Anonymous Lounge (2 Hours Daily)
                </h2>
              </div>
              <p className="text-xs text-[#475569]">
                Open every day from <strong>8:00 PM – 10:00 PM</strong>. All participants chat anonymously using daily aliases.
              </p>
            </div>
            <div className="flex items-center gap-2">
              <span
                className={`px-3 py-1 rounded-full text-xs font-semibold ${
                  chatOpen ? 'bg-[#DCFCE7] text-[#166534]' : 'bg-[#F1F5F9] text-[#475569]'
                }`}
              >
                {chatOpen ? `Open · closes in ${countdown}` : `Locked · opens in ${countdown}`}
              </span>
              {isAdmin && !isOpen && (
                <button
                  type="button"
                  onClick={() => setAdminOverrideOpen((v) => !v)}
                  className="px-3 py-1 rounded-full bg-[#DBEAFE] text-[#1D4ED8] text-xs font-semibold"
                >
                  {adminOverrideOpen ? 'Lock Preview' : 'Admin Open'}
                </button>
              )}
            </div>
          </div>

          <ul className="grid sm:grid-cols-3 gap-2.5 text-xs text-[#475569]">
            <li className="rounded-xl bg-[#F8FAFC] border border-[#E2E8F0] p-3">
              <strong className="text-[#0F172A] block">1. Strictly 2 hours/day</strong>
              Chat opens 8:00 PM – 10:00 PM daily. Outside this window, the lounge stays locked.
            </li>
            <li className="rounded-xl bg-[#F8FAFC] border border-[#E2E8F0] p-3">
              <strong className="text-[#0F172A] block">2. 100% Anonymous</strong>
              Your identity is hidden behind a daily alias (yours today: <strong>{myAlias}</strong>).
            </li>
            <li className="rounded-xl bg-[#F8FAFC] border border-[#E2E8F0] p-3">
              <strong className="text-[#0F172A] block">3. Zero Phone Numbers</strong>
              10-digit mobile numbers and abusive language are blocked automatically.
            </li>
          </ul>

          {!chatOpen ? (
            <div className="rounded-xl bg-[#F8FAFC] border border-[#E2E8F0] p-8 text-center space-y-2">
              <Lock className="w-6 h-6 text-[#64748B] mx-auto" aria-hidden="true" />
              <p className="font-display text-lg font-semibold text-[#0F172A]">
                Anonymous chat opens at 8:00 PM
              </p>
              <p className="text-xs text-[#64748B]">
                Come back in {countdown} to join everyone live for the 2-hour anonymous session.
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              <div className="h-64 overflow-y-auto rounded-xl bg-[#F8FAFC] border border-[#E2E8F0] p-4 space-y-2.5">
                {anonMessages.length === 0 ? (
                  <p className="text-xs text-[#64748B] text-center py-16">
                    Lounge is open! Say hello anonymously as {myAlias}.
                  </p>
                ) : (
                  anonMessages.map((m) => {
                    const isMe = m.senderUid === user.id;
                    return (
                      <div key={m.id} className={`flex flex-col ${isMe ? 'items-end' : 'items-start'}`}>
                        <span className="text-[10px] font-semibold text-[#64748B] mb-0.5">
                          {isMe ? `${myAlias} (You)` : m.alias} · {m.timestamp}
                        </span>
                        <div
                          className={`max-w-[80%] px-3.5 py-2 rounded-2xl text-xs ${
                            isMe
                              ? 'bg-[#0F172A] text-white rounded-br-sm'
                              : 'bg-white border border-[#E2E8F0] text-[#0F172A] rounded-bl-sm'
                          }`}
                        >
                          {m.text}
                        </div>
                      </div>
                    );
                  })
                )}
              </div>

              {anonError && (
                <div role="alert" className="rounded-xl bg-red-50 border border-red-200 px-3 py-2 text-xs text-red-700 flex items-center gap-2">
                  <ShieldAlert className="w-4 h-4 flex-shrink-0" aria-hidden="true" />
                  <span>{anonError}</span>
                </div>
              )}

              <form onSubmit={handleSendAnon} className="flex items-center gap-2">
                <input
                  type="text"
                  value={anonDraft}
                  onChange={(e) => {
                    setAnonDraft(e.target.value);
                    if (anonError) setAnonError('');
                  }}
                  placeholder={`Message anonymously as ${myAlias}...`}
                  className="flex-1 px-4 py-2.5 rounded-full bg-[#F8FAFC] border border-[#E2E8F0] text-sm min-h-[44px]"
                />
                <button
                  type="submit"
                  aria-label="Send anonymous message"
                  className="px-5 py-2.5 rounded-full bg-[#0F172A] hover:bg-[#1E293B] text-white text-sm font-medium min-h-[44px] inline-flex items-center gap-1.5"
                >
                  <Send className="w-4 h-4" aria-hidden="true" />
                  <span>Send</span>
                </button>
              </form>
            </div>
          )}
        </section>

        <div className="grid md:grid-cols-2 gap-5">
          {/* Matching setup — real values from the user's profile/preferences */}
          <section className="card-elevated rounded-2xl p-6 space-y-4">
            <h2 className="font-display text-xl font-semibold text-[#0F172A]">Your matching setup</h2>
            <ul className="divide-y divide-[#E2E8F0]">
              {criteria.map(({ icon: Icon, label, value }) => (
                <li key={label} className="flex items-center justify-between gap-4 py-3">
                  <span className="inline-flex items-center gap-2.5 text-sm text-[#475569]">
                    <span className="w-8 h-8 rounded-lg bg-[#EFF6FF] text-[#1D4ED8] flex items-center justify-center flex-shrink-0">
                      <Icon className="w-4 h-4" aria-hidden="true" />
                    </span>
                    {label}
                  </span>
                  <span className="text-sm font-semibold text-[#0F172A] text-right">{value}</span>
                </li>
              ))}
            </ul>
            <Link to="/settings" className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#1D4ED8] hover:underline min-h-[44px]">
              <span>Change in Settings</span>
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </Link>
          </section>

          {/* Profile completeness — derived from real saved fields */}
          <section className="card-elevated rounded-2xl p-6 space-y-4">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2 className="font-display text-xl font-semibold text-[#0F172A]">Profile completeness</h2>
                <p className="text-xs text-[#64748B] mt-0.5">Complete profiles get more connection requests.</p>
              </div>
              <span className="text-sm font-bold text-[#0F172A] bg-[#F1F5F9] border border-[#E2E8F0] rounded-full px-2.5 py-1 flex-shrink-0">
                {percent}%
              </span>
            </div>
            <div className="h-2.5 rounded-full bg-[#E2E8F0] overflow-hidden" role="progressbar" aria-valuenow={percent} aria-valuemin={0} aria-valuemax={100} aria-label="Profile completeness">
              <div className="h-full rounded-full bg-[#2563EB] transition-all" style={{ width: `${percent}%` }} />
            </div>
            <ul className="space-y-2">
              {checklist.map((item) => (
                <li key={item.label} className="flex items-center gap-2.5 text-sm">
                  {item.done ? (
                    <CheckCircle2 className="w-[18px] h-[18px] text-[#166534] flex-shrink-0" aria-hidden="true" />
                  ) : (
                    <Circle className="w-[18px] h-[18px] text-[#94A3B8] flex-shrink-0" aria-hidden="true" />
                  )}
                  <span className={item.done ? 'text-[#0F172A] font-medium' : 'text-[#64748B]'}>{item.label}</span>
                  <span className="ml-auto text-xs font-medium">{item.done ? <span className="text-[#166534]">Done</span> : <span className="text-[#94A3B8]">Missing</span>}</span>
                </li>
              ))}
            </ul>
            {percent < 100 ? (
              <Link
                to="/profile?edit=about"
                className="w-full inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-[#0F172A] hover:bg-[#1E293B] text-white text-sm font-semibold min-h-[48px] transition-colors"
              >
                <span>Complete my profile</span>
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </Link>
            ) : (
              <p className="flex items-center gap-2 text-sm font-medium text-[#166534] bg-[#DCFCE7] border border-[#BBF7D0] rounded-xl px-4 py-3">
                <CheckCircle2 className="w-4 h-4 flex-shrink-0" aria-hidden="true" />
                <span>Your profile is complete.</span>
              </p>
            )}
          </section>
        </div>

        <p className="text-center text-xs text-[#64748B] leading-relaxed px-4">
          Pausing hides you from Home, Explore, and Search immediately and saves to your account — it stays paused until you resume here or in Settings.
        </p>
      </div>
    </AppShell>
  );
}
