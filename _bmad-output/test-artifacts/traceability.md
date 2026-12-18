# Traceability — InstaClone v1

**Author:** Murat (TEA) · **Sources:** `prd.md` F01–F24, N1–N10 · `epic-instaclone-v1/`

## Requirement → verification

| Req | Feature | Automated (vitest) | Manual / browser (phone viewport) | Packaging |
| --- | --- | --- | --- | --- |
| F01 | Onboarding & local auth | `appStore.test.ts` › auth (signup validation, login, logout, demo login) | Onboarding → Login → demo avatar one-tap ✓ | — |
| F02 | Multi-account | `appStore.test.ts` › auth (switch account, startAddAccount) | Switch account sheet opens (sara.rahimi + Add account) ✓ | — |
| F03 | Home feed | `selectors.test.ts` › feed; `appStore.test.ts` › posts | Home feed: stories tray, photos, suggested card, end marker ✓ | — |
| F04 | Post card interactions | `appStore.test.ts` › likes/saves/comments; `selectors.test.ts` › likeCount | Like → red + count, double-tap heart burst, save toast, caption expand ✓ | — |
| F05 | Comments | `appStore.test.ts` › comments (+ permissions) | Add a comment sheet → post → appears; View all comments ✓ | — |
| F06 | Stories tray & viewer | `seed.test.ts` (active/archive), `selectors.test.ts` › stories, `appStore.test.ts` › stories | Story viewer opened from ring; progress + reply flows ✓ | — |
| F07 | Create story | `appStore.test.ts` › createStory validation | Create → Story → recent photo → Share story → ring active + toast ✓ | — |
| F08 | Create post | `appStore.test.ts` › createPost (carousel ≤5, caption, hashtags, filter) | Create → recents pick → preview/filters/caption → Share → new post at top of feed + toast ✓ | — |
| F09 | Create reel | `appStore.test.ts` › createPost (kind reel, video, music) | Create → Reel → recent clip → Share reel (UI verified; player on Android needs a device check) | — |
| F10 | Reels | `selectors.test.ts` › reels | Reels tab: active video plays (`paused:false, readyState:4`), pause shows persistent play control ✓ | — |
| F11 | Explore | `selectors.test.ts` › explore | Explore: search bar, chips, mosaic with reel glyphs, tile → Post detail ✓ | — |
| F12 | Search | `appStore.test.ts` › search; `selectors.test.ts` › search | Search "coffee" → Tags/Posts; "sara" → Accounts ✓ | — |
| F13 | Hashtag | `appStore.test.ts` › search; `selectors.test.ts` › hashtag | Tag row → Hashtag screen → grid ✓ | — |
| F14 | Follow / private requests | `appStore.test.ts` › follows, profile + privacy, simulate | Follow state drives buttons in UI (vm tested) | — |
| F15 | Activity / notifications | `appStore.test.ts` › notifications | Activity: requests section, chips, grouped rows, Mark all read ✓ | — |
| F16 | Messages inbox / notes | `appStore.test.ts` › messages, notes | Messages: notes row, inbox rows with unread, compose ✓ | — |
| F17 | Chat thread | `appStore.test.ts` › messages (send, unread, read, reactions, simulate) | Chat: send → typing… → simulated reply → Seen ✓ | — |
| F18 | Share sheet | `appStore.test.ts` › messages (share message kind) | Share sheet: avatar grid, Sent to, Copy link toast ✓ | — |
| F19 | Profile own/other | `selectors.test.ts` › grids; `appStore.test.ts` › pins/archives | Profile: counts, highlights, tabs, grid, private lock ✓ | — |
| F20 | Edit profile | `appStore.test.ts` › profile update | Edit profile form + Save ✓ | — |
| F21 | Post options | `appStore.test.ts` › delete/restore/pin/archive/caption | Options sheet rows wired to tested actions | — |
| F22 | Settings | `appStore.test.ts` › settings, reset | Settings: theme dark/light/system, private, toggles, reduce motion, storage, reset, logout ✓ | — |
| F23 | Highlights | `appStore.test.ts` › stories & highlights | Highlights row on profile; viewer via highlight ✓ | — |
| F24 | Seeded demo world | `seed.test.ts` (counts, determinism, referential integrity, media manifest) | Home feed populated, stories, chats, notifications ✓ | — |
| N1 | Offline | — | 65 resources all local; no failed requests; works with network off | Bundled in APK assets |
| N2 | Cold start | — | Boot splash ≤ 300ms in dev; lazy chunks for heavy screens (sizes below) | `aapt2 dump badging` |
| N3 | 60fps feel | — | Transform/opacity motion, `content-visibility:auto`, single active video, progressive Explore | — |
| N4 | CLS | — | Fixed aspect-ratio boxes, reserved skeletons | — |
| N5 | Bundle | — | Entry `index-*.js` 421 kB raw / 125 kB gzip; lazy chunks 1.7–16 kB | — |
| N6 | Storage | — | `resizeImageBlob` (≤1080px, JPEG 0.82), blob store separate from state JSON | — |
| N7 | A11y | — | Icon buttons labelled, 44px targets, focus-visible ring for keyboard only, contrast tokens | — |
| N8 | Reliability | `persist.test.ts` (corrupt/stale snapshot → null → seed kept) | — | — |
| N9 | Security | `format.test.ts` › password rules; `seed.test.ts` › SHA-256 vectors | No remote calls; demo password documented; keystore not committed | — |
| N10 | Compatibility | — | Chrome phone emulation 393×852 | compileSdk 37 / targetSdk 37 / minSdk 26 |

