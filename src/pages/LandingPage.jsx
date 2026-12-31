import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Lock, MessageSquare, ShieldCheck, Brain, EyeOff, ArrowRight, BadgeCheck, Download } from 'lucide-react';
import UnblurLogo from '../components/UnblurLogo';
import AmbientHeartsBg from '../components/AmbientHeartsBg';
import { usePwaInstall } from '../hooks/usePwaInstall';

const PREVIEW_THREADS = [
  {
    codename: 'The Midnight Thinker, 27',
    city: 'Chicago',
    score: '92%',
    traits: ['Creative', 'Introverted'],
    question: 'When someone goes quiet after a disagreement, what is your instinct?',
    reply: 'Give them an hour of space, then bring them tea and ask if they want to talk or just sit.',
  },
  {
    codename: 'The Free Spirit, 26',
    city: 'Evanston',
    score: '87%',
    traits: ['Adventurous', 'Empathetic'],
    question: 'What small habit in someone immediately tells you they are genuine?',
    reply: 'How they treat waitstaff and whether they actually listen without waiting for their turn to speak.',
  },
  {
    codename: 'The Quiet Explorer, 29',
    city: 'Chicago',
    score: '89%',
    traits: ['Calm', 'Ambitious'],
    question: 'What is a Sunday morning you never get tired of?',
    reply: 'Pour-over coffee, a quiet walk along the lakefront, and cooking shakshuka with too much cumin.',
  },
];

export default function LandingPage() {
  const [activeIdx, setActiveIdx] = useState(0);
  const active = PREVIEW_THREADS[activeIdx];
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
          <div className="md:col-span-6">
            <div className="card-elevated rounded-xl p-6 sm:p-7 space-y-5">
              <div className="flex items-center justify-between border-b border-[#E2E8F0] pb-4">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-full bg-[#0F172A] flex items-center justify-center text-white">
                    <Lock className="w-4 h-4" aria-hidden="true" />
                  </div>
                  <div>
                    <div className="flex items-center gap-1.5">
                      <p className="text-sm font-semibold text-[#0F172A]">{active.codename}</p>
                      <BadgeCheck className="w-4 h-4 text-[#166534]" aria-hidden="true" />
                    </div>
                    <p className="text-xs text-[#64748B]">{active.city} · {active.traits.join(' · ')}</p>
                  </div>
                </div>
                <span className="px-2.5 py-1 rounded-full bg-[#DBEAFE] text-[#1D4ED8] text-xs font-medium">
                  {active.score} match
                </span>
              </div>

              <div className="space-y-3 text-sm">
                <div className="bg-[#F8FAFC] border border-[#E2E8F0] rounded-lg p-3.5 text-[#0F172A] font-medium">
                  {active.question}
                </div>
                <div className="bg-[#F1F5F9] border border-[#E2E8F0] rounded-lg p-3.5 text-[#334155] ml-6">
                  {active.reply}
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2 pt-1">
                {PREVIEW_THREADS.map((t, idx) => (
                  <button
                    key={t.codename}
                    type="button"
                    onClick={() => setActiveIdx(idx)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors min-h-[36px] ${
                      idx === activeIdx
                        ? 'bg-[#0F172A] text-white'
                        : 'bg-white border border-[#E2E8F0] text-[#475569] hover:text-[#0F172A]'
                    }`}
                  >
                    {t.codename.split(',')[0]}
                  </button>
                ))}
              </div>
            </div>
          </div>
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
                  Google-only login, government ID check, and live Python face verification keep bots and fakes out.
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
