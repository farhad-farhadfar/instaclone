# InstaClone — Instagram-style, local-first Android app (v1)

**Repository:** [github.com/farhad-farhadfar/instaclone](https://github.com/farhad-farhadfar/instaclone) (private) · **APK:** [`InstaClone-1.0.0-debug.apk`](InstaClone-1.0.0-debug.apk)

**A full Instagram loop that runs entirely on your Android phone — feed, stories, reels, explore, search, DMs, activity, profile and settings — offline, with no account on any server.** Built with React 19, Vite 8, TypeScript 7, Tailwind 4 and Capacitor 9. This repository is the v1 (local) milestone; the publish plan for v2 (Play Store, sync backend) is in [`_bmad-output/planning-artifacts/release-plan.md`](_bmad-output/planning-artifacts/release-plan.md).

**خلاصه فارسی:** نسخهٔ ۱ اپ اندرویدی شبیه اینستاگرام (فید، استوری، ریلز، اکسپلور، سرچ، دایرکت، اکتیویتی، پروفایل، تنظیمات) که کاملاً آفلاین و روی خود گوشی کار میکند؛ خروجی این مرحله فایل `InstaClone-1.0.0-debug.apk` و همین ریپازیتوری گیتهاب است. نسخهٔ ۱ عمداً لوکال است؛ انتشار در گوگلپلی و بکاند سینک در نقشهٔ نسخهٔ ۲ آمده است.

<p>
  <img alt="version" src="https://img.shields.io/badge/version-1.0.0-0095f6" />
  <img alt="platform" src="https://img.shields.io/badge/Android-8%2B%20(API%2026)-3ddc84" />
  <img alt="local-first" src="https://img.shields.io/badge/data-on--device-ff0069" />
  <img alt="tests" src="https://img.shields.io/badge/tests-64%20passing-2ea44f" />
  <img alt="bmad" src="https://img.shields.io/badge/BMAD-7.2.1-7638fa" />
</p>

## Install v1 (APK)

The built APK is at the repository root: **`InstaClone-1.0.0-debug.apk`** (also `android/app/build/outputs/apk/debug/app-debug.apk`).

1. Copy the APK to an Android phone (8.0+).
2. Allow "Install unknown apps" for your file manager/browser when asked.
3. Install → open **InstaClone** → onboarding → **I already have an account** → tap the **@sara.rahimi** demo avatar (one tap).
4. Everything is already there: a seeded demo world with 12 accounts, 30 posts, 4 reels, 8 active stories, highlights, 5 chats, notes and notifications. Demo accounts use the password `demo1234` if you prefer typing it.

No account, no network, no tracking. Uninstalling removes all data.

## Screens

| | |
| --- | --- |
| ![Onboarding](docs/screenshots/01-onboarding.jpg) | ![Home feed](docs/screenshots/02-home-feed.jpg) |
| Onboarding — "Your moments, on your device." | Home — stories tray, feed, suggested people |
| ![Explore](docs/screenshots/03-explore.jpg) | ![Post detail](docs/screenshots/04-post-detail.jpg) |
| Explore — filters + mosaic grid, reels included | Post detail — caption, comments, comment bar |
| ![Chat](docs/screenshots/05-chat-reply.jpg) | ![Profile](docs/screenshots/06-profile.jpg) |
| Chat — typing indicator + simulated reply | Profile — counts, highlights, posts / reels / tagged / saved |
| ![Settings](docs/screenshots/07-settings.jpg) | ![Reels](docs/screenshots/08-reels.jpg) |
| Settings — privacy, notifications, theme, reduce motion | Reels — full-bleed video, action rail, progress |

## What's inside (v1 scope)

| Area | What works |
| --- | --- |
| **Auth** | Onboarding, sign up (validation + gradient/upload avatar), login, one-tap demo accounts, multi-account switching, add account, log out |
| **Home feed** | Followed + own posts, pinned own post first, stories tray (self, unseen aurora rings, seen neutral rings), suggested people card, pull-to-refresh, end marker, skeleton boot, scroll memory |
| **Posts** | Carousel (up to 5 photos, scroll-snap, `1/N` pill + dots), double-tap like with heart burst, like/comment/share/save, like count, expandable caption with #hashtags and @mentions, post options (pin, edit caption, archive, delete + Undo, not interested, unfollow, report) |
| **Comments** | Comments sheet with add / like / delete (own comments or as post owner), count sync, instant previews in the feed |
| **Stories** | Tray ordering, full-screen viewer with segmented 5s progress, tap zones, hold-to-pause, swipe-down close, keyboard support (←/→/Space/Esc), reply-to-DM, viewers sheet, delete own story, 24h expiry, create image or text-on-gradient story |
| **Highlights** | Profile highlights row, story-style viewer, create from your stories (title + picker), hold-to-delete |
| **Reels** | Vertical snap feed, only the active video plays (muted), tap play/pause with persistent play control, mute toggle, double-tap like, action rail (like/comment/share/save/options), music marquee, progress bar, local video picker + recents, create reel with caption, location and music |
| **Explore** | Search bar, category chips (All, Trending, Travel, Food, Art, Style, Fitness, Music), masonry mosaic, progressive render (24 → 48 → …), reel badges |
| **Search** | Instant local search across accounts, #tags, places and posts, tabs with counts, recent searches (remove / clear all), trending now, suggested accounts, empty state |
| **Hashtag** | `#tag` header, post count, description, post grid |
| **Activity** | Follow requests with Confirm / Delete, filter chips, grouped Today / This week / Earlier rows, grouped "and N others liked", unread dots, Mark all read, thumbnails |
| **Messages** | Notes row (own note editor + friends' notes, 24h expiry), inbox with previews, unread badges, online dots, new-message picker |
| **Chat** | Text, image, shared post/reel and story-reply messages; shared post cards open the post; double-tap ❤️ reaction; Seen receipt; typing indicator and simulated replies for demo accounts; mark-read |
| **Profile** | Own and other profiles, posts/followers/following counts, bio, website, pronouns, verified badge, highlights, tabs (Posts / Reels / Tagged / Saved), pinned / carousel / reel indicators, private lock card, follow / requested / following, share profile link, message |
| **Edit profile** | Avatar (gallery / camera / remove), name, username (uniqueness + format), website, bio (150 chars), pronouns |
| **Settings** | Theme Dark / Light / System, Private account, notification toggles (likes, comments, follows, messages), Reduce motion, storage usage estimate, Reset demo data, About, Log out |
| **Demo world** | 12 seeded accounts, 26 photo posts (incl. 4 carousels), 4 reels (bundled MP4s), 16 stories (8 active, 7 archive, 1 expired), 5 highlights, 5 chats, 4 notes, 14 notifications, ~700 comments, follower/engagement boosts |
| **Simulation** | Local-only "the world reacts": likes & a comment after you share, story viewers, follow-backs, accepted follow requests, follow requests when you go private, chat typing + replies |

Privacy: all data (posts, comments, stories, chats, notes, settings) is stored in IndexedDB on the device; uploaded photos are resized to ≤1080px JPEG 0.82 and stored as blobs; passwords are salted SHA-256. The app makes **no network requests** at runtime and ships with no analytics. Fonts (Inter, Grand Hotel — SIL OFL) and seed media (photos from Picsum/Unsplash, avatars from Pravatar, CC0/sample clips from MDN and samplelib) are bundled in `public/`.

## Run it in the browser

```bash
npm install
npm run dev          # http://localhost:5173 — phone frame, 480px max width
```

The same bundle is what Capacitor packages; the dev view uses a centred phone frame on desktop and full-bleed with safe areas on a phone.

## Test & verify

```bash
npm run typecheck    # tsc --noEmit — strict, noUnusedLocals, verbatimModuleSyntax
npm test             # vitest: 5 suites, 64 tests
npm run build        # typecheck + vite build → dist/ (entry ~421 kB raw / ~125 kB gzip)
```

| Suite | Tests | What it protects |
| --- | --- | --- |
| `src/lib/__tests__/format.test.ts` | 14 | counts (`1,284`, `12.4K`, `1.2M`), time buckets, hashtags/mentions, username/password/website rules, caption tokens |
| `src/lib/__tests__/seed.test.ts` | 9 | SHA-256 vectors, deterministic seed, referential integrity across every relation, every media ref exists on disk |
| `src/store/__tests__/appStore.test.ts` | 23 | all actions: auth, profile, privacy + pending-request acceptance, follows, posts (+ undo), likes/saves, comments (+ permissions), stories, highlights, notifications (+ toggles), chats (+ unread, reactions, simulation), notes, search, reset, hydrate |
| `src/store/__tests__/selectors.test.ts` | 12 | feed ordering, explore categories, reels, profile grids, counts, story tray, search scopes, notification + message unread, preset libraries |
| `src/store/__tests__/persist.test.ts` | 6 | snapshot has no functions, hydrate round-trip, corrupt/stale rejection + defaults, debounced writes + dispose |

UI flows were additionally verified in a 393×852 phone viewport with a browser walkthrough (onboarding → login → feed → like/double-tap/save/comment/share → activity → messages/chat → reels → explore/post → search/hashtag → create post/story/reel → profile → edit profile → settings dark/light). The full log and the fixed defects are in [`_bmad-output/test-artifacts/traceability.md`](_bmad-output/test-artifacts/traceability.md).

## Build the APK from source

One command (needs Node 24+, JDK 21, curl, unzip and network for the first run):

```bash
bash scripts/android-build.sh
```

It installs the Android command-line tools + platform 37.0 + build-tools 37.0.0 into the git-ignored `.android-sdk/`, keeps Gradle caches in `.gradle-home/`, creates a non-secret debug keystore at `android/keystore/debug.keystore`, runs `npm run build`, `npx cap sync android`, `./gradlew assembleDebug`, and copies the result to `InstaClone-1.0.0-debug.apk`.

Manual equivalent:

```bash
export ANDROID_HOME="$PWD/.android-sdk"
export GRADLE_USER_HOME="$PWD/.gradle-home"
export HOME="$PWD/.home"             # keeps ~/.android (debug keystore) inside the repo
npm run build && npx cap sync android
cd android && ./gradlew assembleDebug --no-daemon
cp app/build/outputs/apk/debug/app-debug.apk ../InstaClone-1.0.0-debug.apk
```

Android project facts: `applicationId com.instaclone.app`, label **InstaClone**, `minSdk 26`, `compileSdk 37`, `targetSdk 37`, AGP `9.4.1`, Gradle `9.8.2`, Java 21, Capacitor `9.2.0` + plugins app/camera/haptics/keyboard/splash-screen/status-bar. The manifest declares only the `INTERNET` permission (plus Capacitor's camera plugin entries); the app never uses the network at runtime.

## Project structure

```
src/
  lib/        types · presets · format · sha256 · prng · seed · media · haptics · sim · cn · modality
  store/      appStore (Zustand store + actions) · selectors · persist + persistHelpers · uiStore · useApp
  nav/        nav.ts — screen stack, history sync, Android back
  components/ Icon · ui primitives · PostCard · CommentRow · Sheets (modal sheets) · StoriesBar · StoryViewer · BottomNav
  screens/    Auth (onboarding/login/signup) · Home · Explore · Search · Hashtag · Post · Reels · Create · Activity · Messages · Chat · Profile · EditProfile · Settings · Followers · Saved
android/      Capacitor 9 Android shell (generated by `npx cap add android`)
public/       fonts (self-hosted) + media/seed (photos, stories, avatars, 4 MP4 reels) + favicon
scripts/      android-build.sh
docs/         UI screenshots used in this README
_bmad/        BMAD 7.2.1 runtime + config (method, tea, creative, founder, toolsmith, core-tools, bmad-loop)
_bmad-output/ brief · PRD · architecture · test strategy · release plan · epic + 10 stories · traceability · agent team
creative/     voice bible
company/      (v2 publish record — added with the Play Store plan)
DESIGN.md     design tokens, typography, component contracts, motion, a11y
EXPERIENCE.md UX states for every screen, golden paths, copy rules
AGENTS.md     agent guide: commands, architecture rules, pitfalls
```

## Documentation map

- **Design system:** [`DESIGN.md`](DESIGN.md) — colours (dark + light), Inter + Grand Hotel, spacing, radii, component contracts, motion tokens, accessibility.
- **UX contract:** [`EXPERIENCE.md`](EXPERIENCE.md) — every screen's loading/empty/error/rich states, 10 golden paths, micro-interactions, copy tone.
- **Product:** [`_bmad-output/planning-artifacts/product-brief.md`](_bmad-output/planning-artifacts/product-brief.md) and [`prd.md`](_bmad-output/planning-artifacts/prd.md) — F01–F24 with acceptance criteria, N1–N10, non-goals.
- **Architecture:** [`_bmad-output/planning-artifacts/architecture.md`](_bmad-output/planning-artifacts/architecture.md) — ADR-01…08 (Capacitor shell, Zustand + IndexedDB, custom nav, no animation library, media pipeline, bundled fonts/media, single-video reels, build pipeline), data model, performance budget.
- **QA:** [`_bmad-output/planning-artifacts/test-strategy.md`](_bmad-output/planning-artifacts/test-strategy.md) and [`_bmad-output/test-artifacts/traceability.md`](_bmad-output/test-artifacts/traceability.md).
- **Release:** [`_bmad-output/planning-artifacts/release-plan.md`](_bmad-output/planning-artifacts/release-plan.md) — v1 checklist and the v2 publish path (upload keystore, AAB, Play Console, data-safety form, staged rollout, unit economics).
- **BMAD:** [`_bmad-output/agent-team.md`](_bmad-output/agent-team.md) — the 10 agent workstreams (Mary, John, Sofia, Sally, Winston, Amelia, Murat, Clio, Nadia, BMad Agent); tickets in [`_bmad-output/epic-instaclone-v1/epic.md`](_bmad-output/epic-instaclone-v1/epic.md); voice in [`creative/voice-bible.md`](creative/voice-bible.md).
- **Agents:** [`AGENTS.md`](AGENTS.md) — how to work in this repo (commands, hard rules, pitfalls).

## Performance notes

- **Startup:** entry bundle 421 kB raw (125 kB gzip) with React + store + idb + shell; Reels, Create, Chat, Post detail and Settings are lazy chunks (1.7–16 kB each).
- **Feed:** cards are memoised, subscribe per-id, and use `content-visibility: auto` with reserved intrinsic sizes; images are lazy + async-decoded inside fixed aspect boxes (no layout shift); animations only touch transform/opacity.
- **Explore:** renders 24 tiles at a time and loads more through an IntersectionObserver sentinel; mosaic tiles reserve their aspect ratio.
- **Reels:** one `<video>` plays at a time (preload metadata); off-screen reels are paused, playback pauses when the tab is hidden, and the screen is a lazy chunk.
- **Images:** uploaded photos are downscaled once to ≤1080px JPEG 0.82 and stored as blobs; the state JSON stays tiny (~150 kB serialised) and persistence is debounced.
- **Motion:** no animation library — CSS keyframes driven by tokens, collapsed to 1ms under `prefers-reduced-motion` or the in-app Reduce motion toggle.

## Roadmap — v2 (publish)

The v1 UI never assumes a server; `src/lib/` + `src/store/` sit behind selectors, so v2 is additive:

1. **Signed release:** upload keystore, `./gradlew bundleRelease`, R8 on (the Capacitor 9 default), tested on a device.
2. **Play Console:** listing from the voice bible, 512×512 icon, feature graphic, 4–8 phone screenshots, data-safety "no data collected" (until sync lands), demo-account review instructions.
3. **Accounts + sync backend:** email/OAuth, media object storage, real-time likes/comments/follows, push via FCM, password reset, report/block/moderation, account deletion flow.
4. **Growth:** deep links, share intents, invite flow. **Pricing:** free, privacy-first; ~$40–$100/month at 1k DAU as sketched in the release plan.

## Credits & licences

- Code: MIT (this project).
- Fonts: **Inter** and **Grand Hotel** — SIL Open Font License 1.1, self-hosted as WOFF2 in `public/fonts/`.
- Seed photos: Picsum Photos (images from Unsplash, free to use). Seed avatars: Pravatar (free placeholder portraits). Seed videos: MDN CC0 sample videos (flower) and samplelib sample clips; only used as local demo media.
- Brand: "InstaClone" is an independent demo project, not affiliated with Instagram/Meta; the name and copy can be renamed for a public store listing (all branding lives in `strings.xml`, `capacitor.config.ts`, the wordmark and the voice bible).
