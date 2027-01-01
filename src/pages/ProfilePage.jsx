import { useState } from 'react';
import { Link } from 'react-router-dom';
import { BadgeCheck, ShieldCheck, Lock, Sparkles, Edit3 } from 'lucide-react';
import AppShell from '../components/AppShell';
import { useApp } from '../context/AppContext';
import { getCompassLabel, INTEREST_TILES, TRUST_STAGES, ARGUMENT_NOTIFICATIONS } from '../components/vibe-onboarding/vibeData';

export default function ProfilePage() {
  const { user, updateUser } = useApp();
  const [editingAbout, setEditingAbout] = useState(false);
  const [bio, setBio] = useState(user.bio || '');
  const [city, setCity] = useState(user.city || '');
  const [pronouns, setPronouns] = useState(user.pronouns || '');

  const initials = (user.name || 'U')
    .split(' ')
    .map((p) => p[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  const psych = user.psychologyProfile || {};
  const compass = psych.lifeCompass || { x: 65, y: 35 };
  const battery = psych.vibe?.socialBattery ?? psych.socialBattery ?? 55;
  const interests = (psych.vibe?.interests || psych.interests || []).map(
    (id) => INTEREST_TILES.find((t) => t.id === id)?.label || id
  );
  const greenFlags = psych.vibe?.greenFlags || psych.greenFlags || [];
  const conflictTag =
    ARGUMENT_NOTIFICATIONS.find((a) => a.id === (psych.scenarios?.argumentResponse || psych.argumentResponse))?.tag ||
    'Calm Communicator';
  const trustTitle =
    TRUST_STAGES.find((t) => t.stage === (psych.emotionalProfile?.trustPace || psych.trustPace))?.title || 'Layered';

  const handleSaveAbout = (e) => {
    e.preventDefault();
    updateUser({
      bio: bio.trim(),
      city: city.trim() || user.city,
      pronouns: pronouns.trim(),
    });
    setEditingAbout(false);
  };

  return (
    <AppShell>
      <div className="max-w-3xl mx-auto space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E2E8F0] pb-5">
          <div>
            <h1 className="font-display text-3xl sm:text-4xl font-semibold text-[#0F172A]">Your Personality Profile</h1>
            <p className="text-sm text-[#475569]">Edit your About &amp; details anytime. Personality question answers are locked.</p>
          </div>
          <div className="flex items-center gap-2">
            {user.isAdmin && (
              <Link
                to="/onboarding"
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-[#DBEAFE] text-[#1D4ED8] hover:bg-[#BFDBFE] text-sm font-medium min-h-[44px]"
              >
                <span>Open Onboarding</span>
              </Link>
            )}
            <button
              type="button"
              onClick={() => setEditingAbout((v) => !v)}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg border border-[#E2E8F0] bg-white hover:bg-[#F1F5F9] text-sm font-medium text-[#0F172A] min-h-[44px]"
            >
              <Edit3 className="w-4 h-4" aria-hidden="true" />
              <span>{editingAbout ? 'Cancel' : 'Edit About'}</span>
            </button>
          </div>
        </div>

        <article className="card-elevated rounded-xl p-6 sm:p-8 space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center gap-5 pb-6 border-b border-[#E2E8F0]">
            <div className="w-20 h-20 rounded-full bg-[#0F172A] text-white font-display text-2xl font-semibold flex items-center justify-center flex-shrink-0">
              {initials}
            </div>
            <div className="space-y-1.5 flex-1">
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="font-display text-2xl sm:text-3xl font-semibold text-[#0F172A]">
                  {user.name || 'Your Name'}, {user.age || '25'}
                </h2>
                <span className="inline-flex items-center gap-1 text-xs font-medium text-[#166534] bg-[#DCFCE7] px-2.5 py-0.5 rounded-full">
                  <BadgeCheck className="w-3.5 h-3.5" aria-hidden="true" />
                  {user.verificationLevel}
                </span>
              </div>
              <p className="text-sm font-medium text-[#1D4ED8]">
                {psych.archetype || 'Selective Night-Owl · Care-First Resolver'}
              </p>
              <p className="text-sm text-[#475569]">
                {user.city || 'your city'} {user.pronouns ? `· ${user.pronouns}` : ''} · Showing {user.interestedIn}
              </p>
              {!editingAbout && (
                <p className="text-sm text-[#0F172A] pt-1">
                  &ldquo;{user.bio || 'Add a short introduction about yourself.'}&rdquo;
                </p>
              )}
            </div>
          </div>

          {editingAbout && (
            <form onSubmit={handleSaveAbout} className="p-4 rounded-xl bg-[#F8FAFC] border border-[#E2E8F0] space-y-4">
              <div className="grid sm:grid-cols-2 gap-3">
                <div>
                  <label htmlFor="p-city" className="block text-xs font-medium text-[#475569] mb-1">City</label>
                  <input id="p-city" type="text" value={city} onChange={(e) => setCity(e.target.value)} className="w-full px-3 py-2 rounded-lg bg-white border border-[#E2E8F0] text-sm min-h-[40px]" />
                </div>
                <div>
                  <label htmlFor="p-pronouns" className="block text-xs font-medium text-[#475569] mb-1">Pronouns</label>
                  <input id="p-pronouns" type="text" value={pronouns} onChange={(e) => setPronouns(e.target.value)} placeholder="e.g. he/him" className="w-full px-3 py-2 rounded-lg bg-white border border-[#E2E8F0] text-sm min-h-[40px]" />
                </div>
              </div>
              <div>
                <label htmlFor="p-bio" className="block text-xs font-medium text-[#475569] mb-1">About you</label>
                <textarea id="p-bio" rows={3} value={bio} onChange={(e) => setBio(e.target.value)} placeholder="Write about what matters to you..." className="w-full px-3 py-2 rounded-lg bg-white border border-[#E2E8F0] text-sm" />
              </div>
              <div className="flex justify-end">
                <button type="submit" className="px-5 py-2 rounded-lg bg-[#0F172A] text-white text-xs font-semibold min-h-[40px]">
                  Save About Details
                </button>
              </div>
            </form>
          )}

          {/* Appearance & Height */}
          {user.looks && (user.looks.height || user.looks.build || user.looks.lookDescription) && (
            <div className="grid sm:grid-cols-3 gap-3">
              <div className="p-3.5 rounded-lg bg-[#F8FAFC] border border-[#E2E8F0]">
                <p className="text-xs text-[#64748B]">Height</p>
                <p className="text-sm font-semibold text-[#0F172A] mt-0.5">{user.looks.height || 'Not set'}</p>
              </div>
              <div className="p-3.5 rounded-lg bg-[#F8FAFC] border border-[#E2E8F0]">
                <p className="text-xs text-[#64748B]">Build &amp; Style</p>
                <p className="text-sm font-semibold text-[#0F172A] mt-0.5">
                  {[user.looks.build, user.looks.style].filter(Boolean).join(' · ') || 'Not set'}
                </p>
              </div>
              <div className="p-3.5 rounded-lg bg-[#F8FAFC] border border-[#E2E8F0]">
                <p className="text-xs text-[#64748B]">Look Note</p>
                <p className="text-xs font-medium text-[#0F172A] mt-0.5">{user.looks.lookDescription || '—'}</p>
              </div>
            </div>
          )}

          {/* Social Battery & Life Compass */}
          <div className="grid sm:grid-cols-2 gap-4">
            <div className="p-4 rounded-xl bg-[#F8FAFC] border border-[#E2E8F0] space-y-2">
              <div className="flex justify-between text-xs font-semibold text-[#0F172A]">
                <span>Social Battery</span>
                <span>{battery}%</span>
              </div>
              <div className="h-2 w-full bg-[#E2E8F0] rounded-full overflow-hidden">
                <div className="h-full bg-[#0F172A] rounded-full" style={{ width: `${battery}%` }} />
              </div>
              <p className="text-xs text-[#64748B]">
                {battery <= 30 ? 'Recharging Solo' : battery <= 70 ? 'Selective Ambivert' : 'Always Down for Plans'}
              </p>
            </div>

            <div className="p-4 rounded-xl bg-[#F8FAFC] border border-[#E2E8F0] flex items-center gap-3.5">
              <div className="relative w-14 h-14 rounded-lg bg-white border border-[#E2E8F0] flex-shrink-0">
                <div className="absolute inset-x-0 top-1/2 h-px bg-[#E2E8F0]" />
                <div className="absolute inset-y-0 left-1/2 w-px bg-[#E2E8F0]" />
                <div
                  className="absolute w-3 h-3 -ml-1.5 -mt-1.5 rounded-full bg-[#0F172A]"
                  style={{ left: `${compass.x}%`, top: `${compass.y}%` }}
                />
              </div>
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-[#64748B]">Life Compass</p>
                <p className="text-xs font-semibold text-[#0F172A] mt-0.5">
                  {getCompassLabel(compass.x, compass.y)}
                </p>
              </div>
            </div>
          </div>

          {/* Locked Question Answers */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-[#1D4ED8] flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Relationship DNA</span>
              </h3>
              <span className="inline-flex items-center gap-1 text-[11px] text-[#64748B]">
                <Lock className="w-3 h-3" aria-hidden="true" />
                Question answers locked
              </span>
            </div>
            <div className="grid sm:grid-cols-2 gap-3">
              <div className="p-4 rounded-lg bg-[#F8FAFC] border border-[#E2E8F0]">
                <p className="text-xs text-[#64748B]">Conflict Style</p>
                <p className="text-sm font-semibold text-[#0F172A] mt-0.5">{conflictTag}</p>
              </div>
              <div className="p-4 rounded-lg bg-[#F8FAFC] border border-[#E2E8F0]">
                <p className="text-xs text-[#64748B]">Trust Pace</p>
                <p className="text-sm font-semibold text-[#0F172A] mt-0.5">{trustTitle}</p>
              </div>
              <div className="p-4 rounded-lg bg-[#F8FAFC] border border-[#E2E8F0]">
                <p className="text-xs text-[#64748B]">Relationship Expectation</p>
                <p className="text-sm font-semibold text-[#0F172A] mt-0.5">{user.preferences.lookingFor}</p>
              </div>
              <div className="p-4 rounded-lg bg-[#F8FAFC] border border-[#E2E8F0]">
                <p className="text-xs text-[#64748B]">Reveal Threshold</p>
                <p className="text-sm font-semibold text-[#0F172A] mt-0.5">{user.preferences.blindModeStrictness}</p>
              </div>
            </div>
          </div>

          {(interests.length > 0 || greenFlags.length > 0) && (
            <div className="space-y-3 pt-2 border-t border-[#E2E8F0]">
              {interests.length > 0 && (
                <div className="flex flex-wrap gap-1.5">
                  {interests.map((item) => (
                    <span key={item} className="px-2.5 py-1 rounded-full bg-[#F1F5F9] text-[#475569] text-xs font-medium">
                      {item}
                    </span>
                  ))}
                </div>
              )}
              {greenFlags.length > 0 && (
                <div className="flex flex-wrap gap-1.5">
                  {greenFlags.map((flag) => (
                    <span key={flag} className="px-2.5 py-1 rounded-full bg-[#DCFCE7] text-[#166534] text-xs font-medium">
                      {flag}
                    </span>
                  ))}
                </div>
              )}
            </div>
          )}

          <div className="flex items-center gap-2 text-xs text-[#475569] pt-2 border-t border-[#E2E8F0]">
            <ShieldCheck className="w-4 h-4 text-[#166534]" aria-hidden="true" />
            <span>Your verification selfie, government ID, and exact location are never shared with matches.</span>
          </div>
        </article>
      </div>
    </AppShell>
  );
}
