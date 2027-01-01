import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
  ArrowLeft,
  AlertTriangle,
  Mail,
  ShieldCheck,
  Trash2,
  Loader2,
  PauseCircle,
  CheckCircle2,
} from 'lucide-react';
import { reauthenticateWithPopup } from 'firebase/auth';
import { push, ref } from 'firebase/database';
import { auth, db, googleProvider } from '../firebase';
import { useApp } from '../context/AppContext';
import AppShell from '../components/AppShell';

const LEAVE_REASONS = [
  'Found someone I connected with',
  'Not enough active people near me',
  'Privacy or safety concern',
  'Onboarding or questions felt too long',
  'Taking a break from dating apps',
  'Other',
];

const SAFETY_RATINGS = [
  'Yes, felt completely safe',
  'Mostly safe',
  'Could be improved',
];

export default function DeleteAccountPage() {
  const { user, updateUser, deleteAccount } = useApp();
  const navigate = useNavigate();

  // Steps: 1 = Exit Questions, 2 = Are You Sure, 3 = Last Chance, 4 = Email Verification & Final Delete
  const [step, setStep] = useState(1);
  const [reason, setReason] = useState('');
  const [safetyRating, setSafetyRating] = useState('');
  const [improvement, setImprovement] = useState('');

  const [confirmText, setConfirmText] = useState('');
  const [sendingCode, setSendingCode] = useState(false);
  const [codeSent, setCodeSent] = useState(false);
  const [challenge, setChallenge] = useState(null);
  const [codeInput, setCodeInput] = useState('');
  const [verifyingCode, setVerifyingCode] = useState(false);
  const [verified, setVerified] = useState(false);
  const [emailUnavailable, setEmailUnavailable] = useState(false);

  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState('');

  const handleSaveFeedbackAndNext = async () => {
    setError('');
    if (!reason || !safetyRating) {
      setError('Please answer the first two questions so we can improve unblur.');
      return;
    }
    if (db) {
      try {
        await push(ref(db, 'deletionFeedback'), {
          reason,
          safetyRating,
          improvement: improvement.trim(),
          createdAt: Date.now(),
        });
      } catch {
        // Non-blocking feedback save
      }
    }
    setStep(2);
  };

  const handlePauseInstead = async () => {
    await updateUser({ isPaused: true, hideFromExplore: true });
    navigate('/settings');
  };

  const handleSendEmailCode = async () => {
    setError('');
    setSendingCode(true);
    try {
      const token = auth?.currentUser ? await auth.currentUser.getIdToken() : '';
      const res = await fetch('/api/auth/send-delete-code', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        if (res.status === 503 || res.status === 502) {
          setEmailUnavailable(true);
        }
        throw new Error(data.error || 'Could not send verification email.');
      }
      setChallenge({ expiresAt: data.expiresAt, signature: data.signature });
      setCodeSent(true);
      setEmailUnavailable(false);
    } catch (err) {
      setError(err?.message || 'Failed to send verification email.');
    } finally {
      setSendingCode(false);
    }
  };

  const handleVerifyEmailCode = async () => {
    setError('');
    if (!codeInput.trim()) {
      setError('Enter the 6-digit code sent to your email.');
      return;
    }
    setVerifyingCode(true);
    try {
      const token = auth?.currentUser ? await auth.currentUser.getIdToken() : '';
      const res = await fetch('/api/auth/verify-delete-code', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({
          code: codeInput.trim(),
          expiresAt: challenge?.expiresAt,
          signature: challenge?.signature,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.verified) {
        throw new Error(data.error || 'Invalid verification code.');
      }
      setVerified(true);
    } catch (err) {
      setError(err?.message || 'Verification failed.');
    } finally {
      setVerifyingCode(false);
    }
  };

  const handleGoogleReauth = async () => {
    setError('');
    if (!auth?.currentUser || !googleProvider) {
      setVerified(true);
      return;
    }
    setVerifyingCode(true);
    try {
      await reauthenticateWithPopup(auth.currentUser, googleProvider);
      setVerified(true);
    } catch (err) {
      setError(err?.message || 'Google verification failed. Please try again.');
    } finally {
      setVerifyingCode(false);
    }
  };

  const handleFinalDelete = async () => {
    if (!verified) return;
    setError('');
    setDeleting(true);
    try {
      await deleteAccount();
      navigate('/');
    } catch (err) {
      setError(err?.message || 'Could not complete account deletion. Please try again.');
      setDeleting(false);
    }
  };

  return (
    <AppShell>
      <div className="max-w-xl mx-auto space-y-6">
        <div className="flex items-center justify-between">
          <Link
            to="/settings"
            className="inline-flex items-center gap-2 text-sm font-medium text-[#475569] hover:text-[#0F172A] min-h-[44px]"
          >
            <ArrowLeft className="w-4 h-4" aria-hidden="true" />
            <span>Back to Settings</span>
          </Link>
          <span className="text-xs font-semibold text-[#64748B]">Step {step} of 4</span>
        </div>

        <AnimatePresence mode="wait">
          <motion.div
            key={step}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            transition={{ duration: 0.2 }}
            className="card-elevated rounded-2xl p-6 sm:p-8 space-y-6"
          >
            {error && (
              <p role="alert" className="text-xs font-medium text-red-700 bg-red-50 border border-red-200 rounded-xl px-4 py-3">
                {error}
              </p>
            )}

            {step === 1 && (
              <div className="space-y-5">
                <div className="space-y-1">
                  <h1 className="font-display text-2xl sm:text-3xl font-semibold text-[#0F172A]">
                    Before you go, why are you leaving?
                  </h1>
                  <p className="text-sm text-[#475569]">
                    Answer 3 quick questions to help us make unblur better.
                  </p>
                </div>

                <div className="space-y-2">
                  <p className="text-xs font-semibold uppercase tracking-wider text-[#64748B]">
                    1. Main reason for leaving *
                  </p>
                  <div className="grid gap-2">
                    {LEAVE_REASONS.map((opt) => (
                      <button
                        key={opt}
                        type="button"
                        onClick={() => setReason(opt)}
                        className={`text-left px-4 py-3 rounded-xl border text-sm transition-colors ${
                          reason === opt
                            ? 'bg-[#0F172A] text-white border-[#0F172A] font-medium'
                            : 'bg-[#F8FAFC] text-[#0F172A] border-[#E2E8F0] hover:border-[#0F172A]'
                        }`}
                      >
                        {opt}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="space-y-2">
                  <p className="text-xs font-semibold uppercase tracking-wider text-[#64748B]">
                    2. Did you feel safe &amp; respected on unblur? *
                  </p>
                  <div className="grid sm:grid-cols-3 gap-2">
                    {SAFETY_RATINGS.map((opt) => (
                      <button
                        key={opt}
                        type="button"
                        onClick={() => setSafetyRating(opt)}
                        className={`px-3 py-2.5 rounded-xl border text-xs font-medium transition-colors ${
                          safetyRating === opt
                            ? 'bg-[#0F172A] text-white border-[#0F172A]'
                            : 'bg-[#F8FAFC] text-[#0F172A] border-[#E2E8F0] hover:border-[#0F172A]'
                        }`}
                      >
                        {opt}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="space-y-1.5">
                  <label htmlFor="del-improve" className="block text-xs font-semibold uppercase tracking-wider text-[#64748B]">
                    3. How can we improve unblur? (Optional)
                  </label>
                  <textarea
                    id="del-improve"
                    rows={3}
                    value={improvement}
                    onChange={(e) => setImprovement(e.target.value)}
                    placeholder="Share anything you wish was better..."
                    className="w-full px-3.5 py-2.5 rounded-xl bg-[#F8FAFC] border border-[#E2E8F0] text-sm"
                  />
                </div>

                <div className="flex justify-end">
                  <button
                    type="button"
                    onClick={handleSaveFeedbackAndNext}
                    className="px-6 py-2.5 rounded-full bg-[#0F172A] hover:bg-[#1E293B] text-white text-sm font-medium min-h-[44px]"
                  >
                    Continue
                  </button>
                </div>
              </div>
            )}

            {step === 2 && (
              <div className="space-y-5">
                <div className="flex items-start gap-3">
                  <AlertTriangle className="w-6 h-6 text-amber-600 flex-shrink-0 mt-0.5" aria-hidden="true" />
                  <div className="space-y-1">
                    <h1 className="font-display text-2xl sm:text-3xl font-semibold text-[#0F172A]">
                      Please confirm — are you sure you want to delete?
                    </h1>
                    <p className="text-sm text-[#475569]">
                      Deleting your account will permanently erase your profile, onboarding answers, photos, connections, and all DMs.
                    </p>
                  </div>
                </div>

                <div className="rounded-xl bg-[#F8FAFC] border border-[#E2E8F0] p-4 space-y-2 text-xs text-[#475569]">
                  <p className="font-semibold text-[#0F172A]">Want a break instead?</p>
                  <p>You can pause discovery and hide your profile without losing your account or matches.</p>
                  <button
                    type="button"
                    onClick={handlePauseInstead}
                    className="inline-flex items-center gap-1.5 mt-1 px-4 py-2 rounded-full bg-white border border-[#E2E8F0] hover:bg-[#F1F5F9] text-xs font-semibold text-[#0F172A]"
                  >
                    <PauseCircle className="w-4 h-4" aria-hidden="true" />
                    <span>Pause my account instead</span>
                  </button>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
                  <button
                    type="button"
                    onClick={() => setStep(1)}
                    className="px-4 py-2.5 rounded-full border border-[#E2E8F0] text-sm font-medium text-[#475569] min-h-[44px]"
                  >
                    Back
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setError('');
                      setStep(3);
                    }}
                    className="px-6 py-2.5 rounded-full bg-red-600 hover:bg-red-700 text-white text-sm font-medium min-h-[44px]"
                  >
                    Yes, I&apos;m sure — continue
                  </button>
                </div>
              </div>
            )}

            {step === 3 && (
              <div className="space-y-5">
                <div className="space-y-1">
                  <span className="inline-block px-2.5 py-0.5 rounded-full bg-red-100 text-red-700 text-xs font-semibold">
                    Last Chance
                  </span>
                  <h1 className="font-display text-2xl sm:text-3xl font-semibold text-red-950">
                    Last chance before permanent deletion
                  </h1>
                  <p className="text-sm text-red-800">
                    Once you complete email verification in the next step and delete your account, your data can never be recovered.
                  </p>
                </div>

                <div className="space-y-1.5">
                  <label htmlFor="last-chance-delete" className="block text-xs font-semibold text-[#0F172A]">
                    Type <span className="font-mono bg-[#F1F5F9] px-1.5 py-0.5 rounded">DELETE</span> to proceed to email verification:
                  </label>
                  <input
                    id="last-chance-delete"
                    type="text"
                    value={confirmText}
                    onChange={(e) => setConfirmText(e.target.value)}
                    placeholder="Type DELETE"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-[#F8FAFC] border border-[#E2E8F0] text-sm min-h-[44px]"
                  />
                </div>

                <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
                  <button
                    type="button"
                    onClick={() => setStep(2)}
                    className="px-4 py-2.5 rounded-full border border-[#E2E8F0] text-sm font-medium text-[#475569] min-h-[44px]"
                  >
                    Back
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      if (confirmText.trim().toUpperCase() !== 'DELETE') {
                        setError('Please type DELETE to continue.');
                        return;
                      }
                      setError('');
                      setStep(4);
                    }}
                    className="px-6 py-2.5 rounded-full bg-red-600 hover:bg-red-700 text-white text-sm font-medium min-h-[44px]"
                  >
                    Continue to Email Verification
                  </button>
                </div>
              </div>
            )}

            {step === 4 && (
              <div className="space-y-5">
                <div className="space-y-1">
                  <h1 className="font-display text-2xl sm:text-3xl font-semibold text-[#0F172A]">
                    Verify your email before final deletion
                  </h1>
                  <p className="text-sm text-[#475569]">
                    We will send a 6-digit verification code to{' '}
                    <strong className="text-[#0F172A]">{user.email || 'your Google email'}</strong>.
                  </p>
                </div>

                {!verified ? (
                  <div className="space-y-4">
                    {!codeSent ? (
                      <button
                        type="button"
                        disabled={sendingCode}
                        onClick={handleSendEmailCode}
                        className="w-full py-3 px-4 rounded-xl bg-[#0F172A] hover:bg-[#1E293B] disabled:opacity-60 text-white text-sm font-medium min-h-[48px] flex items-center justify-center gap-2"
                      >
                        {sendingCode ? (
                          <>
                            <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                            <span>Sending verification email...</span>
                          </>
                        ) : (
                          <>
                            <Mail className="w-4 h-4" aria-hidden="true" />
                            <span>Send Verification Email</span>
                          </>
                        )}
                      </button>
                    ) : (
                      <div className="space-y-3">
                        <p className="text-xs font-medium text-[#166534] bg-[#DCFCE7] px-3 py-2 rounded-lg">
                          Verification code sent to {user.email}. Check your inbox (and spam folder).
                        </p>
                        <div className="flex gap-2">
                          <input
                            type="text"
                            inputMode="numeric"
                            maxLength={6}
                            value={codeInput}
                            onChange={(e) => setCodeInput(e.target.value)}
                            placeholder="6-digit code"
                            className="flex-1 px-3.5 py-2.5 rounded-xl bg-[#F8FAFC] border border-[#E2E8F0] text-sm tracking-widest min-h-[44px]"
                          />
                          <button
                            type="button"
                            disabled={verifyingCode}
                            onClick={handleVerifyEmailCode}
                            className="px-5 py-2.5 rounded-xl bg-[#0F172A] text-white text-sm font-medium min-h-[44px]"
                          >
                            {verifyingCode ? 'Checking...' : 'Verify'}
                          </button>
                        </div>
                      </div>
                    )}

                    {emailUnavailable && (
                      <div className="pt-2 border-t border-[#E2E8F0] space-y-2">
                        <p className="text-xs text-[#64748B]">
                          Or verify directly with your Google account:
                        </p>
                        <button
                          type="button"
                          disabled={verifyingCode}
                          onClick={handleGoogleReauth}
                          className="w-full py-2.5 px-4 rounded-xl border border-[#E2E8F0] bg-white hover:bg-[#F8FAFC] text-sm font-medium text-[#0F172A] min-h-[44px] flex items-center justify-center gap-2"
                        >
                          <ShieldCheck className="w-4 h-4 text-[#1D4ED8]" aria-hidden="true" />
                          <span>Verify with Google Re-Authentication</span>
                        </button>
                      </div>
                    )}
                  </div>
                ) : (
                  <div className="p-3.5 rounded-xl bg-[#DCFCE7] border border-emerald-200 text-[#166534] text-xs font-semibold flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 flex-shrink-0" aria-hidden="true" />
                    <span>Identity verified. All personal data &amp; photos will be erased; only safety reports made against you (if any) are retained.</span>
                  </div>
                )}

                <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-[#E2E8F0]">
                  <button
                    type="button"
                    disabled={deleting}
                    onClick={() => setStep(3)}
                    className="px-4 py-2.5 rounded-full border border-[#E2E8F0] text-sm font-medium text-[#475569] min-h-[44px]"
                  >
                    Back
                  </button>
                  <button
                    type="button"
                    disabled={!verified || deleting}
                    onClick={handleFinalDelete}
                    className="inline-flex items-center gap-2 px-6 py-2.5 rounded-full bg-red-600 hover:bg-red-700 disabled:opacity-40 text-white text-sm font-semibold min-h-[44px]"
                  >
                    {deleting ? (
                      <>
                        <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                        <span>Deleting all data...</span>
                      </>
                    ) : (
                      <>
                        <Trash2 className="w-4 h-4" aria-hidden="true" />
                        <span>Permanently Delete My Account</span>
                      </>
                    )}
                  </button>
                </div>
              </div>
            )}
          </motion.div>
        </AnimatePresence>
      </div>
    </AppShell>
  );
}
