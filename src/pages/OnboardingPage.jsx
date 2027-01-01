import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowLeft, ShieldCheck, Upload, Camera, CheckCircle2, Sparkles } from 'lucide-react';
import { useApp, isAdminEmail } from '../context/AppContext';
import { auth } from '../firebase';
import PhotoManager from '../components/PhotoManager';
import ProfileAvatarPicker, { buildAvatarUrl } from '../components/ProfileAvatarPicker';
import { containsTenDigitNumber } from '../utils/safetyGuard';
import { resizeAndCompressImage } from '../utils/imageCompress';
import {
  FridaySceneScreen,
  SocialBatteryScreen,
  EmotionalReflexScreen,
  TextingRhythmScreen,
} from '../components/vibe-onboarding/VibeScreens';
import {
  HumorDialScreen,
  ThisOrThatScreen,
  LoseTrackScreen,
  GreenFlagsScreen,
} from '../components/vibe-onboarding/VibeScreensPart2';
import {
  RaincheckScreen,
  ArgumentLockScreen,
  AwkwardSilenceScreen,
  TrustPaceScreen,
} from '../components/vibe-onboarding/Chapter2Screens';
import {
  AffectionScreen,
  LifeCompassScreen,
  DealbreakerDeckScreen,
  MidnightTopicScreen,
} from '../components/vibe-onboarding/Chapter2ScreensPart2';
import VibeResultCard from '../components/vibe-onboarding/VibeResultCard';
import Chapter3QuestionsScreen from '../components/vibe-onboarding/Chapter3QuestionsScreen';

const PALETTE_BLOBS = {
  warm: ['rgba(251, 146, 60, 0.22)', 'rgba(251, 113, 133, 0.18)'],
  vibrant: ['rgba(244, 114, 182, 0.22)', 'rgba(251, 191, 36, 0.18)'],
  indigo: ['rgba(99, 102, 241, 0.22)', 'rgba(56, 189, 248, 0.18)'],
  sage: ['rgba(16, 185, 129, 0.20)', 'rgba(56, 189, 248, 0.18)'],
  midnight: ['rgba(79, 70, 229, 0.45)', 'rgba(139, 92, 246, 0.35)'],
};

