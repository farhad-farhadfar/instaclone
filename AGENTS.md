# InstaClone — agent guide (AGENTS.md)

A local-first, Instagram-style Android app (v1) built with React 19, Vite 8, TypeScript 7, Tailwind 4 and Capacitor 9. Everything works offline: data lives in IndexedDB, media is bundled or stored as blobs, and there is no backend. The deliverable for v1 is an installable `.apk` plus this repository.

## Commands

| Task | Command |
| --- | --- |
| Dev server (phone frame) | `npm run dev` → http://localhost:5173 |
| Type-check | `npm run typecheck` (`tsc --noEmit`, strict + `verbatimModuleSyntax` + `noUnusedLocals`) |
| Unit tests (vitest, node) | `npm test` — 5 suites / 64 tests |
| Production web build | `npm run build` → `dist/` |
| Sync web build into Android | `npx cap sync android` (after every `npm run build`) |
| Build the APK | `bash scripts/android-build.sh` (installs SDK into `.android-sdk/`, Gradle home in `.gradle-home/`, keystore in `android/keystore/`, writes `InstaClone-1.0.0-debug.apk`) |
| Debug a single suite | `npx vitest run src/store/__tests__/appStore.test.ts` |

The Android SDK, Gradle caches and sandbox home live in git-ignored folders: `.android-sdk/`, `.gradle-home/`, `.home/`. `sdkmanager` breaks on paths with spaces, which is why the SDK is inside the repo (the project path has no spaces).

## Repo map

```
src/
  lib/        types.ts · presets.ts · format.ts · sha256.ts · prng.ts · seed.ts · media.ts · haptics.ts · sim.ts · cn.ts · modality.ts
  store/      appStore.ts (Zustand vanilla store + all actions) · selectors.ts (pure derivations) · persist.ts / persistHelpers.ts (IndexedDB snapshot) · uiStore.ts (modals/toasts/create) · useApp.ts (singleton + hook)
  nav/        nav.ts (screen stack + history + Android back integration)
  components/ Icon · ui (Avatar, Sheet, FollowButton, Toggle, ToastHost, …) · PostCard · CommentRow · Sheets (all modal sheets + ModalHost) · StoriesBar · StoryViewer · BottomNav · useScroll
  screens/    AuthScreens · Home · Explore · Search · Hashtag · Post · Reels · Create · Activity · Messages · Chat · Profile · EditProfile · Settings · Followers · Saved
android/      Capacitor 9 Android project (AGP 9.4.1, Gradle 9.8.2, compileSdk 37, minSdk 26, applicationId com.instaclone.app)
_bmad/        BMAD 7.2.1 runtime + config (method, tea, creative, founder, toolsmith, core-tools, bmad-loop)
_bmad-output/ BMAD artefacts (brief, PRD, architecture, test strategy, release plan, epic + 10 stories, traceability)
creative/     voice bible (Clio)
DESIGN.md / EXPERIENCE.md   design tokens + UX states contract
docs/screenshots/            UI screenshots
```

## Architecture rules (do not break)

