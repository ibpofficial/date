import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Lock, MessageSquare, ShieldCheck, Brain, EyeOff, ArrowRight, BadgeCheck, Download } from 'lucide-react';
import UnblurLogo from '../components/UnblurLogo';
import AmbientHeartsBg from '../components/AmbientHeartsBg';
import { usePwaInstall } from '../hooks/usePwaInstall';

export default function LandingPage() {
  const { isInstalled, showInstructions, triggerInstall } = usePwaInstall();

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-[#0F172A] flex flex-col relative">
      <AmbientHeartsBg />
      <header className="border-b border-[#E2E8F0] bg-white/95 backdrop-blur-sm sticky top-0 z-30">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between">
          <Link to="/" className="hover:opacity-90 transition-opacity">
            <UnblurLogo size={32} />
          </Link>
          <div className="flex items-center gap-3">
            <Link
              to="/safety"
              className="text-sm font-medium text-[#475569] hover:text-[#0F172A] px-3 py-2 rounded-lg min-h-[44px] flex items-center"
            >
              Safety Centre
            </Link>
            <Link
              to="/auth"
              className="text-sm font-medium bg-[#0F172A] hover:bg-[#1E293B] text-white px-5 py-2 rounded-lg min-h-[44px] flex items-center transition-colors"
            >
              Sign in
            </Link>
          </div>
        </div>
      </header>

      <main className="flex-1 relative z-10">
        {/* Hero */}
        <section className="max-w-6xl mx-auto px-4 sm:px-6 py-14 md:py-24 grid md:grid-cols-12 gap-12 items-center">
          <div className="md:col-span-6 space-y-6">
            <span className="inline-block px-3 py-1 rounded-full bg-[#DBEAFE] text-[#1D4ED8] text-xs font-medium">
              Personality before appearance
            </span>
            <h1 className="font-display text-5xl sm:text-6xl font-semibold leading-[1.06] tracking-tight text-[#0F172A]">
              Meet the person, not the picture.
            </h1>
            <p className="text-lg text-[#475569] max-w-xl leading-relaxed">
              unblur pairs you through real-life situational questions and unhurried conversations. Photos stay server-blurred until both of you consent.
            </p>
            <div className="flex flex-wrap gap-3 pt-2">
              <Link
                to="/auth?mode=register"
                className="px-6 py-3 rounded-lg bg-[#0F172A] hover:bg-[#1E293B] text-white font-medium text-sm min-h-[44px] inline-flex items-center gap-2 transition-colors"
              >
                <span>Create Account</span>
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </Link>
              <Link
                to="/auth"
                className="px-6 py-3 rounded-lg border border-[#E2E8F0] bg-white hover:bg-[#F1F5F9] text-[#0F172A] font-medium text-sm min-h-[44px] inline-flex items-center transition-colors"
              >
                Sign in with Google
              </Link>
              {!isInstalled && (
                <button
                  type="button"
                  onClick={triggerInstall}
                  className="px-5 py-3 rounded-lg border border-[#E2E8F0] bg-white hover:bg-[#F1F5F9] text-[#0F172A] font-medium text-sm min-h-[44px] inline-flex items-center gap-2 transition-colors"
                >
                  <Download className="w-4 h-4" aria-hidden="true" />
                  <span>Download App</span>
                </button>
              )}
            </div>
            {showInstructions && !isInstalled && (
              <p className="text-xs text-[#475569] bg-white border border-[#E2E8F0] rounded-lg p-3 max-w-md">
                <strong>Install on Mobile or PC:</strong> In Chrome or Edge, click the <strong>Install</strong> icon in the address bar (PC) or tap <strong>Menu (⋮) → Install app</strong> (Android) / <strong>Share → Add to Home Screen</strong> (iOS).
              </p>
            )}
          </div>

          {/* Interactive preview card */}
        </section>

        {/* Three Pillars */}
        <section className="border-t border-[#E2E8F0] bg-white">
          <div className="max-w-6xl mx-auto px-4 sm:px-6 py-16 space-y-10">
            <div className="max-w-xl space-y-2">
              <h2 className="font-display text-3xl sm:text-4xl font-semibold text-[#0F172A]">
                Three pillars behind every connection.
              </h2>
              <p className="text-sm text-[#475569]">
                No swiping on thumbnails, no fake profiles, and zero pressure to reveal.
              </p>
            </div>

            <div className="grid md:grid-cols-3 gap-6">
              <div className="bg-[#F8FAFC] border border-[#E2E8F0] rounded-xl p-6 space-y-3">
                <Brain className="w-5 h-5 text-[#0F172A]" aria-hidden="true" />
                <h3 className="font-display text-xl font-semibold">Personality First</h3>
                <p className="text-sm text-[#475569] leading-relaxed">
                  28 lifestyle and situational questions help us match you by communication style and values.
                </p>
              </div>

              <div className="bg-[#F8FAFC] border border-[#E2E8F0] rounded-xl p-6 space-y-3">
                <MessageSquare className="w-5 h-5 text-[#1D4ED8]" aria-hidden="true" />
                <h3 className="font-display text-xl font-semibold">Trust Before Connection</h3>
                <p className="text-sm text-[#475569] leading-relaxed">
                  Google sign-in, with a photo check to discourage fake accounts.
                </p>
              </div>

              <div className="bg-[#F8FAFC] border border-[#E2E8F0] rounded-xl p-6 space-y-3">
                <ShieldCheck className="w-5 h-5 text-[#166534]" aria-hidden="true" />
                <h3 className="font-display text-xl font-semibold">Mutual Consent Reveal</h3>
                <p className="text-sm text-[#475569] leading-relaxed">
                  Only non-identifying silhouettes are visible until both people explicitly confirm a reveal.
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* Privacy CTA */}
        <section className="border-t border-[#E2E8F0]">
          <div className="max-w-6xl mx-auto px-4 sm:px-6 py-14 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
            <div className="space-y-2 max-w-xl">
              <div className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#166534]">
                <EyeOff className="w-4 h-4" aria-hidden="true" />
                <span>Zero-Leak Architecture</span>
              </div>
              <h2 className="font-display text-3xl font-semibold text-[#0F172A]">
                Ready for real talk?
              </h2>
              <p className="text-sm text-[#475569]">
                Sign in with Google and complete your personality profile in under three minutes.
              </p>
            </div>
            <Link
              to="/auth?mode=register"
              className="px-6 py-3 rounded-lg bg-[#0F172A] hover:bg-[#1E293B] text-white font-medium text-sm min-h-[44px] inline-flex items-center"
            >
              Get Started with Google
            </Link>
          </div>
        </section>
      </main>

      <footer className="border-t border-[#E2E8F0] bg-white py-8">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-sm text-[#475569]">
          <span>unblur — Real Talk, Real Connection</span>
          <div className="flex items-center gap-6">
            <Link to="/auth" className="hover:text-[#0F172A]">Sign in</Link>
            <Link to="/safety" className="hover:text-[#0F172A]">Safety Centre</Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