export default function OnboardingPage() {
  const { user, updateUser, saveOnboardingStep, finishOnboarding } = useApp();
  const navigate = useNavigate();

  // 0 = Basics/Face, 1..8 = Chapter 1, 85 = Interstitial, 9..16 = Chapter 2, 99 = Result
  const [screen, setScreen] = useState(user.onboardingStep || 0);
  const [direction, setDirection] = useState(1);
  const [palette, setPalette] = useState('warm');
  const [chapter2Done, setChapter2Done] = useState(false);
  const [error, setError] = useState('');

  // Screen 0: Basics, Looks, Photos & Face Match
  const [name, setName] = useState(user.name || '');
  const [age, setAge] = useState(String(user.age || ''));
  const [gender, setGender] = useState(user.gender || 'Man');
  const [interestedIn, setInterestedIn] = useState(user.interestedIn || 'Women');
  const [city, setCity] = useState(user.city || 'Jaipur');
  const [college, setCollege] = useState(user.college || '');
  const [height, setHeight] = useState(user.looks?.height || "5'8\" (173 cm)");
  const [build, setBuild] = useState(user.looks?.build || 'Average');
  const [style, setStyle] = useState(user.looks?.style || 'Minimalist & Clean');
  const [lookDescription, setLookDescription] = useState(user.looks?.lookDescription || '');
  const [idFile, setIdFile] = useState(null);
  const [photos, setPhotos] = useState(user.photos || []);
  const [profileAvatar, setProfileAvatar] = useState(user.profileAvatar || '');
  const [selectedAvatar, setSelectedAvatar] = useState(
    user.selectedAvatar || buildAvatarUrl('adventurer', user.id || 'unblur')
  );
  const [profileAvatarPublic, setProfileAvatarPublic] = useState(Boolean(user.profileAvatarPublic));
  const [selfieFile, setSelfieFile] = useState(null);
  const [verifyingFace, setVerifyingFace] = useState(false);
  const [faceStatus, setFaceStatus] = useState(null);

  const [vibe, setVibe] = useState(() => ({
    fridayScene: user.psychologyProfile?.vibe?.fridayScene || '',
    socialBattery: user.psychologyProfile?.vibe?.socialBattery ?? 55,
    emotionalReflex: user.psychologyProfile?.emotionalProfile?.emotionalReflex || '',
    textingRhythm: user.psychologyProfile?.vibe?.textingRhythm || '',
    humor: user.psychologyProfile?.vibe?.humor || '',
    thisOrThat: user.psychologyProfile?.vibe?.thisOrThat || {},
    interests: user.psychologyProfile?.vibe?.interests || [],
    greenFlags: user.psychologyProfile?.vibe?.greenFlags || [],
    // Chapter 2
    raincheck: user.psychologyProfile?.scenarios?.raincheck || '',
    argumentResponse: user.psychologyProfile?.scenarios?.argumentResponse || '',
    awkwardSilence: user.psychologyProfile?.scenarios?.awkwardSilence || '',
    trustPace: user.psychologyProfile?.emotionalProfile?.trustPace ?? 2,
    affection: user.psychologyProfile?.emotionalProfile?.affection || [],
    lifeCompass: user.psychologyProfile?.lifeCompass || { x: 65, y: 35 },
    dealbreakers: user.psychologyProfile?.dealbreakers || {},
    midnightTopic: user.psychologyProfile?.scenarios?.midnightTopic || '',
    deepQuestions: user.psychologyProfile?.deepQuestions || {},
  }));

  const goTo = (next) => {
    setError('');
    setDirection(next > screen ? 1 : -1);
    setScreen(next);
    saveOnboardingStep(next, {
      name: name.trim() || user.name,
      age: Number(age) || user.age,
      gender,
      interestedIn,
      city: city.trim() || user.city || 'Jaipur',
      college: college.trim() || user.college || '',
      looks: { height, build, style, lookDescription: lookDescription.trim() },
      psychologyProfile: vibe,
    });
  };

  const autoAdvance = (next) => {
    setTimeout(() => goTo(next), 350);
  };

  const handleVerifyFace = async () => {
    setError('');
    if (!idFile || !selfieFile) {
      setError('Upload both your photo and a live selfie first.');
      return;
    }
    setVerifyingFace(true);
    setFaceStatus(null);
    try {
      const [idComp, selfieComp] = await Promise.all([
        resizeAndCompressImage(idFile, 900, 0.8),
        resizeAndCompressImage(selfieFile, 900, 0.8),
      ]);
      const headers = { 'Content-Type': 'application/json' };
      if (auth?.currentUser) {
        headers.Authorization = `Bearer ${await auth.currentUser.getIdToken()}`;
      }
      const res = await fetch('/api/verify-face', {
        method: 'POST',
        headers,
        body: JSON.stringify({
          idBase64: idComp.base64,
          idMimeType: idComp.mimeType,
          selfieBase64: selfieComp.base64,
          selfieMimeType: selfieComp.mimeType,
        }),
      });
      const data = await res.json().catch(() => ({}));
      setFaceStatus(
        res.ok
          ? { verified: Boolean(data.verified), message: data.message }
          : { verified: false, message: data.detail || data.error || 'Verification failed.' }
      );
    } catch {
      setFaceStatus({
        verified: false,
        unavailable: true,
        message: 'Photo check is unavailable right now. You can continue as unverified.',
      });
    } finally {
      setVerifyingFace(false);
    }
  };

  const handleScreen0Next = async () => {
    const numAge = Number(age);
    if (!name.trim() || !age.trim() || !city.trim()) {
      setError('Please enter your name, age (18–35), and city.');
      return;
    }
    if (!Number.isFinite(numAge) || numAge < 18 || numAge > 35) {
      setError('Only users aged 18 to 35 are allowed.');
      return;
    }
    if ([name, city, college, lookDescription].some((f) => containsTenDigitNumber(f))) {
      setError('Sharing a 10-digit mobile number is not permitted. Sharing your phone number with unknown users is not safe.');
      return;
    }
    if (auth?.currentUser) {
      try {
        const token = await auth.currentUser.getIdToken();
        const res = await fetch('/api/auth/validate-age', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
          body: JSON.stringify({ age: numAge }),
        });
        const data = await res.json().catch(() => ({}));
        if (!res.ok || !data.valid) {
          setError(data.error || 'Server rejected age: only 18 to 35 years old is allowed.');
          return;
        }
      } catch {
        // RTDB .validate rule also enforces 18-35 server-side
      }
    }
    if (!faceStatus?.verified && !faceStatus?.unavailable) {
      setError('Please verify your face match before continuing.');
      return;
    }
    goTo(1);
  };

  const handleAdminSkip = () => {
    if (!user.isAdmin && !isAdminEmail(user.email)) return;
    setError('');
    if (screen === 8) goTo(85);
    else if (screen === 85) goTo(9);
    else if (screen === 16) goTo(17);
    else if (screen === 17) {
      setChapter2Done(true);
      goTo(99);
    } else if (screen < 17) goTo(screen + 1);
    else {
      updateUser({ isAdmin: true });
      handleConfirmVibe({ archetype: 'Driven Night-Owl · Care-First Resolver', ...vibe });
    }
  };

  const handleConfirmVibe = async (payload) => {
    await finishOnboarding({
      name: name.trim() || user.name,
      age: Number(age) || user.age,
      gender,
      interestedIn,
      city: city.trim() || user.city || 'Jaipur',
      college: college.trim() || user.college || '',
      looks: {
        height,
        build,
        style,
        lookDescription: lookDescription.trim(),
      },
      photos,
      profilePhotosCount: photos.length,
      profileAvatar,
      selectedAvatar,
      profileAvatarPublic,
      verificationLevel: faceStatus?.verified ? 'Level 2 — Photo matched' : 'Level 1 — Registered',
      psychologyProfile: payload,
    });
    navigate('/dashboard');
  };

  const isMidnight = screen === 16;
  const activePalette = isMidnight ? 'midnight' : palette;
  const [blobA, blobB] = PALETTE_BLOBS[activePalette] || PALETTE_BLOBS.warm;

  const isChapter2 = screen >= 9 && screen <= 16;
  const activeSegment = isChapter2 ? screen - 9 : screen >= 1 && screen <= 8 ? screen - 1 : -1;
  const chapterLabel =
    screen === 0
      ? 'Verification'
      : screen === 85
        ? 'Chapter 1 Complete'
        : screen === 17
          ? 'Chapter 3 · Deep Q&A'
          : screen === 99
            ? 'Vibe Card'
            : isChapter2
              ? `Chapter 2 · Depth (${screen - 8}/8)`
              : `Chapter 1 · Vibe (${screen}/8)`;

  return (
    <div
      className={`min-h-[100dvh] w-full md:py-8 md:px-4 flex items-center justify-center relative overflow-hidden transition-colors duration-700 ${isMidnight ? 'bg-slate-950' : 'bg-slate-100'
        }`}
    >
      {/* Dynamic Ambient Radial Gradient Blobs */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 transition-all duration-700"
        style={{
          background: `radial-gradient(circle at 18% 20%, ${blobA}, transparent 45%), radial-gradient(circle at 82% 80%, ${blobB}, transparent 45%), ${isMidnight ? '#020617' : '#F1F5F9'
            }`,
        }}
      />

      {/* Mobile-First Phone Viewport Frame */}
      <div
        className={`relative z-10 w-full h-[100dvh] md:h-auto md:min-h-[740px] md:max-h-[860px] max-w-[430px] backdrop-blur-xl md:rounded-[32px] md:border md:shadow-2xl flex flex-col overflow-hidden transition-colors duration-500 ${isMidnight
          ? 'bg-slate-900/85 md:border-white/15 text-white'
          : 'bg-white/75 md:border-white/80 text-slate-900'
          }`}
      >
        {/* Instagram Stories-Style 8-Segment Progress Bar */}
        <div className="px-4 pt-4 pb-3 space-y-3 flex-shrink-0">
          {screen >= 1 && screen <= 16 && screen !== 85 && (
            <div className="grid grid-cols-8 gap-1">
              {Array.from({ length: 8 }).map((_, idx) => (
                <div
                  key={idx}
                  className={`h-1 rounded-full overflow-hidden ${isMidnight ? 'bg-white/20' : 'bg-slate-200'
                    }`}
                >
                  <div
                    className={`h-full transition-all duration-300 ${isMidnight ? 'bg-indigo-400' : 'bg-slate-900'
                      }`}
                    style={{
                      width: idx < activeSegment ? '100%' : idx === activeSegment ? '55%' : '0%',
                    }}
                  />
                </div>
              ))}
            </div>
          )}

          <div className="flex items-center justify-between">
            <button
              type="button"
              onClick={() => {
                if (screen === 0) navigate('/auth');
                else if (screen === 85) goTo(8);
                else if (screen === 9) goTo(85);
                else if (screen === 99) goTo(chapter2Done ? 16 : 85);
                else goTo(screen - 1);
              }}
              aria-label="Go back"
              className={`p-2 -ml-2 rounded-full min-w-[40px] min-h-[40px] flex items-center justify-center ${isMidnight ? 'hover:bg-white/10 text-slate-200' : 'hover:bg-slate-200/60 text-slate-700'
                }`}
            >
              <ArrowLeft className="w-4 h-4" aria-hidden="true" />
            </button>

            <span className={`text-xs font-semibold ${isMidnight ? 'text-indigo-200' : 'text-slate-500'}`}>
              {chapterLabel}
            </span>

            <div className="flex items-center gap-2">
              {(user.isAdmin || isAdminEmail(user.email)) && (
                <>
                  <Link
                    to="/dashboard"
                    className={`text-xs font-medium ${isMidnight ? 'text-slate-300' : 'text-slate-600 hover:text-slate-900'}`}
                  >
                    Home
                  </Link>
                  <button
                    type="button"
                    onClick={handleAdminSkip}
                    className={`text-xs font-semibold hover:underline ${
                      isMidnight ? 'text-indigo-300' : 'text-blue-700'
                    }`}
                  >
                    Admin Skip
                  </button>
                </>
              )}
            </div>
          </div>
        </div>

        {/* Animated Screen Content */}
        <div className="flex-1 overflow-y-auto no-scrollbar px-5 pb-6 pt-1">
          <AnimatePresence mode="wait" custom={direction}>
            <motion.div
              key={screen}
              custom={direction}
              initial={{ opacity: 0, x: direction * 28 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: direction * -28 }}
              transition={{ duration: 0.24, ease: 'easeOut' }}
            >
              {screen === 0 && (
                <div className="space-y-4">
                  <div className="space-y-1">
                    <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700">
                      <ShieldCheck className="w-3.5 h-3.5" aria-hidden="true" />
                      Identity &amp; Face Check
                    </span>
                    <h1 className="font-display text-2xl font-semibold text-slate-900">Quick basics first</h1>
                    <p className="text-[11px] text-slate-600 leading-snug">
                      Your nickname and personality answers will be visible on your public profile (you can hide any section later). Email, real name, original photos, ID/selfie, and emergency contact are never public.
                    </p>
                  </div>

                  <div className="grid grid-cols-2 gap-2.5">
                    <div>
                      <label htmlFor="v-name" className="block text-xs font-medium text-slate-600 mb-1">Nickname (public) *</label>
                      <input id="v-name" type="text" value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. MidnightReader" className="w-full px-3 py-2.5 rounded-xl bg-white/90 border border-slate-200 text-sm min-h-[44px]" />
                    </div>
                    <div>
                      <label htmlFor="v-age" className="block text-xs font-medium text-slate-600 mb-1">Age (18–35) *</label>
                      <input id="v-age" type="number" min="18" max="35" value={age} onChange={(e) => setAge(e.target.value)} placeholder="25" className="w-full px-3 py-2.5 rounded-xl bg-white/90 border border-slate-200 text-sm min-h-[44px]" />
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-2.5">
                    <div>
                      <label htmlFor="v-gender" className="block text-xs font-medium text-slate-600 mb-1">Gender</label>
                      <select
                        id="v-gender"
                        value={gender}
                        onChange={(e) => {
                          setGender(e.target.value);
                          if (e.target.value === 'Man') setInterestedIn('Women');
                          if (e.target.value === 'Woman') setInterestedIn('Men');
                        }}
                        className="w-full px-3 py-2.5 rounded-xl bg-white/90 border border-slate-200 text-sm min-h-[44px]"
                      >
                        <option value="Man">Man</option>
                        <option value="Woman">Woman</option>
                        <option value="Non-binary">Non-binary</option>
                      </select>
                    </div>
                    <div>
                      <label htmlFor="v-show" className="block text-xs font-medium text-slate-600 mb-1">Show me</label>
                      <select id="v-show" value={interestedIn} onChange={(e) => setInterestedIn(e.target.value)} className="w-full px-3 py-2.5 rounded-xl bg-white/90 border border-slate-200 text-sm min-h-[44px]">
                        <option value="Women">Women</option>
                        <option value="Men">Men</option>
                        <option value="Everyone">Everyone</option>
                      </select>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-2.5">
                    <div>
                      <label htmlFor="v-city" className="block text-xs font-medium text-slate-600 mb-1">Location *</label>
                      <select
                        id="v-city"
                        value={city}
                        onChange={(e) => setCity(e.target.value)}
                        className="w-full px-3 py-2.5 rounded-xl bg-white/90 border border-slate-200 text-sm min-h-[44px]"
                      >
                        <option value="Jaipur">Jaipur</option>
                      </select>
                    </div>
                    <div>
                      <label htmlFor="v-college" className="block text-xs font-medium text-slate-600 mb-1">College Name *</label>
                      <input
                        id="v-college"
                        type="text"
                        value={college}
                        onChange={(e) => setCollege(e.target.value)}
                        placeholder="e.g. VGU Jaipur"
                        className="w-full px-3 py-2.5 rounded-xl bg-white/90 border border-slate-200 text-sm min-h-[44px]"
                      />
                    </div>
                  </div>

                  {/* Height & Appearance Options */}
                  <div className="grid grid-cols-3 gap-2">
                    <div>
                      <label htmlFor="v-height" className="block text-xs font-medium text-slate-600 mb-1">Height</label>
                      <select id="v-height" value={height} onChange={(e) => setHeight(e.target.value)} className="w-full px-2 py-2 rounded-xl bg-white/90 border border-slate-200 text-xs min-h-[40px]">
                        <option>5&apos;2&quot; (157 cm)</option>
                        <option>5&apos;5&quot; (165 cm)</option>
                        <option>5&apos;8&quot; (173 cm)</option>
                        <option>5&apos;10&quot; (178 cm)</option>
                        <option>6&apos;0&quot;+ (183 cm+)</option>
                      </select>
                    </div>
                    <div>
                      <label htmlFor="v-build" className="block text-xs font-medium text-slate-600 mb-1">Build</label>
                      <select id="v-build" value={build} onChange={(e) => setBuild(e.target.value)} className="w-full px-2 py-2 rounded-xl bg-white/90 border border-slate-200 text-xs min-h-[40px]">
                        <option>Slim</option>
                        <option>Athletic</option>
                        <option>Average</option>
                        <option>Curvy</option>
                      </select>
                    </div>
                    <div>
                      <label htmlFor="v-style" className="block text-xs font-medium text-slate-600 mb-1">Style</label>
                      <select id="v-style" value={style} onChange={(e) => setStyle(e.target.value)} className="w-full px-2 py-2 rounded-xl bg-white/90 border border-slate-200 text-xs min-h-[40px]">
                        <option>Minimalist &amp; Clean</option>
                        <option>Streetwear</option>
                        <option>Classic &amp; Smart</option>
                        <option>Cozy &amp; Casual</option>
                      </select>
                    </div>
                  </div>

                  <div>
                    <label htmlFor="v-looks" className="block text-xs font-medium text-slate-600 mb-1">Describe your looks (shown on profile)</label>
                    <input id="v-looks" type="text" value={lookDescription} onChange={(e) => setLookDescription(e.target.value)} placeholder="e.g. Curly hair, brown eyes, glasses..." className="w-full px-3 py-2 rounded-xl bg-white/90 border border-slate-200 text-xs min-h-[40px]" />
                  </div>

                  <div className="grid grid-cols-2 gap-2.5">
                    <label className="flex flex-col items-center justify-center gap-1.5 p-3 rounded-xl border border-dashed border-slate-300 bg-white/70 text-center cursor-pointer min-h-[76px]">
                      <Upload className="w-4 h-4 text-slate-700" aria-hidden="true" />
                      <span className="text-[11px] font-medium text-slate-700 truncate max-w-full">
                        {idFile ? idFile.name : 'Main Profile Photo *'}
                      </span>
                      <input type="file" accept="image/*" className="sr-only" onChange={(e) => { setIdFile(e.target.files?.[0] || null); setFaceStatus(null); }} />
                    </label>
                    <label className="flex flex-col items-center justify-center gap-1.5 p-3 rounded-xl border border-dashed border-slate-300 bg-white/70 text-center cursor-pointer min-h-[76px]">
                      <Camera className="w-4 h-4 text-slate-700" aria-hidden="true" />
                      <span className="text-[11px] font-medium text-slate-700 truncate max-w-full">
                        {selfieFile ? selfieFile.name : 'Live Selfie *'}
                      </span>
                      <input type="file" accept="image/*" capture="user" className="sr-only" onChange={(e) => { setSelfieFile(e.target.files?.[0] || null); setFaceStatus(null); }} />
                    </label>
                  </div>

                  <ProfileAvatarPicker
                    compact
                    avatar={profileAvatar}
                    selectedAvatar={selectedAvatar}
                    isPublic={profileAvatarPublic}
                    onChangeAvatar={(next) => {
                      setProfileAvatar(next);
                      updateUser({ profileAvatar: next });
                    }}
                    onChangeSelectedAvatar={(nextAv) => {
                      setSelectedAvatar(nextAv);
                      updateUser({ selectedAvatar: nextAv });
                    }}
                    onChangePublic={(nextPub) => {
                      setProfileAvatarPublic(nextPub);
                      updateUser({ profileAvatarPublic: nextPub });
                    }}
                  />

                  <PhotoManager
                    photos={photos}
                    onChange={(next) => {
                      setPhotos(next);
                      updateUser({ photos: next, profilePhotosCount: next.length });
                    }}
                  />

                  <button type="button" disabled={verifyingFace} onClick={handleVerifyFace} className="w-full py-2.5 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-900 min-h-[42px]">
                    {verifyingFace ? 'Verifying...' : 'Verify Face Match'}
                  </button>

                  {faceStatus && (
                    <div className={`p-2.5 rounded-xl text-xs flex items-center gap-2 border ${faceStatus.verified ? 'bg-emerald-50 border-emerald-200 text-emerald-800' : 'bg-red-50 border-red-200 text-red-700'}`}>
                      {faceStatus.verified && <CheckCircle2 className="w-4 h-4 flex-shrink-0" aria-hidden="true" />}
                      <span>{faceStatus.message}</span>
                    </div>
                  )}

                  {error && <p role="alert" className="text-xs text-red-700 bg-red-50 border border-red-200 rounded-xl p-2.5">{error}</p>}

                  <motion.button type="button" whileTap={{ scale: 0.97 }} onClick={handleScreen0Next} className="w-full py-3.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-sm font-semibold min-h-[48px]">
                    Start Vibe Discovery
                  </motion.button>
                </div>
              )}

              {/* Chapter 1: Screens 1-8 */}
              {screen === 1 && (
                <FridaySceneScreen
                  value={vibe.fridayScene}
                  onSelect={(val, pal) => {
                    setVibe((v) => ({ ...v, fridayScene: val }));
                    setPalette(pal);
                    autoAdvance(2);
                  }}
                />
              )}
              {screen === 2 && (
                <SocialBatteryScreen
                  value={vibe.socialBattery}
                  onChange={(val) => {
                    setVibe((v) => ({ ...v, socialBattery: val }));
                    setPalette(val <= 30 ? 'indigo' : val <= 70 ? 'sage' : 'warm');
                  }}
                  onNext={() => goTo(3)}
                />
              )}
              {screen === 3 && (
                <EmotionalReflexScreen
                  value={vibe.emotionalReflex}
                  onSelect={(val) => {
                    setVibe((v) => ({ ...v, emotionalReflex: val }));
                    autoAdvance(4);
                  }}
                />
              )}
              {screen === 4 && (
                <TextingRhythmScreen
                  value={vibe.textingRhythm}
                  onSelect={(val) => {
                    setVibe((v) => ({ ...v, textingRhythm: val }));
                    autoAdvance(5);
                  }}
                />
              )}
              {screen === 5 && (
                <HumorDialScreen
                  value={vibe.humor}
                  onSelect={(val) => {
                    setVibe((v) => ({ ...v, humor: val }));
                    autoAdvance(6);
                  }}
                />
              )}
              {screen === 6 && (
                <ThisOrThatScreen
                  answers={vibe.thisOrThat}
                  onComplete={(updated, isLast) => {
                    setVibe((v) => ({ ...v, thisOrThat: updated }));
                    if (isLast) autoAdvance(7);
                  }}
                />
              )}
              {screen === 7 && (
                <LoseTrackScreen
                  selected={vibe.interests}
                  onToggle={(id) => {
                    setVibe((v) => {
                      const exists = v.interests.includes(id);
                      if (exists) return { ...v, interests: v.interests.filter((x) => x !== id) };
                      if (v.interests.length >= 4) return v;
                      return { ...v, interests: [...v.interests, id] };
                    });
                  }}
                  onNext={() => goTo(8)}
                />
              )}
              {screen === 8 && (
                <GreenFlagsScreen
                  selected={vibe.greenFlags}
                  onToggle={(flag) => {
                    setVibe((v) => {
                      const exists = v.greenFlags.includes(flag);
                      if (exists) return { ...v, greenFlags: v.greenFlags.filter((x) => x !== flag) };
                      if (v.greenFlags.length >= 2) return v;
                      return { ...v, greenFlags: [...v.greenFlags, flag] };
                    });
                  }}
                  onFinish={() => goTo(85)}
                />
              )}

              {/* Transitional Interstitial Screen */}
              {screen === 85 && (
                <div className="py-12 text-center space-y-6">
                  <div className="w-14 h-14 rounded-2xl bg-slate-900 text-white mx-auto flex items-center justify-center">
                    <Sparkles className="w-6 h-6" aria-hidden="true" />
                  </div>
                  <div className="space-y-2">
                    <h2 className="font-display text-3xl font-semibold text-slate-900">
                      Surface Vibe Captured ✨
                    </h2>
                    <p className="text-sm text-slate-600 max-w-xs mx-auto leading-relaxed">
                      Answer 8 quick real-life scenarios to unlock your Deep Compatibility Profile.
                    </p>
                  </div>
                  <div className="space-y-3 pt-2">
                    <motion.button
                      type="button"
                      whileTap={{ scale: 0.97 }}
                      onClick={() => goTo(9)}
                      className="w-full py-3.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-sm font-semibold min-h-[48px]"
                    >
                      Go Deeper (60s)
                    </motion.button>
                  </div>
                </div>
              )}

              {/* Chapter 2: Screens 9-16 */}
              {screen === 9 && (
                <RaincheckScreen
                  value={vibe.raincheck}
                  onSelect={(val) => {
                    setVibe((v) => ({ ...v, raincheck: val }));
                    autoAdvance(10);
                  }}
                />
              )}
              {screen === 10 && (
                <ArgumentLockScreen
                  value={vibe.argumentResponse}
                  onSelect={(val) => {
                    setVibe((v) => ({ ...v, argumentResponse: val }));
                    autoAdvance(11);
                  }}
                />
              )}
              {screen === 11 && (
                <AwkwardSilenceScreen
                  value={vibe.awkwardSilence}
                  onSelect={(val) => {
                    setVibe((v) => ({ ...v, awkwardSilence: val }));
                    autoAdvance(12);
                  }}
                />
              )}
              {screen === 12 && (
                <TrustPaceScreen
                  value={vibe.trustPace}
                  onChange={(val) => setVibe((v) => ({ ...v, trustPace: val }))}
                  onNext={() => goTo(13)}
                />
              )}
              {screen === 13 && (
                <AffectionScreen
                  selected={vibe.affection}
                  onToggle={(id) => {
                    setVibe((v) => {
                      const exists = v.affection.includes(id);
                      if (exists) return { ...v, affection: v.affection.filter((x) => x !== id) };
                      if (v.affection.length >= 2) return v;
                      return { ...v, affection: [...v.affection, id] };
                    });
                  }}
                  onNext={() => goTo(14)}
                />
              )}
              {screen === 14 && (
                <LifeCompassScreen
                  value={vibe.lifeCompass}
                  onChange={(coords) => setVibe((v) => ({ ...v, lifeCompass: coords }))}
                  onLockIn={() => goTo(15)}
                />
              )}
              {screen === 15 && (
                <DealbreakerDeckScreen
                  answers={vibe.dealbreakers}
                  onResolve={(updated, isLast) => {
                    setVibe((v) => ({ ...v, dealbreakers: updated }));
                    if (isLast) autoAdvance(16);
                  }}
                />
              )}
              {screen === 16 && (
                <MidnightTopicScreen
                  value={vibe.midnightTopic}
                  onSelect={(val) => {
                    setVibe((v) => ({ ...v, midnightTopic: val }));
                    setChapter2Done(true);
                    autoAdvance(17);
                  }}
                />
              )}

              {/* Chapter 3: Combined 23 Lifestyle, Situational & Relationship Questions */}
              {screen === 17 && (
                <Chapter3QuestionsScreen
                  answers={vibe.deepQuestions}
                  onUpdate={(next) => setVibe((v) => ({ ...v, deepQuestions: next }))}
                  onFinish={() => {
                    setChapter2Done(true);
                    goTo(99);
                  }}
                />
              )}

              {/* Final Vibe Card */}
              {screen === 99 && (
                <VibeResultCard
                  answers={vibe}
                  chapter2Completed={chapter2Done}
                  onConfirm={handleConfirmVibe}
                  onRetake={() => {
                    setChapter2Done(false);
                    goTo(1);
                  }}
                />
              )}
            </motion.div>
          </AnimatePresence>
        </div>
      </div>
    </div>
  );
}
