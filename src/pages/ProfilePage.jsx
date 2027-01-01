import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ShieldCheck, Lock, Edit3, Eye, EyeOff } from 'lucide-react';
import AppShell from '../components/AppShell';
import PhotoManager from '../components/PhotoManager';
import ProfileAvatarPicker from '../components/ProfileAvatarPicker';
import VibeGalleryManager from '../components/VibeGalleryManager';
import { useApp } from '../context/AppContext';
import { formatProfileSections } from '../utils/profileFormatters';
import { containsTenDigitNumber } from '../utils/safetyGuard';

function SectionHeader({ title, hidden, onToggle, previewMode }) {
  return (
    <div className="flex items-center justify-between border-b border-[#E2E8F0] pb-2.5">
      <h2 className="font-display text-xl font-semibold text-[#0F172A]">{title}</h2>
      {!previewMode && (
        <label className="inline-flex items-center gap-2 text-xs font-medium text-[#475569] cursor-pointer">
          <input
            type="checkbox"
            checked={Boolean(hidden)}
            onChange={onToggle}
            className="w-4 h-4 accent-[#0F172A]"
          />
          <span>Hide from public</span>
        </label>
      )}
    </div>
  );
}

export default function ProfilePage() {
  const { user, updateUser } = useApp();
  const [editingAbout, setEditingAbout] = useState(false);
  const [previewMode, setPreviewMode] = useState(false);
  const [bio, setBio] = useState(user.bio || '');
  const [likesSummary, setLikesSummary] = useState(user.likesSummary || '');
  const [city, setCity] = useState(user.city || '');
  const [pronouns, setPronouns] = useState(user.pronouns || '');
  const [aboutError, setAboutError] = useState('');

  const hidden = user.hiddenSections || {
    about: false,
    vibe: false,
    situations: false,
    emotional: false,
  };

  const sections = formatProfileSections(user);

  const toggleSection = (key) => {
    updateUser({
      hiddenSections: {
        ...hidden,
        [key]: !hidden[key],
      },
    });
  };

  const handleSaveAbout = (e) => {
    e.preventDefault();
    setAboutError('');
    if ([bio, likesSummary, city, pronouns].some((f) => containsTenDigitNumber(f))) {
      setAboutError('Sharing a 10-digit mobile number is not permitted. Sharing your phone number with unknown users is not safe.');
      return;
    }
    updateUser({
      bio: bio.trim(),
      likesSummary: likesSummary.trim(),
      city: city.trim() || user.city,
      pronouns: pronouns.trim(),
    });
    setEditingAbout(false);
  };

  return (
    <AppShell>
      <div className="max-w-4xl mx-auto space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E2E8F0] pb-5">
          <div>
            <h1 className="font-display text-3xl sm:text-4xl font-semibold text-[#0F172A]">
              {previewMode ? 'Public Profile Preview' : 'Your Profile'}
            </h1>
            <p className="text-sm text-[#475569]">
              {previewMode
                ? 'This is how other members see your profile. Hidden sections are omitted.'
                : 'Sections are visible by default. Toggle "Hide from public" on any section.'}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {user.isAdmin && (
              <>
                <Link
                  to="/admin"
                  className="px-4 py-2.5 rounded-lg bg-[#0F172A] text-white text-sm font-medium min-h-[44px] inline-flex items-center"
                >
                  Admin Panel
                </Link>
                <Link
                  to="/onboarding"
                  className="px-4 py-2.5 rounded-lg bg-[#DBEAFE] text-[#1D4ED8] text-sm font-medium min-h-[44px] inline-flex items-center"
                >
                  Open Onboarding
                </Link>
              </>
            )}
            <button
              type="button"
              onClick={() => setPreviewMode((v) => !v)}
              className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-lg text-sm font-medium min-h-[44px] transition-colors ${
                previewMode
                  ? 'bg-[#0F172A] text-white'
                  : 'border border-[#E2E8F0] bg-white hover:bg-[#F1F5F9] text-[#0F172A]'
              }`}
            >
              {previewMode ? <EyeOff className="w-4 h-4" aria-hidden="true" /> : <Eye className="w-4 h-4" aria-hidden="true" />}
              <span>{previewMode ? 'Exit Preview' : 'Preview my profile'}</span>
            </button>
            {!previewMode && (
              <button
                type="button"
                onClick={() => setEditingAbout((v) => !v)}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg border border-[#E2E8F0] bg-white hover:bg-[#F1F5F9] text-sm font-medium text-[#0F172A] min-h-[44px]"
              >
                <Edit3 className="w-4 h-4" aria-hidden="true" />
                <span>{editingAbout ? 'Cancel' : 'Edit About'}</span>
              </button>
            )}
          </div>
        </div>

        {!previewMode && (
          <div className="space-y-4">
            <ProfileAvatarPicker
              avatar={user.profileAvatar || ''}
              isPublic={Boolean(user.profileAvatarPublic)}
              onChangeAvatar={(next) => updateUser({ profileAvatar: next })}
              onChangePublic={(nextPub) => updateUser({ profileAvatarPublic: nextPub })}
            />
            <VibeGalleryManager
              images={user.vibeImages || []}
              onChange={(nextVibeImages) => updateUser({ vibeImages: nextVibeImages })}
            />
          </div>
        )}

        {editingAbout && !previewMode && (
          <form onSubmit={handleSaveAbout} className="card-elevated rounded-xl p-5 space-y-4">
            <PhotoManager
              photos={user.photos || []}
              onChange={(nextPhotos) => updateUser({ photos: nextPhotos, profilePhotosCount: nextPhotos.length })}
            />
            <div className="grid sm:grid-cols-2 gap-3">
              <div>
                <label htmlFor="p-city" className="block text-xs font-medium text-[#475569] mb-1">Approximate City</label>
                <input id="p-city" type="text" value={city} onChange={(e) => setCity(e.target.value)} className="w-full px-3 py-2 rounded-lg bg-[#F8FAFC] border border-[#E2E8F0] text-sm min-h-[40px]" />
              </div>
              <div>
                <label htmlFor="p-pronouns" className="block text-xs font-medium text-[#475569] mb-1">Pronouns</label>
                <input id="p-pronouns" type="text" value={pronouns} onChange={(e) => setPronouns(e.target.value)} placeholder="e.g. he/him" className="w-full px-3 py-2 rounded-lg bg-[#F8FAFC] border border-[#E2E8F0] text-sm min-h-[40px]" />
              </div>
            </div>
            <div>
              <label htmlFor="p-bio" className="block text-xs font-medium text-[#475569] mb-1">Description / About You</label>
              <textarea id="p-bio" rows={3} value={bio} onChange={(e) => setBio(e.target.value)} placeholder="Write about your personality, values, and story..." className="w-full px-3 py-2 rounded-lg bg-[#F8FAFC] border border-[#E2E8F0] text-sm" />
            </div>
            <div>
              <label htmlFor="p-likes" className="block text-xs font-medium text-[#475569] mb-1">What I Like &amp; Passions</label>
              <textarea id="p-likes" rows={2} value={likesSummary} onChange={(e) => setLikesSummary(e.target.value)} placeholder="e.g. Late-night chai, indie cinema, mountain drives, building cool things..." className="w-full px-3 py-2 rounded-lg bg-[#F8FAFC] border border-[#E2E8F0] text-sm" />
            </div>
            {aboutError && (
              <p role="alert" className="text-xs font-medium text-red-700 bg-red-50 border border-red-200 rounded-lg px-3 py-2">
                {aboutError}
              </p>
            )}
            <div className="flex justify-end">
              <button type="submit" className="px-5 py-2 rounded-lg bg-[#0F172A] text-white text-xs font-semibold min-h-[40px]">
                Save About Details
              </button>
            </div>
          </form>
        )}

        {/* Section 1: About */}
        {(!previewMode || !hidden.about) && (
          <section className={`card-elevated rounded-xl p-6 space-y-4 ${hidden.about && !previewMode ? 'opacity-60' : ''}`}>
            <SectionHeader title="About" hidden={hidden.about} onToggle={() => toggleSection('about')} previewMode={previewMode} />
            <div className="grid sm:grid-cols-4 gap-3">
              <div className="p-3 rounded-lg bg-[#F8FAFC] border border-[#E2E8F0]">
                <p className="text-xs text-[#64748B]">Nickname</p>
                <p className="text-sm font-semibold text-[#0F172A]">{sections.about.nickname}</p>
              </div>
              <div className="p-3 rounded-lg bg-[#F8FAFC] border border-[#E2E8F0]">
                <p className="text-xs text-[#64748B]">Age</p>
                <p className="text-sm font-semibold text-[#0F172A]">{sections.about.age}</p>
              </div>
              <div className="p-3 rounded-lg bg-[#F8FAFC] border border-[#E2E8F0]">
                <p className="text-xs text-[#64748B]">City</p>
                <p className="text-sm font-semibold text-[#0F172A]">{sections.about.city}</p>
              </div>
              <div className="p-3 rounded-lg bg-[#F8FAFC] border border-[#E2E8F0]">
                <p className="text-xs text-[#64748B]">Pronouns</p>
                <p className="text-sm font-semibold text-[#0F172A]">{sections.about.pronouns}</p>
              </div>
              <div className="p-3 rounded-lg bg-[#F8FAFC] border border-[#E2E8F0]">
                <p className="text-xs text-[#64748B]">Height</p>
                <p className="text-sm font-semibold text-[#0F172A]">{sections.about.height}</p>
              </div>
              <div className="p-3 rounded-lg bg-[#F8FAFC] border border-[#E2E8F0]">
                <p className="text-xs text-[#64748B]">Build</p>
                <p className="text-sm font-semibold text-[#0F172A]">{sections.about.build}</p>
              </div>
              <div className="p-3 rounded-lg bg-[#F8FAFC] border border-[#E2E8F0]">
                <p className="text-xs text-[#64748B]">Style</p>
                <p className="text-sm font-semibold text-[#0F172A]">{sections.about.style}</p>
              </div>
              <div className="p-3 rounded-lg bg-[#F8FAFC] border border-[#E2E8F0]">
                <p className="text-xs text-[#64748B]">Look Description</p>
                <p className="text-xs font-medium text-[#0F172A]">{sections.about.lookDescription || 'Not specified'}</p>
              </div>
            </div>
            {sections.about.bio && (
              <p className="text-sm text-[#0F172A] bg-[#F8FAFC] border border-[#E2E8F0] rounded-lg p-4">
                &ldquo;{sections.about.bio}&rdquo;
              </p>
            )}
          </section>
        )}

        {/* Section 2: Vibe */}
        {(!previewMode || !hidden.vibe) && (
          <section className={`card-elevated rounded-xl p-6 space-y-4 ${hidden.vibe && !previewMode ? 'opacity-60' : ''}`}>
            <SectionHeader title="Vibe" hidden={hidden.vibe} onToggle={() => toggleSection('vibe')} previewMode={previewMode} />
            <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3">
              <div className="p-3 rounded-lg bg-[#F8FAFC] border border-[#E2E8F0]">
                <p className="text-xs text-[#64748B]">Friday Scene</p>
                <p className="text-sm font-semibold text-[#0F172A]">{sections.vibe.fridayScene}</p>
              </div>
              <div className="p-3 rounded-lg bg-[#F8FAFC] border border-[#E2E8F0]">
                <p className="text-xs text-[#64748B]">Social Battery</p>
                <p className="text-sm font-semibold text-[#0F172A]">{sections.vibe.socialBattery}</p>
              </div>
              <div className="p-3 rounded-lg bg-[#F8FAFC] border border-[#E2E8F0]">
                <p className="text-xs text-[#64748B]">Texting Rhythm</p>
                <p className="text-sm font-semibold text-[#0F172A]">{sections.vibe.textingRhythm}</p>
              </div>
              <div className="p-3 rounded-lg bg-[#F8FAFC] border border-[#E2E8F0]">
                <p className="text-xs text-[#64748B]">Humour</p>
                <p className="text-sm font-semibold text-[#0F172A]">{sections.vibe.humor}</p>
              </div>
            </div>
            {sections.vibe.thisOrThat.length > 0 && (
              <div className="flex flex-wrap gap-1.5">
                {sections.vibe.thisOrThat.map((t) => (
                  <span key={t} className="px-2.5 py-1 rounded-full bg-[#EFF6FF] text-[#1D4ED8] text-xs font-medium">{t}</span>
                ))}
              </div>
            )}
            {sections.vibe.interests.length > 0 && (
              <div className="flex flex-wrap gap-1.5">
                {sections.vibe.interests.map((i) => (
                  <span key={i} className="px-2.5 py-1 rounded-full bg-[#F1F5F9] text-[#475569] text-xs font-medium">{i}</span>
                ))}
              </div>
            )}
            {sections.vibe.greenFlags.length > 0 && (
              <div className="flex flex-wrap gap-1.5">
                {sections.vibe.greenFlags.map((g) => (
                  <span key={g} className="px-2.5 py-1 rounded-full bg-[#DCFCE7] text-[#166534] text-xs font-medium">{g}</span>
                ))}
              </div>
            )}
          </section>
        )}

        {/* Section 3: Situations */}
        {(!previewMode || !hidden.situations) && (
          <section className={`card-elevated rounded-xl p-6 space-y-4 ${hidden.situations && !previewMode ? 'opacity-60' : ''}`}>
            <SectionHeader title="Situations" hidden={hidden.situations} onToggle={() => toggleSection('situations')} previewMode={previewMode} />
            <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3">
              <div className="p-3 rounded-lg bg-[#F8FAFC] border border-[#E2E8F0]">
                <p className="text-xs text-[#64748B]">Raincheck Move</p>
                <p className="text-sm font-semibold text-[#0F172A]">{sections.situations.raincheck}</p>
              </div>
              <div className="p-3 rounded-lg bg-[#F8FAFC] border border-[#E2E8F0]">
                <p className="text-xs text-[#64748B]">1-Hr After Argument</p>
                <p className="text-sm font-semibold text-[#0F172A]">{sections.situations.argumentResponse}</p>
              </div>
              <div className="p-3 rounded-lg bg-[#F8FAFC] border border-[#E2E8F0]">
                <p className="text-xs text-[#64748B]">Awkward Silence</p>
                <p className="text-sm font-semibold text-[#0F172A]">{sections.situations.awkwardSilence}</p>
              </div>
              <div className="p-3 rounded-lg bg-[#F8FAFC] border border-[#E2E8F0]">
                <p className="text-xs text-[#64748B]">1:30 AM Topic</p>
                <p className="text-sm font-semibold text-[#0F172A]">{sections.situations.midnightTopic}</p>
              </div>
            </div>
            {sections.situations.deepQuestions.length > 0 && (
              <div className="space-y-2 pt-2 border-t border-[#E2E8F0]">
                <p className="text-xs font-semibold uppercase tracking-wider text-[#64748B]">Deep Questions</p>
                <div className="grid sm:grid-cols-2 gap-2.5">
                  {sections.situations.deepQuestions.map((dq, idx) => (
                    <div key={idx} className="p-3 rounded-lg bg-[#F8FAFC] border border-[#E2E8F0]">
                      <p className="text-[11px] text-[#64748B]">{dq.question}</p>
                      <p className="text-xs font-semibold text-[#0F172A] mt-1">{dq.answer}</p>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </section>
        )}

        {/* Section 4: Emotional */}
        {(!previewMode || !hidden.emotional) && (
          <section className={`card-elevated rounded-xl p-6 space-y-4 ${hidden.emotional && !previewMode ? 'opacity-60' : ''}`}>
            <SectionHeader title="Emotional" hidden={hidden.emotional} onToggle={() => toggleSection('emotional')} previewMode={previewMode} />
            <div className="grid sm:grid-cols-3 gap-3">
              <div className="p-3 rounded-lg bg-[#F8FAFC] border border-[#E2E8F0]">
                <p className="text-xs text-[#64748B]">Emotional Reflex</p>
                <p className="text-sm font-semibold text-[#0F172A]">{sections.emotional.emotionalReflex}</p>
              </div>
              <div className="p-3 rounded-lg bg-[#F8FAFC] border border-[#E2E8F0]">
                <p className="text-xs text-[#64748B]">Trust Pace</p>
                <p className="text-sm font-semibold text-[#0F172A]">{sections.emotional.trustPace}</p>
              </div>
              <div className="p-3 rounded-lg bg-[#F8FAFC] border border-[#E2E8F0]">
                <p className="text-xs text-[#64748B]">Life Compass</p>
                <p className="text-sm font-semibold text-[#0F172A]">{sections.emotional.lifeCompass}</p>
              </div>
            </div>
            {sections.emotional.affection.length > 0 && (
              <div className="flex flex-wrap gap-1.5">
                {sections.emotional.affection.map((a) => (
                  <span key={a} className="px-2.5 py-1 rounded-full bg-[#DCFCE7] text-[#166534] text-xs font-medium">{a}</span>
                ))}
              </div>
            )}
            {sections.emotional.dealbreakers.length > 0 && (
              <div className="grid sm:grid-cols-3 gap-2.5">
                {sections.emotional.dealbreakers.map((d, idx) => (
                  <div key={idx} className="p-3 rounded-lg bg-[#F8FAFC] border border-[#E2E8F0]">
                    <p className="text-[11px] text-[#64748B]">{d.prompt}</p>
                    <p className="text-xs font-semibold text-[#0F172A] mt-1">{d.verdict}</p>
                  </div>
                ))}
              </div>
            )}
          </section>
        )}

        <div className="flex items-center gap-2 text-xs text-[#475569] pt-2">
          <Lock className="w-4 h-4 text-[#64748B]" aria-hidden="true" />
          <span>Question answers are locked after onboarding.</span>
          <ShieldCheck className="w-4 h-4 text-[#166534] ml-2" aria-hidden="true" />
          <span>Email, real name, ID, selfie, emergency contact, and exact location are never public.</span>
        </div>
      </div>
    </AppShell>
  );
}
