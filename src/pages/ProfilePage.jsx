import { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { ShieldCheck, Lock, Edit3, Eye, EyeOff } from 'lucide-react';
import AppShell from '../components/AppShell';
import PhotoManager from '../components/PhotoManager';
import ProfileAvatarPicker from '../components/ProfileAvatarPicker';
import VibeGalleryManager from '../components/VibeGalleryManager';
import InteractiveSituationsSection from '../components/InteractiveSituationsSection';
import { useApp } from '../context/AppContext';
import { formatProfileSections } from '../utils/profileFormatters';
import { screen } from '../utils/safetyDetector';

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
  const [searchParams] = useSearchParams();
  const [editingAbout, setEditingAbout] = useState(() => searchParams.get('edit') === 'about');
  const [previewMode, setPreviewMode] = useState(false);
  const [name, setName] = useState(user.name || '');
  const [age, setAge] = useState(user.age ? String(user.age) : '');
  const [gender, setGender] = useState(user.gender || '');
  const [interestedIn, setInterestedIn] = useState(user.interestedIn || '');
  const [lookingFor, setLookingFor] = useState(user.preferences?.lookingFor || '');
  const [occupation, setOccupation] = useState(user.occupation || '');
  const [height, setHeight] = useState(user.looks?.height || '');
  const [build, setBuild] = useState(user.looks?.build || '');
  const [style, setStyle] = useState(user.looks?.style || '');
  const [lookDescription, setLookDescription] = useState(user.looks?.lookDescription || '');
  const [education, setEducation] = useState(user.education || '');
  const [languages, setLanguages] = useState(user.languages || '');
  const [religion, setReligion] = useState(user.religion || '');
  const [pets, setPets] = useState(user.pets || '');
  const [gym, setGym] = useState(user.gym || '');
  const [introvertExtrovert, setIntrovertExtrovert] = useState(user.introvertExtrovert || '');
  const [diet, setDiet] = useState(user.diet || '');
  const [sleepSchedule, setSleepSchedule] = useState(user.sleepSchedule || '');
  const [describeYourself, setDescribeYourself] = useState(user.describeYourself || '');
  const [perfectDay, setPerfectDay] = useState(user.perfectDay || '');
  const [lookingForNote, setLookingForNote] = useState(user.lookingForNote || '');
  const [bio, setBio] = useState(user.bio || '');
  const [likesSummary, setLikesSummary] = useState(user.likesSummary || '');
  const [city, setCity] = useState(user.city || '');
  const [pronouns, setPronouns] = useState(user.pronouns || '');
  const [aboutError, setAboutError] = useState('');
  const [savingAbout, setSavingAbout] = useState(false);

  // Always start editing from the latest saved values, never stale mount state.
  const openEditAbout = () => {
    setName(user.name || '');
    setAge(user.age ? String(user.age) : '');
    setGender(user.gender || '');
    setInterestedIn(user.interestedIn || '');
    setLookingFor(user.preferences?.lookingFor || '');
    setOccupation(user.occupation || '');
    setHeight(user.looks?.height || '');
    setBuild(user.looks?.build || '');
    setStyle(user.looks?.style || '');
    setLookDescription(user.looks?.lookDescription || '');
    setEducation(user.education || '');
    setLanguages(user.languages || '');
    setReligion(user.religion || '');
    setPets(user.pets || '');
    setGym(user.gym || '');
    setIntrovertExtrovert(user.introvertExtrovert || '');
    setDiet(user.diet || '');
    setSleepSchedule(user.sleepSchedule || '');
    setDescribeYourself(user.describeYourself || '');
    setPerfectDay(user.perfectDay || '');
    setLookingForNote(user.lookingForNote || '');
    setBio(user.bio || '');
    setLikesSummary(user.likesSummary || '');
    setCity(user.city || '');
    setPronouns(user.pronouns || '');
    setAboutError('');
    setEditingAbout(true);
  };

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

  const handleSaveAbout = async (e) => {
    e.preventDefault();
    if (savingAbout) return;
    setAboutError('');
    if (
      [bio, likesSummary, city, pronouns, name, occupation, lookDescription, education, languages, describeYourself, perfectDay, lookingForNote].some((f) =>
        screen(f).category === 'number'
      )
    ) {
      setAboutError('Sharing a 10-digit mobile number is not permitted. Sharing your phone number with unknown users is not safe.');
      return;
    }
    const ageNum = age.trim() === '' ? null : Number(age);
    if (ageNum !== null && (!Number.isFinite(ageNum) || ageNum < 18 || ageNum > 35)) {
      setAboutError('Age must be between 18 and 35 (same limit as onboarding).');
      return;
    }
    setSavingAbout(true);
    const saved = await updateUser({
      name: name.trim() || user.name,
      age: ageNum ?? user.age,
      gender,
      interestedIn,
      occupation: occupation.trim(),
      education: education.trim(),
      languages: languages.trim(),
      religion: religion.trim(),
      pets: pets.trim(),
      gym: gym.trim(),
      introvertExtrovert: introvertExtrovert.trim(),
      diet: diet.trim(),
      sleepSchedule: sleepSchedule.trim(),
      describeYourself: describeYourself.trim(),
      perfectDay: perfectDay.trim(),
      lookingForNote: lookingForNote.trim(),
      preferences: {
        ...(user.preferences || {}),
        lookingFor: lookingFor || user.preferences?.lookingFor || '',
      },
      looks: {
        height,
        build,
        style,
        lookDescription: lookDescription.trim(),
      },
      bio: bio.trim(),
      likesSummary: likesSummary.trim(),
      city: city.trim() || user.city,
      pronouns: pronouns.trim(),
    });
    setSavingAbout(false);
    if (saved === false) {
      setAboutError('Could not save your details. Check your connection and try again — nothing was changed.');
      return;
    }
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
                  className="px-3 py-1.5 rounded-lg bg-[#0F172A] text-white text-xs font-medium min-h-[32px] inline-flex items-center"
                >
                  Admin Panel
                </Link>
                <Link
                  to="/onboarding"
                  className="px-3 py-1.5 rounded-lg bg-[#DBEAFE] text-[#1D4ED8] text-xs font-medium min-h-[32px] inline-flex items-center"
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
                onClick={() => (editingAbout ? setEditingAbout(false) : openEditAbout())}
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
              selectedAvatar={user.selectedAvatar || ''}
              isPublic={Boolean(user.profileAvatarPublic)}
              onChangeAvatar={(next) => updateUser({ profileAvatar: next })}
              onChangeSelectedAvatar={(nextAv) => updateUser({ selectedAvatar: nextAv })}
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
            <p className="text-xs font-semibold uppercase tracking-wider text-[#64748B] pt-1">Basics</p>
            <div className="grid sm:grid-cols-2 gap-3">
              <div>
                <label htmlFor="p-name" className="block text-xs font-medium text-[#475569] mb-1">Nickname (Permanent)</label>
                <input id="p-name" type="text" disabled={user.onboardingComplete && !user.isAdmin} value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Aarav" className="w-full px-3 py-2 rounded-lg bg-[#F1F5F9] border border-[#E2E8F0] text-sm text-[#64748B] min-h-[40px] disabled:cursor-not-allowed" />
              </div>
              <div>
                <label htmlFor="p-age" className="block text-xs font-medium text-[#475569] mb-1">Age (Permanent)</label>
                <input id="p-age" type="number" disabled={user.onboardingComplete && !user.isAdmin} min="18" max="35" value={age} onChange={(e) => setAge(e.target.value)} placeholder="25" className="w-full px-3 py-2 rounded-lg bg-[#F1F5F9] border border-[#E2E8F0] text-sm text-[#64748B] min-h-[40px] disabled:cursor-not-allowed" />
              </div>
              <div>
                <label htmlFor="p-gender" className="block text-xs font-medium text-[#475569] mb-1">Gender (Permanent)</label>
                <select id="p-gender" disabled={user.onboardingComplete && !user.isAdmin} value={gender} onChange={(e) => setGender(e.target.value)} className="w-full px-3 py-2 rounded-lg bg-[#F1F5F9] border border-[#E2E8F0] text-sm text-[#64748B] min-h-[40px] disabled:cursor-not-allowed">
                  <option value="">Select gender</option>
                  <option value="Man">Man</option>
                  <option value="Woman">Woman</option>
                  <option value="Non-binary">Non-binary</option>
                </select>
              </div>
              <div>
                <label htmlFor="p-interested" className="block text-xs font-medium text-[#475569] mb-1">Interested in</label>
                <select id="p-interested" value={interestedIn} onChange={(e) => setInterestedIn(e.target.value)} className="w-full px-3 py-2 rounded-lg bg-[#F8FAFC] border border-[#E2E8F0] text-sm min-h-[40px]">
                  <option value="">Select who to show</option>
                  <option value="Women">Women</option>
                  <option value="Men">Men</option>
                  <option value="Everyone">Everyone</option>
                </select>
              </div>
              <div>
                <label htmlFor="p-looking" className="block text-xs font-medium text-[#475569] mb-1">Looking for</label>
                <select id="p-looking" value={lookingFor} onChange={(e) => setLookingFor(e.target.value)} className="w-full px-3 py-2 rounded-lg bg-[#F8FAFC] border border-[#E2E8F0] text-sm min-h-[40px]">
                  <option value="">Select relationship goal</option>
                  <option>Long-term relationship</option>
                  <option>Getting to know someone first</option>
                  <option>Friendship that may develop into a relationship</option>
                  <option>Still figuring it out</option>
                </select>
              </div>
              <div>
                <label htmlFor="p-occupation" className="block text-xs font-medium text-[#475569] mb-1">Occupation</label>
                <input id="p-occupation" type="text" value={occupation} onChange={(e) => setOccupation(e.target.value)} placeholder="e.g. Designer, student, engineer…" className="w-full px-3 py-2 rounded-lg bg-[#F8FAFC] border border-[#E2E8F0] text-sm min-h-[40px]" />
              </div>
              <div>
                <label htmlFor="p-education" className="block text-xs font-medium text-[#475569] mb-1">Education / Study</label>
                <input id="p-education" type="text" value={education} onChange={(e) => setEducation(e.target.value)} placeholder="e.g. B.Com, Delhi University" className="w-full px-3 py-2 rounded-lg bg-[#F8FAFC] border border-[#E2E8F0] text-sm min-h-[40px]" />
              </div>
              <div>
                <label htmlFor="p-languages" className="block text-xs font-medium text-[#475569] mb-1">Languages</label>
                <input id="p-languages" type="text" value={languages} onChange={(e) => setLanguages(e.target.value)} placeholder="e.g. Hindi, English, Marathi" className="w-full px-3 py-2 rounded-lg bg-[#F8FAFC] border border-[#E2E8F0] text-sm min-h-[40px]" />
              </div>
              <div>
                <label htmlFor="p-city" className="block text-xs font-medium text-[#475569] mb-1">City (Permanent)</label>
                <input id="p-city" type="text" disabled={user.onboardingComplete && !user.isAdmin} value={city} onChange={(e) => setCity(e.target.value)} className="w-full px-3 py-2 rounded-lg bg-[#F1F5F9] border border-[#E2E8F0] text-sm text-[#64748B] min-h-[40px] disabled:cursor-not-allowed" />
              </div>
              <div>
                <label htmlFor="p-pronouns" className="block text-xs font-medium text-[#475569] mb-1">Pronouns</label>
                <input id="p-pronouns" type="text" value={pronouns} onChange={(e) => setPronouns(e.target.value)} placeholder="e.g. he/him" className="w-full px-3 py-2 rounded-lg bg-[#F8FAFC] border border-[#E2E8F0] text-sm min-h-[40px]" />
              </div>
            </div>

            <p className="text-xs font-semibold uppercase tracking-wider text-[#64748B] pt-1">Lifestyle &amp; Personality</p>
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
              <div>
                <label htmlFor="p-religion" className="block text-xs font-medium text-[#475569] mb-1">Religion / Beliefs</label>
                <select id="p-religion" value={religion} onChange={(e) => setReligion(e.target.value)} className="w-full px-3 py-2 rounded-lg bg-[#F8FAFC] border border-[#E2E8F0] text-sm min-h-[40px]">
                  <option value="">Select religion</option>
                  <option>Hindu</option>
                  <option>Muslim</option>
                  <option>Christian</option>
                  <option>Sikh</option>
                  <option>Jain</option>
                  <option>Buddhist</option>
                  <option>Spiritual</option>
                  <option>Agnostic</option>
                  <option>Atheist</option>
                  <option>Prefer not to say</option>
                </select>
              </div>
              <div>
                <label htmlFor="p-pets" className="block text-xs font-medium text-[#475569] mb-1">Pets</label>
                <select id="p-pets" value={pets} onChange={(e) => setPets(e.target.value)} className="w-full px-3 py-2 rounded-lg bg-[#F8FAFC] border border-[#E2E8F0] text-sm min-h-[40px]">
                  <option value="">Select pets preference</option>
                  <option>Yes — have a pet</option>
                  <option>Yes — love pets</option>
                  <option>No pets</option>
                  <option>Allergic to pets</option>
                </select>
              </div>
              <div>
                <label htmlFor="p-gym" className="block text-xs font-medium text-[#475569] mb-1">Gym &amp; Fitness</label>
                <select id="p-gym" value={gym} onChange={(e) => setGym(e.target.value)} className="w-full px-3 py-2 rounded-lg bg-[#F8FAFC] border border-[#E2E8F0] text-sm min-h-[40px]">
                  <option value="">Select fitness routine</option>
                  <option>Daily gym / workout</option>
                  <option>3–5x a week</option>
                  <option>Sometimes / active</option>
                  <option>Not into gym</option>
                </select>
              </div>
              <div>
                <label htmlFor="p-social" className="block text-xs font-medium text-[#475569] mb-1">Introvert / Extrovert</label>
                <select id="p-social" value={introvertExtrovert} onChange={(e) => setIntrovertExtrovert(e.target.value)} className="w-full px-3 py-2 rounded-lg bg-[#F8FAFC] border border-[#E2E8F0] text-sm min-h-[40px]">
                  <option value="">Select energy type</option>
                  <option>Introvert</option>
                  <option>Ambivert</option>
                  <option>Extrovert</option>
                </select>
              </div>
              <div>
                <label htmlFor="p-diet" className="block text-xs font-medium text-[#475569] mb-1">Food / Diet</label>
                <select id="p-diet" value={diet} onChange={(e) => setDiet(e.target.value)} className="w-full px-3 py-2 rounded-lg bg-[#F8FAFC] border border-[#E2E8F0] text-sm min-h-[40px]">
                  <option value="">Select diet</option>
                  <option>Vegetarian</option>
                  <option>Non-Veg</option>
                  <option>Eggetarian</option>
                  <option>Vegan</option>
                </select>
              </div>
              <div>
                <label htmlFor="p-sleep" className="block text-xs font-medium text-[#475569] mb-1">Sleep Rhythm</label>
                <select id="p-sleep" value={sleepSchedule} onChange={(e) => setSleepSchedule(e.target.value)} className="w-full px-3 py-2 rounded-lg bg-[#F8FAFC] border border-[#E2E8F0] text-sm min-h-[40px]">
                  <option value="">Select sleep rhythm</option>
                  <option>Early Bird</option>
                  <option>Night Owl</option>
                  <option>Flexible</option>
                </select>
              </div>
            </div>

            <p className="text-xs font-semibold uppercase tracking-wider text-[#64748B] pt-1">Appearance</p>
            <div className="grid sm:grid-cols-2 gap-3">
              <div>
                <label htmlFor="p-height" className="block text-xs font-medium text-[#475569] mb-1">Height (Permanent)</label>
                <select id="p-height" disabled={user.onboardingComplete && !user.isAdmin} value={height} onChange={(e) => setHeight(e.target.value)} className="w-full px-3 py-2 rounded-lg bg-[#F1F5F9] border border-[#E2E8F0] text-sm text-[#64748B] min-h-[40px] disabled:cursor-not-allowed">
                  <option value="">Select height</option>
                  <option>5&apos;2&quot; (157 cm)</option>
                  <option>5&apos;5&quot; (165 cm)</option>
                  <option>5&apos;8&quot; (173 cm)</option>
                  <option>5&apos;10&quot; (178 cm)</option>
                  <option>6&apos;0&quot;+ (183 cm+)</option>
                </select>
              </div>
              <div>
                <label htmlFor="p-build" className="block text-xs font-medium text-[#475569] mb-1">Build (Permanent)</label>
                <select id="p-build" disabled={user.onboardingComplete && !user.isAdmin} value={build} onChange={(e) => setBuild(e.target.value)} className="w-full px-3 py-2 rounded-lg bg-[#F1F5F9] border border-[#E2E8F0] text-sm text-[#64748B] min-h-[40px] disabled:cursor-not-allowed">
                  <option value="">Select build</option>
                  <option>Slim</option>
                  <option>Athletic</option>
                  <option>Average</option>
                  <option>Curvy</option>
                </select>
              </div>
              <div>
                <label htmlFor="p-style" className="block text-xs font-medium text-[#475569] mb-1">Style</label>
                <select id="p-style" value={style} onChange={(e) => setStyle(e.target.value)} className="w-full px-3 py-2 rounded-lg bg-[#F8FAFC] border border-[#E2E8F0] text-sm min-h-[40px]">
                  <option value="">Select style</option>
                  <option>Minimalist &amp; Clean</option>
                  <option>Streetwear</option>
                  <option>Classic &amp; Smart</option>
                  <option>Cozy &amp; Casual</option>
                </select>
              </div>
              <div>
                <label htmlFor="p-lookdesc" className="block text-xs font-medium text-[#475569] mb-1">Look description</label>
                <input id="p-lookdesc" type="text" value={lookDescription} onChange={(e) => setLookDescription(e.target.value)} placeholder="e.g. Curly hair, brown eyes, glasses…" className="w-full px-3 py-2 rounded-lg bg-[#F8FAFC] border border-[#E2E8F0] text-sm min-h-[40px]" />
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

            <p className="text-xs font-semibold uppercase tracking-wider text-[#64748B] pt-1">Describe yourself more</p>
            <div>
              <label htmlFor="p-describe" className="block text-xs font-medium text-[#475569] mb-1">Describe Yourself</label>
              <textarea id="p-describe" rows={3} value={describeYourself} onChange={(e) => setDescribeYourself(e.target.value)} placeholder="In your own words — your personality, values, and the kind of person you are…" className="w-full px-3 py-2 rounded-lg bg-[#F8FAFC] border border-[#E2E8F0] text-sm" />
            </div>
            <div>
              <label htmlFor="p-perfectday" className="block text-xs font-medium text-[#475569] mb-1">My Perfect Day</label>
              <textarea id="p-perfectday" rows={2} value={perfectDay} onChange={(e) => setPerfectDay(e.target.value)} placeholder="e.g. Slow morning, long drive, good food, and a conversation that goes past midnight…" className="w-full px-3 py-2 rounded-lg bg-[#F8FAFC] border border-[#E2E8F0] text-sm" />
            </div>
            <div>
              <label htmlFor="p-lookingnote" className="block text-xs font-medium text-[#475569] mb-1">What I&apos;m Looking For (in your words)</label>
              <textarea id="p-lookingnote" rows={2} value={lookingForNote} onChange={(e) => setLookingForNote(e.target.value)} placeholder="e.g. Someone kind and honest, who enjoys both quiet evenings and small adventures…" className="w-full px-3 py-2 rounded-lg bg-[#F8FAFC] border border-[#E2E8F0] text-sm" />
            </div>
            {aboutError && (
              <p role="alert" className="text-xs font-medium text-red-700 bg-red-50 border border-red-200 rounded-lg px-3 py-2">
                {aboutError}
              </p>
            )}
            <div className="flex justify-end">
              <button type="submit" disabled={savingAbout} className="px-5 py-2 rounded-lg bg-[#0F172A] text-white text-xs font-semibold min-h-[40px] disabled:opacity-60">
                {savingAbout ? 'Saving…' : 'Save About Details'}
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
                <p className="text-xs text-[#64748B]">Gender</p>
                <p className="text-sm font-semibold text-[#0F172A]">{sections.about.gender}</p>
              </div>
              <div className="p-3 rounded-lg bg-[#F8FAFC] border border-[#E2E8F0]">
                <p className="text-xs text-[#64748B]">Interested In</p>
                <p className="text-sm font-semibold text-[#0F172A]">{sections.about.interestedIn}</p>
              </div>
              <div className="p-3 rounded-lg bg-[#F8FAFC] border border-[#E2E8F0]">
                <p className="text-xs text-[#64748B]">Looking For</p>
                <p className="text-sm font-semibold text-[#0F172A]">{sections.about.lookingFor}</p>
              </div>
              <div className="p-3 rounded-lg bg-[#F8FAFC] border border-[#E2E8F0]">
                <p className="text-xs text-[#64748B]">Occupation</p>
                <p className="text-sm font-semibold text-[#0F172A]">{sections.about.occupation}</p>
              </div>
              <div className="p-3 rounded-lg bg-[#F8FAFC] border border-[#E2E8F0]">
                <p className="text-xs text-[#64748B]">Education</p>
                <p className="text-sm font-semibold text-[#0F172A]">{sections.about.education}</p>
              </div>
              <div className="p-3 rounded-lg bg-[#F8FAFC] border border-[#E2E8F0]">
                <p className="text-xs text-[#64748B]">Languages</p>
                <p className="text-sm font-semibold text-[#0F172A]">{sections.about.languages}</p>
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
                <p className="text-xs text-[#64748B]">Religion</p>
                <p className="text-sm font-semibold text-[#0F172A]">{sections.about.religion}</p>
              </div>
              <div className="p-3 rounded-lg bg-[#F8FAFC] border border-[#E2E8F0]">
                <p className="text-xs text-[#64748B]">Pets</p>
                <p className="text-sm font-semibold text-[#0F172A]">{sections.about.pets}</p>
              </div>
              <div className="p-3 rounded-lg bg-[#F8FAFC] border border-[#E2E8F0]">
                <p className="text-xs text-[#64748B]">Gym / Fitness</p>
                <p className="text-sm font-semibold text-[#0F172A]">{sections.about.gym}</p>
              </div>
              <div className="p-3 rounded-lg bg-[#F8FAFC] border border-[#E2E8F0]">
                <p className="text-xs text-[#64748B]">Social Type</p>
                <p className="text-sm font-semibold text-[#0F172A]">{sections.about.introvertExtrovert}</p>
              </div>
              <div className="p-3 rounded-lg bg-[#F8FAFC] border border-[#E2E8F0]">
                <p className="text-xs text-[#64748B]">Diet</p>
                <p className="text-sm font-semibold text-[#0F172A]">{sections.about.diet}</p>
              </div>
              <div className="p-3 rounded-lg bg-[#F8FAFC] border border-[#E2E8F0]">
                <p className="text-xs text-[#64748B]">Sleep Rhythm</p>
                <p className="text-sm font-semibold text-[#0F172A]">{sections.about.sleepSchedule}</p>
              </div>
              <div className="p-3 rounded-lg bg-[#F8FAFC] border border-[#E2E8F0]">
                <p className="text-xs text-[#64748B]">Look Description</p>
                <p className="text-xs font-medium text-[#0F172A]">{sections.about.lookDescription || 'Not specified'}</p>
              </div>
            </div>
            {Array.isArray(user.vibeImages) && user.vibeImages.length > 0 && (
              <div className="space-y-2">
                <p className="text-xs font-semibold uppercase tracking-wider text-[#64748B]">My Images (About)</p>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  {user.vibeImages.map((img, idx) => (
                    <div key={img.id || idx} className="aspect-square rounded-xl overflow-hidden border border-[#E2E8F0] bg-white">
                      <img src={img.dataUrl} alt={`About ${idx + 1}`} className="w-full h-full object-cover" />
                    </div>
                  ))}
                </div>
              </div>
            )}
            {sections.about.bio && (
              <p className="text-sm text-[#0F172A] bg-[#F8FAFC] border border-[#E2E8F0] rounded-lg p-4">
                &ldquo;{sections.about.bio}&rdquo;
              </p>
            )}
            {sections.about.likesSummary && (
              <div className="bg-[#F8FAFC] border border-[#E2E8F0] rounded-lg p-4 space-y-1">
                <p className="text-xs font-semibold uppercase tracking-wider text-[#64748B]">What I Like</p>
                <p className="text-sm text-[#0F172A] leading-relaxed">{sections.about.likesSummary}</p>
              </div>
            )}
            {sections.about.describeYourself && (
              <div className="bg-[#F8FAFC] border border-[#E2E8F0] rounded-lg p-4 space-y-1">
                <p className="text-xs font-semibold uppercase tracking-wider text-[#64748B]">Describe Yourself</p>
                <p className="text-sm text-[#0F172A] leading-relaxed">{sections.about.describeYourself}</p>
              </div>
            )}
            {sections.about.perfectDay && (
              <div className="bg-[#F8FAFC] border border-[#E2E8F0] rounded-lg p-4 space-y-1">
                <p className="text-xs font-semibold uppercase tracking-wider text-[#64748B]">My Perfect Day</p>
                <p className="text-sm text-[#0F172A] leading-relaxed">{sections.about.perfectDay}</p>
              </div>
            )}
            {sections.about.lookingForNote && (
              <div className="bg-[#F8FAFC] border border-[#E2E8F0] rounded-lg p-4 space-y-1">
                <p className="text-xs font-semibold uppercase tracking-wider text-[#64748B]">What I&apos;m Looking For</p>
                <p className="text-sm text-[#0F172A] leading-relaxed">{sections.about.lookingForNote}</p>
              </div>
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
            <InteractiveSituationsSection situations={sections.situations} />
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
          <span>About details (name, age, city, height, occupation…) can be edited anytime above. Personality question answers stay locked.</span>
          <ShieldCheck className="w-4 h-4 text-[#166534] ml-2" aria-hidden="true" />
          <span>Email, real name, ID, selfie, emergency contact, and exact location are never public.</span>
        </div>
      </div>
    </AppShell>
  );
}