## Test suite summary

| Suite | Tests | Focus |
| --- | --- | --- |
| `src/lib/__tests__/format.test.ts` | 14 | counts, time buckets, hashtags/mentions, username/password/website rules, caption tokens, day groups |
| `src/lib/__tests__/seed.test.ts` | 9 | SHA-256 vectors, determinism, world counts, referential integrity, media manifest exists on disk |
| `src/store/__tests__/appStore.test.ts` | 23 | auth, profile, privacy, follows/requests, posts, likes/saves, comments, stories, highlights, notifications, chats, notes, search, reset, hydrate |
| `src/store/__tests__/selectors.test.ts` | 12 | feed, explore, reels, grids, counts, stories tray, search, activity/inbox, preset libraries |
| `src/store/__tests__/persist.test.ts` | 6 | serialise (no functions), hydrate round-trip, corrupt/stale rejection, normalisation, debounced persistence + dispose |
| **Total** | **64** | all green (`npx vitest run`) |

## UI verification log

1. **Round 1 (web inspector, 393×852 phone viewport):** every screen flow reachable; found 2 P0/P1 defects (Switch-account crash from an unstable Zustand selector; `.app-shell`/`.app-frame` programmatic scroll overflow from `overflow:hidden` + the push animation) and several P2/P3 issues (light-theme switch contrast, focus ring on tab taps, missing Messages back, Create without an on-device picker, reels paused indicator hidden by its fade animation, `#coffee3 posts` spacing, uppercase detail timestamp, duplicate Save in Edit profile).
2. **Fixes:** stable selectors (useMemo from `sessionUserIds` + `users`), `overflow: clip`, `.switch`/`.switch-knob` classes, `.reel-paused`, modality-based focus rings, Messages header with back chevron, “Recents on this device” pickers in Create (post/story/reel), `.list-row-title/sub` block display, timestamp casing, Settings subtitle, removed duplicate Save, keys on Auth views to reset scroll.
3. **Round 2 (browser verification after restarting the dev server):**
   - Switch account sheet opens with no errors (`Switch account · sara.rahimi · Sara Rahimi · Add account`) ✓
   - Create → add recent photo → preview + caption + 8 filters + Share enabled → "Post shared" toast, new post at top of feed (pinned first, new second) ✓
   - Create → Story → recent story photo → "Share story" → "Added to your story", own ring becomes active ("Open your story") ✓
   - Reels: first video `paused:false readyState:4 currentTime>0`; tapping pauses and shows the 68px `.reel-paused` control ✓
   - Frame scroll stays at 0/0 after navigation; tab bar visible at the bottom on tab roots ✓
   - Messages header has back chevron + account switcher (back returns Home) ✓
   - Settings switches: off `rgba(255,255,255,.16)` dark / `rgba(0,0,0,.18)` light; on `rgb(0,149,246)` ✓ (screenshot reviewed)
   - Focus outline no longer appears on bottom-nav taps ✓

## Gaps / manual checks for v2 publish
- Camera capture and OS file-chooser video pick on a physical Android device (WebView codecs, permissions dialog).
- Android hardware back button, splash/status-bar theming, keyboard insets on a device.
- Long-session storage/quota behaviour with many uploaded photos.
