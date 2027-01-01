<div align="center">

```
                         ╭──────────────────────────────────────╮
                         │                                      │
                         │      u n b l u r   ✦   real talk     │
                         │   personality-first blind dating     │
                         │                                      │
                         ╰──────────────────────────────────────╯
```

# unblur — Real Talk, Real Connection

**Always free · Non-profit · Privacy and love is our aim**

A personality-first, 18+ blind dating web app. No swiping, no vanity scores, no fake profiles, no pushy countdowns. You get to know *who someone is* before you ever see their face — photos stay blurred on the server until mutual consent.

[![React](https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=white)](https://react.dev)
[![Vite](https://img.shields.io/badge/Vite-8-646CFF?logo=vite&logoColor=white)](https://vite.dev)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind-4-06B6D4?logo=tailwindcss&logoColor=white)](https://tailwindcss.com)
[![Firebase](https://img.shields.io/badge/Firebase-Auth%20%2B%20RTDB-FFCA28?logo=firebase&logoColor=black)](https://firebase.google.com)
[![Supabase Storage](https://img.shields.io/badge/Supabase-Storage-3ECF8E?logo=supabase&logoColor=white)](https://supabase.com)
[![Gemini](https://img.shields.io/badge/Gemini-Safety%20%2B%20Spark-4285F4?logo=googlegemini&logoColor=white)](https://ai.google.dev)
[![Capacitor](https://img.shields.io/badge/Capacitor-Android-119AFF?logo=capacitor&logoColor=white)](https://capacitorjs.com)
[![Free & Non-profit](https://img.shields.io/badge/Always%20Free-%20Non--profit-16A34A?style=for-the-badge)](#our-promise)
[![18+](https://img.shields.io/badge/Adults%20only-18%E2%80%9335-F43F5E?style=for-the-badge)](#safety--consent)

> [!NOTE]
> **Safety, consent and privacy come first — on the server and in database rules, not just on screen.**

</div>

---

## 📑 Contents

| | Section | | Section |
|---|---|---|---|
| ✦ | [Our promise](#our-promise) | 🧭 | [App map & routes](#app-map--routes) |
| 🏗️ | [Architecture](#architecture) | 🔐 | [Safety & consent model](#safety--consent-model) |
| 🧩 | [Features](#features) | 🗄️ | [Data model & database rules](#data-model--database-rules) |
| 🧪 | [Testing](#testing) | ⚙️ | [Environment variables](#environment-variables) |
| 🚀 | [Run locally](#run-locally) | ☁️ | [Deploy (Vercel + Firebase + Android)](#deploy-vercel--firebase--android) |
| 🧱 | [Tech stack](#tech-stack) | 🗺️ | [Roadmap & not-yet-included](#roadmap--not-yet-included) |

---

## ✦ Our promise

```text
┌───────────────────────┐   ┌───────────────────────┐   ┌───────────────────────┐
│  ALWAYS FREE          │   │  NON-PROFIT           │   │  PRIVACY + LOVE       │
│  No paywalls,         │   │  No ads, no data      │   │  Blur first,          │
│  no paid "super likes"│   │  brokerage, no upsell │   │  consent before face  │
└───────────────────────┘   └───────────────────────┘   └───────────────────────┘
```

- **18+ only** — onboarding and server-side rules enforce ages **18–35**.
- **No fake data** — no seeded profiles, fake messages, fabricated compatibility scores, streaks, countdowns or guilt-based notifications.
- **No hidden answers leaked** — private answers, hidden sections and original photos are protected server-side.
- **Empty states are honest** — if nobody fits, we say so instead of inventing people.

---

## 🏗️ Architecture

```mermaid
flowchart LR
  subgraph Clients["Clients"]
    Web["🌐 React + Vite PWA<br/>(browser / Home Screen)"]
    Android["📱 Capacitor Android APK<br/>(FLAG_SECURE, FCM)"]
  end

  subgraph Edge["Vercel"]
    SPA["index.html + SPA rewrite"]
    API["api/ serverless functions<br/>(zero-dep REST admin client)"]
  end

  subgraph Data["Data & media"]
    Auth["🔥 Firebase Auth<br/>(Google sign-in)"]
    RTDB["🔥 Realtime Database<br/>(rules-enforced)"]
    Supabase["🗄️ Supabase Storage<br/>(private bucket)"]
    Gemini["✨ Gemini<br/>(safety Layer-2 + Spark)"]
    FCM["🔔 FCM v1<br/>(push notifications)"]
  end

  Web --> SPA
  Android -->|"https://unblurr-xi.vercel.app"| SPA
  Web -->|"Bearer ID token"| API
  Android -->|"Bearer ID token"| API
  Web --> Auth
  Android --> Auth
  Web -->|"owner-scoped reads/writes"| RTDB
  API -->|"service-account REST"| RTDB
  API --> Supabase
  API --> Gemini
  API --> FCM
  API --> Auth
```

**Request lifecycle (typical chat message):**

```mermaid
sequenceDiagram
  participant U as User A (client)
  participant API as POST /api/chat?action=send
  participant R as Firebase RTDB
  participant G as Gemini (Layer 2)
  participant P as FCM

  U->>API: Bearer token + pairKey + text
  API->>API: Verify token, rate limit, accepted connection, no blocks
  API->>API: Layer-1 rules (shared/chatModerationRules.js)
  alt hard violation
    API-->>U: 400 block (+ warning / pause escalation)
  else allow-listed short msg in established chat
    API->>R: append message
  else needs review
    API->>G: anonymized A/B turns only (no names, no UIDs)
    alt ok / warn confirmed
      API->>R: append message
      API->>P: generic push to User B
    else warn / hold / block
      API-->>U: gentler rewrite / retry / block
    end
  end
```

---

## 🧩 Features

| Area | What's in the app |
|---|---|
| **Identity & onboarding** | Google sign-in, 18–35 age check, ID-vs-selfie face similarity check (`/api/verify-face`), nickname/codename, photos (max 6), DiceBear avatar picker, multi-chapter "vibe" & situational questions. |
| **Blind discovery** | Home feed, Explore, Search (name/city/bio/codename), Liked list with pink glow cards, Waiting Room pause toggle, Match detail pages. All signed-in users see public profiles. |
| **Connections** | Heart / connection request with a required note, daily request limit (default 10), accept/unmatch, pending incoming requests. |
| **Blind chat** | Two-layer moderation (deterministic + Gemini), Spark AI icebreakers grounded in visible profile info, reactions, disappearing messages, screenshot alerts, moderation appeals, report & block. Client chats are **read-only at the database** — all writes go through the API. |
| **Photo privacy** | Server-side EXIF strip + irreversible blur on upload; short-lived signed URLs (1h blurred, 90s originals); timed reveal grants (5m / 15m / 1h / …) with revocation; no expired URLs stored. |
| **Safety centre** | Guidelines, helplines (**112**, **181**, **14416**), block list, appeals, delete-account flow with email code + Google re-auth. |
| **Admin console** | Live `users` / `reports` / `deletionFeedback`, warn, pause, unpause, ban, resolve report, remove user or orphan profile (admin claim or configured admin email). |
| **PWA & Android** | Installable PWA, iOS Home Screen guidance, Capacitor Android APK with `FLAG_SECURE` screenshot protection, CI-built debug APK. |

---

## 🧭 App map & routes

```mermaid
flowchart TD
  Root["/ · AuthPage<br/>Google login / sign up"] --> Onb["/onboarding<br/>Identity · selfie · photos · vibe"]
  Onb --> Home["/dashboard<br/>Home feed · daily question · Spark"]
  Home --> Explore["/explore<br/>Discover"]
  Home --> Search["/search?q=…<br/>Keyword + city"]
  Home --> Liked["/liked<br/>Requests + liked profiles"]
  Home --> Wait["/waiting-room<br/>Active / Paused"]
  Home --> Prof["/profile<br/>Edit my profile"]
  Home --> Settings["/settings<br/>Preferences · safety · PWA"]
  Home --> Safety["/safety<br/>Guidelines + helplines"]
  Explore --> Detail["/profile/:id<br/>Blind profile detail"]
  Liked --> DMs["/dms<br/>Accepted conversations"]
  DMs --> Chat["/chat/:pairKey<br/>Moderated blind chat"]
  Chat --> Reveal["/reveal/:pairKey<br/>Timed photo grants"]
  Home --> Admin["/admin<br/>Admin only"]
  Home --> Del["/delete-account<br/>Permanent deletion"]
```

| Route | Page | Access |
|---|---|---|
| `/` | `AuthPage` — login/sign up, "Always Free · Non-Profit — Privacy and love is our aim" | public |
| `/safety` | `SafetyCentrePage` | public |
| `/onboarding` | `OnboardingPage` | signed in |
| `/dashboard`, `/explore`, `/liked`, `/search`, `/waiting-room` | discovery & home | onboarded |
| `/profile`, `/profile/:id` | own profile / match detail | onboarded |
| `/dms`, `/chat/:id`, `/reveal/:id` | conversations & reveals | onboarded (chat requires accepted match) |
| `/settings`, `/delete-account` | settings & deletion | signed in |
| `/admin` | admin console | admin |

> [!IMPORTANT]
> `src/pages/LandingPage.jsx` exists as a marketing/PWA landing concept but is **not wired into the router**.

---

## 🔐 Safety & consent model

### Two-layer message moderation

```mermaid
flowchart LR
  In["Free text<br/>(chat, notes, appeals)"] --> L1["Layer 1 · deterministic<br/>shared/chatModerationRules.js"]
  L1 -->|"threats · sexual · slurs<br/>phone/email/links/UPI"| Block["⛔ Block"]
  L1 -->|"allow-listed short msg<br/>≥20 msgs & no warnings"| Send["✅ Send"]
  L1 -->|"risk signal / review"| L2["Layer 2 · Gemini<br/>A/B anonymized turns"]
  L2 -->|"ok"| Send
  L2 -->|"warn"| Rewrite["💡 Gentler rewrite"]
  L2 -->|"block"| Block
  L2 -->|"AI unavailable"| Hold["⏸ Hold (fail closed on risk)"]
```

- Obfuscation-resistant: zero-width chars, Cyrillic homoglyphs, leet-speak, spaced letters, number words, phone numbers split across consecutive messages, contextual `bc` = "because" so normal messages aren't falsely blocked.
- English, Hindi (Devanagari + transliterated), and Hinglish corpora with **64 Layer‑1 test messages**.
- Severe violations escalate to chat pause or account pause; every blocked/reviewed message increments per-user warnings; AI calls are rate-limited and capped by a daily budget (`_server/aiBudget/{date}`).
- **Names and user IDs never reach the AI** — only `A`/`B` speaker labels and message text.

### Consent & privacy rules

| Protection | Enforced where |
|---|---|
| Photos blurred until timed mutual grant | `/api/photos/blurred`, `/api/photos/reveal`, `database.rules.json` (`reveals`) |
| Chat messages never client-writable | `chats/$pairKey/.write: false` — only `/api/chat?action=send` writes |
| Only participants can read a chat | `$pairKey.contains(auth.uid)` **and** connection `status === 'accepted'` |
| Only recipient can accept a pending request | `connections/$pairKey` rule |
| Hidden sections excluded from public projection | `buildPublicProfilePayload()` in `src/context/AppContext.jsx` |
| Blocks block chats, discovery and API sends | `blocks` rules + `/api/chat?action=send` |
| Reports are append-only, admin-read | `reports` rule (`!data.exists()`, `reporterUid === auth.uid`) |
| Account deletion wipes user data, keeps reports | `api/_handlers/auth/delete-account.js` |

### Helplines shown in-app

| Number | When |
|---|---|
| **112** | India emergency services |
| **181** | Women's helpline |
| **14416** | Tele-MANAS mental health support |

---

## 🗄️ Data model & database rules

```mermaid
erDiagram
  USERS ||--o| PUBLIC_PROFILES : "projects safe fields"
  USERS ||--o{ USER_LIKES : "likes"
  USERS ||--o{ CONNECTIONS : "from / to"
  CONNECTIONS ||--o{ CHATS : "pairKey"
  CONNECTIONS ||--o{ REVEALS : "pairKey"
  CONNECTIONS ||--o{ SPARK_CONSENT : "pairKey"
  USERS ||--o{ BLOCKS : "blocks"
  USERS ||--o{ REPORTS : "reported / reporter"
```

| RTDB path | Contents | Access |
|---|---|---|
| `users/{uid}` | private profile, preferences, photos (IDs only), psychology profile, notifications, FCM tokens, moderation warnings/pauses | owner + admin; 18–35 validation; identity fields immutable after onboarding |
| `publicProfiles/{uid}` | codename, age, gender, city, `photoIds`, vibe images, `hiddenSections`, `isPaused`, `hideFromExplore` | authenticated read; owner/admin write |
| `userVerification/{uid}` | selfie/ID verification state | authenticated read; **no client writes** |
| `blurredPhotos/{uid}` | blurred fallback data URLs | authenticated read; owner/admin write |
| `privatePhotos/{uid}` | original-photo fallback when Supabase isn't configured | owner/admin write; no client read |
| `connections/{pairKey}` | `status` (`pending`/`accepted`/`unmatched`), `fromUid`, `toUid`, note | participants only (rules enforce state transitions) |
| `userConnections/{uid}/{pairKey}` | per-user connection index | owner read; rule-guarded write |
| `userLikes/{uid}/{targetUid}` | like timestamp | owner read/write only |
| `blocks/{uid}/{targetUid}` | `true` | owner / admin |
| `chats/{pairKey}/messages`, `/meta` | messages, reactions, disappearing TTL, warning flags | accepted participants read; **`.write: false`** |
| `reveals/{pairKey}/requests`, `/grants` | photo-access requests & timed grants | participants; only grant owner may write a grant |
| `sparkConsent/{pairKey}/{uid}` | boolean Spark consent | own UID only |
| `reports`, `deletionFeedback`, `appeals`, `bannedEmails`, `waitingRoomChat` | moderation & deletion records | append-only or admin-only / server-only |
| `_server/aiBudget/{date}` | daily Gemini moderation counter | server functions only |

> [!WARNING]
> Any change to `database.rules.json` **must be published in Firebase Console** before client behavior changes take effect live.

---

## ⚙️ Server API

Base path: `/api/*` (same-origin in Vercel Production; `VITE_API_BASE_URL` only for local dev / native wrapper). All POST endpoints require `Authorization: Bearer <Firebase ID token>` except `/api/health`.

```mermaid
flowchart LR
  Req["POST /api/group?action=name"] --> Dispatch["[action].js dispatcher"]
  Dispatch --> Auth["_lib/auth.js<br/>verifyFirebaseToken"]
  Auth --> Handler["_handlers/<group>/<name>.js"]
  Handler --> Lib["_lib/*<br/>firebaseAdmin · moderation · push · supabase"]
```

| Endpoint | Actions / purpose |
|---|---|
| `GET /api/health` | Boolean-only report of required server env vars (200/503), never values |
| `/api/verify-face` | Gemini ID-vs-selfie similarity check (confidence ≥ 55) |
| `/api/auth?action=…` | `check-banned`, `validate-age`, `send-delete-code`, `verify-delete-code`, `delete-account` |
| `/api/chat?action=…` | `send`, `react`, `screenshot-alert`, `disappearing`, `appeal` |
| `/api/photos?action=…` | `upload` (EXIF strip + irreversible blur), `blurred` (1h signed URLs), `reveal` (90s originals, active grant required), `delete` |
| `/api/ai?action=…` | `check-no-human` (fail-closed OpenCV + Gemini), `icebreaker` (3 grounded starters), `question` (situational question) |
| `/api/notifications/event` | FCM push for `like_sent`, `match_accepted`, `image_requested`, `image_granted` |
| `/api/safety/report` | Append-only report with optional last-20-message evidence |
| `/api/admin/action` | Admin-only `warn`, `pause`, `unpause`, `ban`, `resolve_report` |

**Local dev:** `vite.config.js` mounts API routes in-process (`localApiPlugin`) and auto-starts `backend/face_verify.py` (`autoPythonBackendPlugin`). **Vercel:** `vercel.json` rewrites `/((?!api/|__/).*)` → `/index.html`, proxies `/__/auth/*` to Firebase Hosting, and sets `no-store` on app responses.

---

## 🧪 Testing

```bash
npm run test:api     # 20 tests: safety, moderation, reveal grants, account deletion
npm run test:rules   # Firebase RTDB emulator rules tests (port 9000)
npm run lint         # oxlint
npm run build        # production Vite build
```

| Test file | Covers |
|---|---|
| `tests/safety.test.js` | blocked / review / send corpora, typo & obfuscation variants, AI called only for review, fail-closed on AI failure |
| `tests/moderation.test.mjs` | 64-message EN/HI/Hinglish Layer‑1 suite, split phone numbers, **anonymized A/B history (no names/IDs)**, allow-list, risk-signal hold, Gemini `warn` + `gentlerRewrite` |
| `tests/reveal.api.test.mjs` | 401 unauthenticated, 403 missing/expired grant or non-accepted connection, 200 with active timed grant |
| `tests/delete-account.api.test.mjs` | full RTDB + Supabase purge while retaining reports; aborts before Auth deletion if storage fails |
| `tests/database.rules.test.mjs` | emulator verification of connection acceptance, reveal/Spark grants, no client/admin chat writes, report protection, admin claims |

> [!TIP]
> `tests/moderation.test.mjs` is part of `npm run test:api` so the anonymization contract can never be silently broken again.

---

## ⚙️ Environment variables

Copy `.env.example` → `.env` for local development. **Never commit real secrets.**

### Client (build-time, `VITE_*`)

| Variable | Purpose |
|---|---|
| `VITE_FIREBASE_API_KEY`, `VITE_FIREBASE_AUTH_DOMAIN`, `VITE_FIREBASE_DATABASE_URL`, `VITE_FIREBASE_PROJECT_ID`, `VITE_FIREBASE_STORAGE_BUCKET`, `VITE_FIREBASE_MESSAGING_SENDER_ID`, `VITE_FIREBASE_APP_ID` | Firebase Web SDK |
| `VITE_API_BASE_URL` | **Dev/native only** — delete in Vercel Production (API is same-origin) |

### Server (runtime, Vercel functions — never prefix with `VITE_`)

| Variable | Purpose |
|---|---|
| `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, `SUPABASE_BUCKET=unblur-photos` | Private photo storage + signed URLs |
| `GEMINI_API_KEY`, `GEMINI_MODEL=gemini-3.5-flash-lite`, `GEMINI_BILLING_TIER=paid` | Safety Layer‑2 + Spark + face verification (paid tier required) |
| `FIREBASE_WEB_API_KEY`, `FIREBASE_DATABASE_URL` | Admin REST client (service-account JSON or `FIREBASE_SERVICE_ACCOUNT_JSON`) |
| `FIREBASE_DATABASE_SECRET` | Optional legacy override; leave unset to use the signed-in user's ID token |
| `RESEND_API_KEY`, `RESEND_FROM_EMAIL` | 6-digit deletion verification codes |
| `DELETE_CODE_SECRET` | HMAC signing secret for deletion codes |

---

## 🚀 Run locally

```bash
npm install
cp .env.example .env        # fill in Firebase + server credentials
npm run dev                 # Vite dev server + local API plugin
npm run test:api
npm run build
```

**Firebase setup checklist**
1. Create a Firebase project with **Authentication → Google** enabled.
2. Create a **Realtime Database** and publish `database.rules.json` in the Rules tab.
3. Add your local & Vercel domains to **Authentication → Settings → Authorized domains**.
4. Generate a service-account JSON (or set `FIREBASE_SERVICE_ACCOUNT_JSON`) for server functions.
5. For admin actions, set the `admin: true` custom claim via `node scripts/set-admin-claim.mjs` (the legacy hardcoded admin email also works where rules allow).

**Supabase setup**
1. Create a **private** bucket named `unblur-photos` (never public).
2. Set `SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY` on the server only.

---

## ☁️ Deploy (Vercel + Firebase + Android)

```mermaid
flowchart LR
  Push["git push main"] --> CI["GitHub Actions<br/>android-apk.yml"]
  Push --> Vercel["Vercel Production<br/>npm run build + api/"]
  CI --> Node["Node 24 + Java 21"]
  Node --> Sync["npm run build<br/>npx cap sync android"]
  Sync --> Gradle["./gradlew assembleDebug"]
  Gradle --> APK["📦 unblur-android-apk artifact"]
  Vercel --> Live["https://unblurr-xi.vercel.app"]
  Live --> APK
```

1. **Vercel:** set all `VITE_FIREBASE_*` and server env vars for Production, **remove `VITE_API_BASE_URL`**, then redeploy.
2. **Firebase:** publish `database.rules.json`, enable Google sign-in, add the Vercel domain to Authorized Domains.
3. **Gemini:** enable paid billing on the project (moderation + Spark rely on it; human-detection check fails closed).
4. **Android:** `.github/workflows/android-apk.yml` builds a debug APK on pushes to `main`/`master` or manual dispatch. Use `npm run cap:sync` / `npm run cap:open` locally. Capacitor points at the live Vercel URL with `androidScheme: https`, `FLAG_SECURE`, and FCM via `google-services.json`.
5. **iPhone:** use **Share → Add to Home Screen** for the full-screen PWA experience (push requires Home Screen installation on iOS).

> [!CAUTION]
> `/api/health` returns **booleans only** — use it to verify env wiring without leaking secrets.

---

## 🧱 Tech stack

| Layer | Technology |
|---|---|
| UI | React 19, Vite 8, Tailwind CSS 4, Framer Motion, Lucide icons, Fredoka + Plus Jakarta Sans |
| Auth / DB | Firebase Auth (Google), Realtime Database with server-enforced rules |
| Server | Vercel serverless functions (`api/`), zero-dep Firebase REST admin client (`firebaseAdmin.js`), in-memory sliding-window rate limits |
| Media | Supabase Storage (private bucket), `sharp` EXIF strip + irreversible blur, TensorFlow COCO-SSD + FaceDetector local human pre-check |
| AI | Gemini (`gemini-3.5-flash-lite`) for safety Layer‑2, Spark icebreakers, situational questions, face similarity |
| Messaging | FCM v1 via service-account OAuth2, `users/{uid}/fcmTokens`, Web + Android push |
| Mobile / PWA | Capacitor 9, Android (`minSdk 26`), service worker + web manifest, `beforeinstallprompt` banner |
| Quality | `node --test`, `@firebase/rules-unit-testing` emulator suite, `oxlint` |

---

## 🗺️ Roadmap & not-yet-included

Product direction lives in [`aim.md`](./aim.md) — neutral personality observations, no "95% trustworthy" scores, no psychological diagnoses, sensitive questions optional and user-controlled.

**Next phases (design-first, in order):**
1. **Compatibility matching** — map onboarding questions (`RELATIONSHIP_QUESTIONS`) to six areas, filter first (18+, mutual gender/interested-in, age range, blocks, dealbreakers), score on the server, show plain-language "Why you might connect" / "Possible differences" (no percentages, no success promises).
2. **Today's mystery connection** — 1–3 server-picked eligible people per user per day (India time), non-repeating, no client editing.
3. **Safety controls** — "Only I can send the first message" for everyone, meet-safely public-place suggestions + share-plan via OS share menu (no saved contact), "End kindly" preset goodbyes → read-only chat with Report/Block intact.
4. **Daily question & chat games** — 30+ locked daily questions revealed after both answer; Guess My Answer, This or That, Two Truths and a Lie with fixed lists and hidden answers until both play.
5. **Progress, notifications, feedback** — progress score excluding optional/sensitive questions; generic lock-screen push text (no names or message content); private match feedback that never auto-tunes weights.

**Explicitly not adding yet:** voice calls, video calls, or photo sharing inside chat.

---

<div align="center">

> **unblur** · Always free · Non-profit · *Privacy and love is our aim*

```
   ╭──────────────────────────────────────────────────╮
   │  Know the person first. The face comes later. ✦   │
   ╰──────────────────────────────────────────────────╯
```

</div>
