# Architecture — InstaClone v1

**Author:** Winston (System Architect) · **Status:** Accepted · **Companions:** `prd.md`, `DESIGN.md`, `EXPERIENCE.md`

## 1. Shape

```
instaclone (single repo, monorepo topology)
├── public/
│   ├── media/seed/{posts,stories,avatars,videos}/   bundled demo media
│   ├── fonts/                                        Inter + Grand Hotel (self-hosted)
│   └── favicon.svg
├── src/
│   ├── lib/         types, seed, prng, format, time, media (IDB + resize), haptics, sim
│   ├── store/       appStore (Zustand vanilla store + actions), selectors, persistence
│   ├── components/  Icon, Avatar, Button, Sheet, Toast, PostCard, StoriesBar, ... 
│   ├── screens/     Home, Explore, Search, Reels, Create, Profile, Activity, Messages, Chat, ...
│   ├── nav/         screen stack + history/back integration
│   ├── index.css    design tokens (@theme) + semantic classes + motion
│   └── main.tsx     boot → hydrate → render
├── android/         Capacitor 9 Android shell (AGP 9.4.1, Gradle 9.8.2, compileSdk 37)
├── _bmad/           BMAD 7.2.1 runtime + config
├── _bmad-output/    planning, tickets, test-artifacts
├── DESIGN.md / EXPERIENCE.md / AGENTS.md / README.md
└── capacitor.config.ts, vite.config.ts, tsconfig.json, package.json
```

## 2. Decision records (ADRs)

### ADR-01 — Capacitor 9 WebView shell over native Kotlin/Compose
**Decision:** React 19 + Vite 8 + TS 7 web app wrapped by Capacitor 9 Android.
**Why:** the machine has Node 26 and JDK 21 but no Android Studio/Flutter; Capacitor builds a real installable APK with AGP 9.4.1 and reuses the same code in the browser for UI verification. One codebase, fastest route to a working APK.
**Trade-offs:** WebView performance requires discipline (virtualisation, transform-only motion, image resizing, lazy chunks). Native-only APIs are limited to what Capacitor plugins expose (camera, haptics, status bar, keyboard, back button).
**Alternatives rejected:** Flutter (not installed; large toolchain; no Android SDK), React Native (Metro + Gradle + more native deps), native Compose (most code, slowest compile-iterate loop without an emulator).

### ADR-02 — Local-first data in Zustand + IndexedDB
**Decision:** a single Zustand vanilla store holds normalised entities; a thin repository persists a JSON snapshot (debounced 250ms) to IndexedDB `kv` and blobs to a separate `media` object store.
**Why:** instant reads/writes offline, trivial to test (store factory with injected initial state), no SQL layer to migrate. Snapshot size stays small (< 200KB) because media is separate.
**Trade-offs:** whole-state snapshot writes; acceptable at local scale. Images are stored once as resized blobs and referenced by `media:<id>` (object URL cache hydrated at boot).

### ADR-03 — Custom screen-stack navigation (no router dependency)
**Decision:** `nav` module keeps `stack: Screen[]`, pushes to `history.pushState`, syncs `popstate`, and wires Android hardware back through Capacitor `App.backButton` (pop or exit). Tab roots are Home / Explore / Reels / Profile.
**Why:** native-style push/pop with scroll restoration, zero dependency, works identically in browser and WebView.
**Trade-offs:** deep links are mapped only for `instaclone://post/<id>` copy strings in v1 (not an Android intent filter yet).

### ADR-04 — No animation library; custom CSS motion
**Decision:** motion is CSS keyframes/transitions driven by tokens (`--dur-*`, `--ease-*`), toggled off by `prefers-reduced-motion` or in-app Reduce motion.
**Why:** removes ~50KB+ from the bundle, keeps animations on the compositor (transform/opacity), and gives exact control over the Instagram-like feel (heart burst, like pop, sheet slide, story progress).
**Trade-offs:** gesture-driven drags (sheet/story dismiss) are hand-written pointer handlers.

### ADR-05 — Media pipeline on-device
**Decision:** `pickImage()` uses Capacitor Camera (native) with an `<input type="file" accept="image/*">` fallback on web; `resizeImage()` runs on a canvas to max 1080px long edge, JPEG quality 0.82, then stores a Blob. Reels use Capacitor Camera video (or file input `video/*`), stored as a blob when local, or referenced by seed URL.
**Why:** keeps IndexedDB small and decode fast; avoids remote uploads entirely.
**Trade-offs:** EXIF orientation handled by browser `createImageBitmap`; HEIC support depends on WebView decode.

### ADR-06 — Bundle self-hosted fonts + seeded media
**Decision:** Inter (variable) and Grand Hotel are self-hosted WOFF2; seed photos/avatars/videos live under `public/media/seed/` (≈ 10MB) and are copied into the APK assets by Capacitor.
**Why:** offline-first and deterministic visuals; no external image hosts, no runtime network.

