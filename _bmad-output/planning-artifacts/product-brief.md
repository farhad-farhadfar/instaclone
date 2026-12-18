# Product Brief — InstaClone v1 (Local-First)

**Author:** Mary (Business Analyst) · **Status:** Approved for build · **Companion:** `prd.md`

## Problem
People want the familiar Instagram loop — feed, stories, reels, DMs, discovery — in a fast, private app they control. A cloud-first clone needs accounts, a backend, moderation, media storage and a monthly bill before a single photo can be posted. That is the wrong first step for a v1.

## Opportunity
Ship an **Android app that feels like Instagram on day one, with zero servers**: every feature works offline, data lives in IndexedDB on the device, and the APK can be installed by anyone (sideload). Once the local experience is solid, publishing (Play Store, sync backend, accounts) becomes an additive step instead of a rewrite.

## Users & jobs
| User | Job to be done | Today's pain |
| --- | --- | --- |
| **Casual sharer** | Post a photo/story/reel in seconds and see friends react | Cloud apps demand sign-up + network; feeds stall offline |
| **Feed browser** | Scroll a beautiful feed, watch reels, discover accounts | Heavy apps, slow frames, noisy ads |
| **Private user** | Keep a private account and control who follows | Privacy only exists server-side today |
| **Tinkerer / builder** | Own their data, hack on the app, build it themselves | Clone projects are usually UI mock-ups, not working apps |

## Competitive read (summary)
| Product | Strength | Gap we exploit |
| --- | --- | --- |
| Instagram | Complete loop, polished motion, clear iconography | Network + account required; data leaves the device |
| BeReal / clones | Simple posting ritual | Thin feature set (no reels, DMs, explore, saves) |
| Open-source clones (Flutter/React) | Often pretty screens | Usually static mock data, no working stories/reels/DM logic, no APK |
| **InstaClone v1** | Full loop (feed, stories, reels, explore, search, DM, activity, profile, settings), offline, resizable seeded media, APK | No cloud sync in v1 (by design) |

## Strategy: local v1 → publish v2
1. **v1 (this build): local only.** All data on-device; seeded demo world; local "simulation" makes likes/replies/requests feel alive. Output: `InstaClone-1.0.0-debug.apk` + GitHub repository.
2. **v2: publish.** Signed release (AAB), Play Console listing, privacy policy, screenshots; optional sync backend behind a repository interface that already exists in the architecture.

## Scope (in)
Onboarding/auth (local), multi-account, home feed, stories (create/view/expire/viewers/highlights), reels (video, autoplay, mute, create), create flow (photo carousel, story, reel, filters, caption, location), explore + search + hashtags, post detail, likes/comments/saves/share-to-DM, activity + follow requests, DMs + notes + auto-reply simulation, profiles (own/other, private, grid/reels/tagged/saved), edit profile, settings (theme, private, notifications, reduce motion, reset demo), 12 seeded users with 26 posts, 4 reels, 5 stories, chats, notifications.

## Out of scope (v1)
Live streaming, shopping, ads, verified purchase (verified badge is seeded only), push notifications (FCM), real-time multi-device sync, web accounts, iOS build, moderation tools.

## Success criteria
- APK installs and launches on Android 8+ (minSdk 26) without network.
- Every PRD feature passes its acceptance criteria; store test suite green.
- Cold start to interactive home ≤ 2.5s on a mid-range device; feed scroll stays at 60fps; no layout shift.
- First-run to content ≤ 3 taps.
- Repository public-ready: README, docs, BMAD artefacts, `.gitignore`, no secrets.

## Risks
1. **APK toolchain on this Mac** (no Android Studio/Flutter): mitigated by pinning Capacitor 9 + AGP 9.4.1 + Gradle 9.8.2 and downloading the Android SDK command-line tools.
2. **Scope creep** ("all Instagram features"): mitigated by the F1–F24 PRD and explicit non-goals.
3. **WebView feel**: mitigated by custom CSS motion, transform-only animations, native-feeling sheets, haptics and hardware-back handling.
4. **Large photos in IndexedDB**: mitigated by resizing to ≤ 1080px JPEG 0.82 and storing blobs separately from state JSON.
