import { useState } from 'react';
import { Link, Navigate, useNavigate, useSearchParams } from 'react-router-dom';
import { ShieldCheck, Lock, EyeOff, UserCheck, Sparkles } from 'lucide-react';
import { useApp } from '../context/AppContext';
import UnblurLogo from '../components/UnblurLogo';
import StepperCard from '../components/StepperCard';
import AmbientHeartsBg from '../components/AmbientHeartsBg';

export default function AuthPage() {
  const [searchParams] = useSearchParams();
  const isRegister = searchParams.get('mode') === 'register';
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const { user, isAuthenticated, signInWithGoogle, adminSkip } = useApp();
  const navigate = useNavigate();

  const handleAdminSkip = () => {
    adminSkip();
    navigate('/dashboard');
  };

  const handleGoogleAuth = async () => {
    setError('');
    if (/Instagram|FBAN|FBAV|Line\/|; wv\)/.test(navigator.userAgent)) {
      setError('Google blocks sign-in inside this app. Open this page in Chrome or Safari.');
      return;
    }
    setLoading(true);
    try {
      await signInWithGoogle();
    } catch (err) {
      setError(err?.message || 'Google sign-in failed. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  if (isAuthenticated) {
    return <Navigate to={user.onboardingComplete ? '/dashboard' : '/onboarding'} replace />;
  }

  return (
    <div className="min-h-screen overflow-y-auto bg-[#F8FAFC] text-[#0F172A] flex flex-col relative">
      <AmbientHeartsBg dense />

      <header className="border-b border-[#E2E8F0] bg-white/95 backdrop-blur-sm sticky top-0 z-20">
        <div className="max-w-6xl w-full mx-auto px-4 sm:px-6 h-16 flex items-center justify-between">
          <Link to="/" className="hover:opacity-90 transition-opacity">
            <UnblurLogo size={30} />
          </Link>
          <div className="flex items-center gap-3">
            <Link to="/" className="text-sm font-medium text-[#475569] hover:text-[#0F172A] px-3 py-2 rounded-lg min-h-[44px] flex items-center">
              Home
            </Link>
            <Link to="/safety" className="text-sm font-medium text-[#475569] hover:text-[#0F172A] px-3 py-2 rounded-lg min-h-[44px] flex items-center">
              Safety Centre
            </Link>
          </div>
        </div>
      </header>

      <main className="flex-1 relative z-10">
        <section className="max-w-6xl w-full mx-auto px-4 sm:px-6 py-10 md:py-16 grid lg:grid-cols-12 gap-10 items-center">
          {/* Left: Professional Stepper Card */}
          <div className="lg:col-span-6 flex flex-col items-center lg:items-start space-y-5">
            <div className="max-w-[420px] w-full space-y-2">
              <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-[#DBEAFE] text-[#1D4ED8] text-xs font-medium">
                <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
                Personality before appearance
              </span>
              <h1 className="font-display text-3xl sm:text-4xl font-semibold text-[#0F172A]">
                How unblur works
              </h1>
              <p className="text-sm text-[#475569]">
                Three verified steps before any photo is ever revealed.
              </p>
            </div>
            <StepperCard />
          </div>

          {/* Right: Clean Slate-900 Sign-In Card */}
          <div className="order-first lg:order-none lg:col-span-6 flex justify-center lg:justify-end">
            <div className="bg-white border border-[#E2E8F0] rounded-xl p-7 sm:p-8 max-w-md w-full space-y-6 shadow-[0_8px_24px_rgba(15,23,42,0.06)]">
              <div className="space-y-2">
                <div className="w-10 h-10 rounded-lg bg-[#0F172A] text-white flex items-center justify-center">
                  <Lock className="w-4 h-4" aria-hidden="true" />
                </div>
                <h2 className="font-display text-2xl font-semibold text-[#0F172A]">
                  {isRegister ? 'Create your account' : 'Sign in to unblur'}
                </h2>
                <p className="text-sm text-[#475569] leading-relaxed">
                  Google authentication only, followed by mandatory profile and live selfie verification.
                </p>
              </div>

              {error && (
                <p role="alert" className="text-sm text-red-700 bg-red-50 border border-red-200 rounded-lg px-3.5 py-2.5">
                  {error}
                </p>
              )}

              <button
                type="button"
                disabled={loading}
                onClick={handleGoogleAuth}
                className="w-full py-3 px-4 rounded-lg bg-[#0F172A] hover:bg-[#1E293B] disabled:opacity-50 text-white font-medium text-sm min-h-[44px] flex items-center justify-center gap-3 transition-colors"
              >
                <span className="w-5 h-5 rounded-full bg-white flex items-center justify-center">
                  <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" aria-hidden="true">
                    <path fill="#EA4335" d="M12 5c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 1.49 14.97 0 12 0 7.31 0 3.26 2.69 1.29 6.61l3.66 2.84C5.82 6.86 8.66 5 12 5z" />
                    <path fill="#4285F4" d="M23.49 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58l3.7 2.87c2.16-2 3.72-4.94 3.72-8.69z" />
                    <path fill="#FBBC05" d="M4.95 14.55A7.01 7.01 0 0 1 4.58 12c0-.88.15-1.74.37-2.55L1.29 6.61A11.96 11.96 0 0 0 0 12c0 1.93.46 3.75 1.29 5.39l3.66-2.84z" />
                    <path fill="#34A853" d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.7-2.87c-1.08.72-2.45 1.16-4.23 1.16-3.34 0-6.18-1.86-7.05-4.45l-3.66 2.84C3.26 21.31 7.31 24 12 24z" />
                  </svg>
                </span>
                <span>{loading ? 'Connecting to Google...' : 'Continue with Google'}</span>
              </button>

              <div className="flex items-center gap-2 text-xs text-[#475569] bg-[#F8FAFC] border border-[#E2E8F0] rounded-lg p-3">
                <ShieldCheck className="w-4 h-4 text-[#166534] flex-shrink-0" aria-hidden="true" />
                <span>Your Google email is never shown to other users.</span>
              </div>

              <div className="pt-2 border-t border-[#E2E8F0] flex items-center justify-between text-xs">
                <Link to="/" className="text-[#475569] hover:text-[#0F172A]">
                  Back to home
                </Link>
                <button
                  type="button"
                  onClick={handleAdminSkip}
                  className="text-[#1D4ED8] hover:underline font-semibold"
                >
                  Admin Skip (Dev Only)
                </button>
              </div>
            </div>
          </div>
        </section>

        {/* Scrollable Trust & Privacy Highlights */}
        <section className="max-w-6xl w-full mx-auto px-4 sm:px-6 pb-16">
          <div className="grid md:grid-cols-3 gap-5">
            <div className="card-elevated rounded-xl p-6 space-y-2">
              <UserCheck className="w-5 h-5 text-[#166534]" aria-hidden="true" />
              <h3 className="font-display text-lg font-semibold text-[#0F172A]">Real People Only</h3>
              <p className="text-xs text-[#475569] leading-relaxed">
                Google sign-in, with a photo check to discourage fake accounts.
              </p>
            </div>
            <div className="card-elevated rounded-xl p-6 space-y-2">
              <EyeOff className="w-5 h-5 text-[#1D4ED8]" aria-hidden="true" />
              <h3 className="font-display text-lg font-semibold text-[#0F172A]">Blind by default</h3>
              <p className="text-xs text-[#475569] leading-relaxed">
                Photos stay hidden until both people agree to reveal.
              </p>
            </div>
            <div className="card-elevated rounded-xl p-6 space-y-2">
              <ShieldCheck className="w-5 h-5 text-[#0F172A]" aria-hidden="true" />
              <h3 className="font-display text-lg font-semibold text-[#0F172A]">You Control Every Step</h3>
              <p className="text-xs text-[#475569] leading-relaxed">
                Block, report, or revoke photo access from any conversation with zero friction.
              </p>
            </div>
          </div>
        </section>
      </main>
    </div>
  );
}