### ADR-07 — Reels playback with native `<video>`
**Decision:** one `<video playsinline muted loop preload="metadata">` per reel card; only the reel nearest the viewport centre plays (IntersectionObserver + visibility change pause). Seed reels are 4 bundled MP4s (~5MB total).
**Why:** hardware-accelerated decode, no player library, minimal JS. Autoplay is muted (WebView policy); a tap toggles sound.
**Trade-offs:** decoding more than one video wastes memory → single active player enforced.

### ADR-08 — Build + release pipeline
**Decision:** `npm run build` → `tsc --noEmit && vite build`; `npx cap sync android`; Gradle wrapper `./gradlew assembleDebug` with Android SDK installed under the scratchpad (`ANDROID_HOME`), Gradle home + `HOME` overridden so the debug keystore and caches stay outside the repo. Release signing documented in `company/release-plan.md` for v2.
**Why:** reproducible local APK without touching the user's global caches; APK is the v1 deliverable; debug-signed APK installs via sideload.

## 3. Data model (TypeScript, `src/lib/types.ts`)

Entities: `User`, `Post` (photo | reel), `Comment`, `Story`, `Highlight`, `NotificationItem`, `Chat`, `Message`, `Note`, `Settings`.
Relations stored in state:
- `follows: Record<userId, userId[]>` (accepted, following)
- `followRequests: Record<targetId, requesterId[]>`
- `saves: Record<userId, postId[]>`
- `Post.likes: userId[]`, `Comment.likes: userId[]`, `Story.viewers: userId[]`
- `commentsByPost`, `messagesByChat`, `chatOrder` indexes
- `sessionUserIds: userId[]`, `currentUserId`
Derived counts are never stored (single source of truth); selectors compute followers, unread counts, hashtags, feed ordering.

## 4. State flow

```
UI event → store action (validates, mutates normalised data, sets meta)
        → persistence subscriber (debounced 250ms → IndexedDB)
        → components re-render via fine-grained selectors
        → local simulation (setTimeout) adds likes/comments/replies/requests
```

- Components subscribe with selectors (`useApp(s => ...)`) and `useShallow` only when selecting object literals.
- `PostCard` is `memo` and selects its own post by id, so a like only re-renders that card's subtree.
- Feed/explore/profile derive arrays with memo caches in selectors (keyed by identity of the underlying maps).

## 5. Navigation map

```
Home (tab) ── push: Post, Profile, Activity, Messages → Chat, Hashtag, Followers
Explore (tab) ── push: Search, Post, Profile, Hashtag
Reels (tab) ── sheets: Comments, Share, Options
Create (tab-overlay) ── Post / Story / Reel modes
Profile (tab) ── push: EditProfile, Settings, Followers, Saved; overlays: Highlight viewer
Auth stack (no session): Onboarding → Login / Signup
```

## 6. Performance budget

| Area | Technique |
| --- | --- |
| JS startup | Entry chunk: React + Zustand + idb + shell; `React.lazy` for Reels, Create, StoryViewer, Chat, PostScreen, Settings |
| Feeds | `content-visibility: auto; contain-intrinsic-size: auto 640px` on cards; memoised `PostCard`; per-id selectors |
| Images | `loading="lazy" decoding="async"`, fixed `aspect-ratio` boxes, blob URLs for user media, resized uploads |
| Explore grid | progressive chunks of 24 via IntersectionObserver sentinel |
| Reels | single active `<video>`, `preload="metadata"`, paused off-screen/tab hidden |
| Animations | transform/opacity only; `will-change` avoided; reduced motion collapses durations |
| CSS | Tailwind 4 JIT + small semantic class layer; no blur on scrolling content |
| Persistence | debounced snapshot + flush on `pagehide`/`visibilitychange`; media blobs written once |

## 7. Security & privacy
- Local-only: no `fetch`/XHR to remote hosts; all fonts/media bundled.
- Passwords: SHA-256 (Web Crypto, with a pure-JS fallback for non-secure contexts) + per-user salt; never persisted in plain text for new accounts; demo accounts use one-tap login.
- No secrets in repo; no analytics/telemetry; Android manifest uses minimal permissions (camera, no internet required at runtime).
- Clearing data: Settings → Reset demo data wipes IndexedDB media + state and re-seeds.

## 8. Testing strategy (summary; full doc in `test-strategy.md`)
- **Unit (vitest, node):** store factory actions, selectors, seed integrity, formatting/time helpers, search, story expiry, follow requests, unread counts, persistence serialisation shape.
- **Build checks:** `tsc --noEmit`, `vite build`, chunk sizes.
- **UI verification:** dev server + browser at phone viewport (onboarding → login → feed → like/comment/save → create → story viewer → reels → search → chat → profile/settings), zero console errors.
- **Packaging:** Gradle `assembleDebug` exits 0; APK exists with expected size; manifest/applicationId verified with `aapt2 dump badging` (from build-tools).

## 9. Future (v2 publish path)
Repository interface swap (`src/lib/repo.ts` façade) → remote API adapter; auth via backend; media to object storage; push via FCM; Play Store AAB with release keystore; Play Data Safety form. Nothing in v1 UI assumes a server, so v2 is additive.
