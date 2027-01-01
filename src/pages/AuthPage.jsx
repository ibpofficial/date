import { useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { Capacitor } from '@capacitor/core';
import { motion } from 'framer-motion';
import { Loader2, Smile, Heart, ShieldCheck } from 'lucide-react';
import { useApp } from '../context/AppContext';
import UnblurLogo from '../components/UnblurLogo';
import AmbientHeartsBg from '../components/AmbientHeartsBg';

export default function AuthPage() {
  const [authMode, setAuthMode] = useState('login');
  const [aiConsent, setAiConsent] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const { user, isAuthenticated, authLoading, signInWithGoogle } = useApp();
  const navigate = useNavigate();

  const isNative = Capacitor.isNativePlatform();
  const isInAppBrowser =
    !isNative && /Instagram|FBAN|FBAV|Line\/|; wv\)/.test(navigator.userAgent);

  const handleGoogleAuth = async () => {
    setError('');
    if (isInAppBrowser) {
      setError('Google sign-in is blocked inside this app. Please open this page in Chrome or Safari.');
      return;
    }
    if (authMode === 'signup' && !aiConsent) {
      setError('Please confirm that you understand messages are checked for abuse, including by AI.');
      return;
    }
    setLoading(true);
    try {
      await signInWithGoogle(authMode, { aiModerationConsent: aiConsent });
    } catch (err) {
      const code = err?.code || '';
      if (code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request') {
        setError('Sign-in popup was closed. Please try again.');
      } else if (code === 'auth/unauthorized-domain') {
        setError('This domain is not authorized in Firebase Console → Authentication → Settings → Authorized domains.');
      } else if (code === 'auth/network-request-failed') {
        setError('Network error. Check your connection and try again.');
      } else {
        setError(err?.message || 'Google sign-in failed. Please try again.');
      }
    } finally {
      setLoading(false);
    }
  };

  if (authLoading) {
    return (
      <div className="h-[100dvh] w-full bg-[#F8FAFC] flex items-center justify-center">
        <Loader2 className="w-7 h-7 animate-spin text-[#0F172A]" aria-label="Loading" />
      </div>
    );
  }

  if (isAuthenticated) {
    return <Navigate to={user.onboardingComplete ? '/dashboard' : '/onboarding'} replace />;
  }

  return (
    <main
      className="h-[100dvh] w-full overflow-hidden bg-[#F8FAFC] text-[#0F172A] flex flex-col items-center justify-between px-6 py-7 relative"
      style={{
        backgroundImage:
          'radial-gradient(circle at 20% 18%, rgba(251, 113, 133, 0.12), transparent 42%), radial-gradient(circle at 82% 80%, rgba(59, 130, 246, 0.12), transparent 45%)',
      }}
    >
      <AmbientHeartsBg />
      <div />

      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.35, ease: 'easeOut' }}
        className="w-full max-w-[340px] flex flex-col items-center text-center space-y-5 relative z-10"
      >
        <UnblurLogo size={44} />

        {/* Tagline directly on the background — no box */}
        <motion.div
          initial={{ opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45, delay: 0.06 }}
          className="space-y-1 px-2"
        >
          <p className="font-display text-2xl sm:text-[26px] font-semibold leading-tight tracking-tight bg-gradient-to-r from-[#0F172A] via-[#E11D48] to-[#2563EB] bg-clip-text text-transparent">
            20&apos;s mai 90&apos;s walla pyaar
          </p>
          <p className="font-display text-base font-medium text-[#475569] inline-flex items-center justify-center gap-1.5">
            <motion.span
              animate={{ rotate: [0, 12, -10, 0], scale: [1, 1.18, 1] }}
              transition={{ duration: 2.6, repeat: Infinity, ease: 'easeInOut' }}
              className="inline-flex items-center gap-1"
              aria-hidden="true"
            >
              <Smile className="w-4 h-4 text-amber-500" />
              <Heart className="w-3.5 h-3.5 text-rose-500 fill-rose-500" />
            </motion.span>
            <span>karke to dekho</span>
          </p>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4, delay: 0.16 }}
          className="space-y-2 px-2"
        >
          <div className="flex flex-wrap items-center justify-center gap-2">
            <span className="inline-flex items-center px-3 py-1 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-700 text-[11px] font-semibold">
              Always Free
            </span>
            <span className="inline-flex items-center px-3 py-1 rounded-full bg-sky-50 border border-sky-200 text-sky-700 text-[11px] font-semibold">
              Non-Profit
            </span>
          </div>
          <p className="text-[13px] font-medium text-[#475569] inline-flex items-center justify-center gap-1.5">
            <ShieldCheck className="w-3.5 h-3.5 text-[#1D4ED8] flex-shrink-0" aria-hidden="true" />
            <span>Privacy and love is our aim</span>
            <Heart className="w-3.5 h-3.5 text-rose-500 fill-rose-500 flex-shrink-0" aria-hidden="true" />
          </p>
        </motion.div>

        {isInAppBrowser && (
          <p role="alert" className="w-full text-xs text-amber-900 bg-amber-50 border border-amber-200 rounded-lg px-3 py-2.5">
            Open in Chrome or Safari to sign in with Google.
          </p>
        )}

        {error && (
          <p role="alert" className="w-full text-xs text-red-700 bg-red-50 border border-red-200 rounded-lg px-3 py-2.5">
            {error}
          </p>
        )}

        <div className="w-full space-y-3 pt-1">
          <div className="w-full p-1 rounded-full bg-white/85 backdrop-blur-md border border-[#E2E8F0] grid grid-cols-2 shadow-xs">
            <button
              type="button"
              onClick={() => {
                setAuthMode('login');
                setError('');
              }}
              className={`py-2 rounded-full text-xs font-semibold transition-all ${
                authMode === 'login'
                  ? 'bg-[#0F172A] text-white shadow-xs'
                  : 'text-[#64748B] hover:text-[#0F172A]'
              }`}
            >
              Log in
            </button>
            <button
              type="button"
              onClick={() => {
                setAuthMode('signup');
                setError('');
              }}
              className={`py-2 rounded-full text-xs font-semibold transition-all ${
                authMode === 'signup'
                  ? 'bg-[#0F172A] text-white shadow-xs'
                  : 'text-[#64748B] hover:text-[#0F172A]'
              }`}
            >
              Sign up
            </button>
          </div>

          {authMode === 'signup' && (
            <label className="flex items-start gap-2.5 text-left text-xs text-[#475569] bg-white/85 border border-[#E2E8F0] rounded-xl px-3.5 py-2.5 cursor-pointer">
              <input
                type="checkbox"
                checked={aiConsent}
                onChange={(e) => {
                  setAiConsent(e.target.checked);
                  if (error) setError('');
                }}
                className="mt-0.5 w-4 h-4 accent-[#0F172A] flex-shrink-0"
              />
              <span>
                I understand that messages are automatically checked for abuse and safety, including by AI.
              </span>
            </label>
          )}

          <motion.button
            type="button"
            whileTap={{ scale: 0.98 }}
            disabled={loading}
            onClick={handleGoogleAuth}
            className="w-full py-3 px-4 rounded-2xl bg-[#0F172A] hover:bg-[#1E293B] disabled:opacity-60 text-white font-medium text-sm min-h-[50px] flex items-center justify-center gap-3 transition-colors shadow-md shadow-slate-900/10"
          >
            {loading ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                <span>{authMode === 'signup' ? 'Creating account...' : 'Logging in...'}</span>
              </>
            ) : (
              <>
                <span className="w-5 h-5 rounded-full bg-white flex items-center justify-center flex-shrink-0">
                  <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" aria-hidden="true">
                    <path fill="#EA4335" d="M12 5c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 1.49 14.97 0 12 0 7.31 0 3.26 2.69 1.29 6.61l3.66 2.84C5.82 6.86 8.66 5 12 5z" />
                    <path fill="#4285F4" d="M23.49 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58l3.7 2.87c2.16-2 3.72-4.94 3.72-8.69z" />
                    <path fill="#FBBC05" d="M4.95 14.55A7.01 7.01 0 0 1 4.58 12c0-.88.15-1.74.37-2.55L1.29 6.61A11.96 11.96 0 0 0 0 12c0 1.93.46 3.75 1.29 5.39l3.66-2.84z" />
                    <path fill="#34A853" d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.7-2.87c-1.08.72-2.45 1.16-4.23 1.16-3.34 0-6.18-1.86-7.05-4.45l-3.66 2.84C3.26 21.31 7.31 24 12 24z" />
                  </svg>
                </span>
                <span>{authMode === 'signup' ? 'Sign up with Google' : 'Log in with Google'}</span>
              </>
            )}
          </motion.button>
        </div>

        <p className="text-xs font-medium text-[#64748B]">18+ only</p>
      </motion.div>

      <footer className="flex items-center gap-5 text-xs text-[#64748B] relative z-10">
        <Link to="/safety" className="hover:text-[#0F172A] py-2">
          Safety
        </Link>
        <Link to="/safety" className="hover:text-[#0F172A] py-2">
          Privacy
        </Link>
      </footer>
    </main>
  );
}