1. **Local-only.** No `fetch`/XHR to remote hosts at runtime. Fonts and seed media are self-hosted (`public/fonts`, `public/media/seed`). `media:` refs point at blobs in IndexedDB; `/media/seed/...` paths point at bundled assets.
2. **Store = single source of truth.** Normalised entities in `src/store/appStore.ts`; derivations only in `src/store/selectors.ts`. Counts are never stored (followers, unread, likes = `likes.length + likeBoost`).
3. **Zustand selector stability.** Never return a freshly-built array/object from a `useApp(selector)` call — `useSyncExternalStore` compares snapshots with `Object.is`, and a new array on every call causes an infinite render loop ("Maximum update depth exceeded"). Select primitives or stable map references and derive arrays in `useMemo(() => selector(appStore.getState()), [deps])`. (This exact bug crashed the account switcher once.)
4. **Persistence.** Data snapshot JSON (250ms debounce + flush on `pagehide`/`blur`/`visibilitychange`) → IndexedDB `kv` store (`state`), blobs → `media` store. `hydrateState` validates version/shape and returns `null` on corrupt data (the app then keeps the seed). Seed accounts start logged out: `currentUserId: null`, `sessionUserIds: []`.
5. **Timestamps.** `buildSeedData(now)` is deterministic. Store actions use `Date.now()`; chat messages use `Math.max(Date.now(), chat.lastMessageAt + 1)` so unread/order checks are never ambiguous.
6. **Design tokens only.** Colours/typography come from `src/index.css` (`@theme inline` + `[data-theme]` variables) and are consumed as Tailwind utilities (`bg-bg`, `text-ink`, `bg-surf`, `text-like`, …) or semantic classes (`.btn`, `.sheet`, `.switch`, `.switch-knob`, `.post`, `.chat-bubble`, …). Don't hard-code colours in components.
7. **No animation library.** Motion is CSS keyframes/transitions driven by `--dur-*` / `--ease-*` tokens; respect `prefers-reduced-motion` and the in-app Reduce motion setting (`data-reduce-motion` on `<html>`).
8. **Focus rings.** `:focus-visible` is disabled for pointer input via `html[data-modality='pointer']` (see `src/lib/modality.ts`) so taps don't show blue outlines; keyboard focus still rings.
9. **Overflow.** `.app-shell` and `.app-frame` use `overflow: clip` (not just `hidden`) so the browser cannot scroll the frame when focusing inputs/buttons. Pushed screens animate with a transform, so never remove `overflow: clip` from the frame.
10. **Tailwind v4 syntax.** Important modifier is a trailing `!` (`h-9!`), not a leading `!`; custom utility colours exist only for the names declared in `@theme inline` (`bg`, `elev`, `surf`, `surf2`, `line`, `line2`, `ink`, `ink2`, `ink3`, `accent`, `like`, `danger`, `ok`).
11. **Heavy screens are lazy.** `ReelsScreen`, `CreateScreen`, `ChatScreen`, `PostScreen`, `SettingsScreen` are `React.lazy` chunks. Keep `reels`, `create`, `chat`, `post`, `settings` out of the entry bundle.
12. **Performance.** Feed cards are `memo` + `content-visibility: auto` + per-id selectors; Explore renders in chunks of 24 via IntersectionObserver; reels play only the active video; uploaded images are resized to ≤1080px JPEG 0.82 before storage. Use transform/opacity animations only; don't add backdrop-blur to scrolling content.
13. **Local simulation.** `src/lib/sim.ts` schedules demo-world reactions (likes/comments after sharing, story viewers, follow-backs, accepted requests, chat replies). Timers are tracked and cleared by `cancelSimulations()` (called on log out and reset). The inspector/user must never wait for them in tests — tests call the store `simulate*` actions directly.

## Testing conventions

- Unit tests run in node (`vitest.config.ts`): `src/**/*.test.ts`. No DOM is needed; the store is created via `createAppStore(buildSeedData(NOW))` and wrapped in a `live()` Proxy so property reads always see the latest state after actions.
- Add tests for every store action and selector you change; assertions should check both the new relation and its derived counts.
- Keep the format/time rules aligned with `format.test.ts` (e.g. `59s → "1m"`, `23h → "23h"`, `8d → "1w"`).

## Adding a screen

1. Add the route to `Screen` in `src/nav/nav.ts` (+ `screenKey`, `rootScreen` if it's a tab).
2. Add the case in `renderScreen` in `src/App.tsx`.
3. Wrap content in `<div className="screen">`, header via `<ScreenHeader title onBack={() => useNav.getState().pop()} />`, scrolling in `<div className="scroll-area">`, tab-root content padded with `pb-nav`.
4. Use `useScrollRestore(key)` for the scroll container so the position is remembered.
5. List loading/empty/error/rich states in `EXPERIENCE.md` and use tokens from `DESIGN.md`.

## Known pitfalls

- **Vite file watching inside the sandboxed shell misses edits** — after changing files, restart `npm run dev` (or rely on a reload) before browser verification.
- The `android/` folder is generated by `npx cap add android`. `android/app/build.gradle` only contains one local change: a debug signing config guarded by `rootProject.file('keystore/debug.keystore').exists()` and `versionName "1.0.0"`.
- `android/keystore/debug.keystore` is a non-secret debug key (store/key password `android`), git-ignored; the build falls back to AGP's own debug keystore when it is absent.
- `Capacitor` must be at 9.2.0 (matching `@capacitor/android` + plugins 9.x): AGP 9.4.1, Gradle 9.8.2, compileSdk 37 (`platforms;android-37.0`), minSdk 26, JDK 21.
- Android hardware back is wired in `src/App.tsx` (`CapApp.addListener('backButton')`): modal → create → screen pop → home → exit.

## BMAD

- Runtime: `_bmad/` (7.2.1; modules: method, tea, creative, founder, toolsmith, core-tools, bmad-loop). Config: `_bmad/config.toml` (project `InstaClone`, output `_bmad-output/`, `design_system = DESIGN.md`, repo topology monorepo).
- Planning artefacts: `_bmad-output/planning-artifacts/` (product brief, PRD, architecture, test strategy, release plan). Tickets: `_bmad-output/epic-instaclone-v1/` (epic + S01–S10 stories). Agent roster: `_bmad-output/agent-team.md` (10 agent workstreams).
- Release / publish: `_bmad-output/planning-artifacts/release-plan.md` and `company/` (v2 publishing checklist: signing, Play Console, data safety).
