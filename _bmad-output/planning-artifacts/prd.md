# Product Requirements Document — InstaClone v1

**Author:** John (Product Manager) · **Sources:** `product-brief.md`, `DESIGN.md`, `EXPERIENCE.md` · **Platform:** Android 8+ (minSdk 26) via Capacitor 9 WebView · **Delivery:** sideloaded `.apk`, GitHub repo

## 1. Goals
- **G1** A working local-first Instagram-style app for Android with the complete sharing loop.
- **G2** UI/UX that feels native, fast and unmistakably Instagram-inspired (without copying assets or trademarks).
- **G3** Performance: 60fps interactions, ≤ 2.5s cold start, zero network dependency.
- **G4** An `.apk` artefact produced locally + repository on GitHub, with publish-ready documentation.

## 2. Personas
- **Sara, 24, student** — posts stories daily, DMs friends, scrolls reels on the bus (offline).
- **Nima, 31, designer** — cares about typography, dark mode, smooth like/save feedback.
- **Lena, 28, private account** — only wants followers she accepts; values privacy controls.

## 3. Functional requirements

| ID | Feature | Priority | Acceptance criteria |
| --- | --- | --- | --- |
| **F01** | Onboarding & local auth | P0 | First launch shows onboarding; "Try a demo account" logs in in one tap; Signup rejects empty name/username, invalid username (must match `^[a-z0-9._]{3,24}$`), duplicate username, password < 6 chars; Login rejects wrong credentials with an inline error; Logout returns to login and keeps data. |
| **F02** | Multi-account switching | P1 | Logged-in accounts are listed in the account sheet; switching keeps both sessions' data; adding an account opens signup; logging out removes only the current session. |
| **F03** | Home feed | P0 | Shows non-archived photo posts from followed users + self, newest first; pinned own posts first; stories tray; pull-to-refresh; "You're all caught up" end marker; post count updates immediately after actions. |
| **F04** | Post card interactions | P0 | Double-tap or heart toggles like (double-tap only turns on); count updates optimistically; comment/share/save buttons work; save toggles and appears in Saved tab; caption expands/collapses when > 2 lines; carousel scroll-snap with `1/N` badge; double-tap heart burst at tap point. |
| **F05** | Comments | P0 | "View all N comments" opens the comments sheet; add comment (trimmed, 1–500 chars) appears instantly with "now"; like/unlike each comment; delete own comments; comment count on post stays in sync. |
| **F06** | Stories tray & viewer | P0 | Unseen stories show aurora rings, seen show neutral rings; viewer has segmented progress (5s per item), tap zones, hold-to-pause, swipe-down close, Esc/←/→; replies send a DM to the author; own story shows viewers list; delete own story removes it; stories older than 24h are hidden. |
| **F07** | Create story | P1 | Pick an image or write text on a gradient background (6 presets); share adds a story that appears first in the tray with the current user's ring; text stories render full-screen with chosen gradient. |
| **F08** | Create post (photo) | P0 | Pick gallery or camera image (or multi-select ≤ 5 for carousel); preview with 4:5 crop; choose a filter (8 presets); caption ≤ 2,200 chars; optional location from a list; Share creates the post, navigates home, new post is first, toast + progress; images resized before storage. |
| **F09** | Create reel | P1 | Pick a video from device or camera; preview; caption; music choice from list; Share creates a reel displayed in the Reels feed with autoplay when active. |
| **F10** | Reels | P0 | Vertical snap-scroll feed of reels; only the active reel plays (muted by default); tap toggles play/pause; mute button; double-tap likes; rail has like/comment/share/save with counts; caption + music marquee; seeded reels play bundled MP4s; created reels play user video. |
| **F11** | Explore | P0 | Mosaic grid of posts; filter chips (All, Trending, Travel, Food, Art, Style, Fitness, Music) filter by hashtag/topic; progressive load (24 → 48 → all); tap opens post; skeleton on first paint. |
| **F12** | Search | P0 | Instant local search across accounts (username/name), hashtags, locations and captions; debounce 180ms; results grouped by tabs (Accounts / Tags / Places / Posts); recent searches persist, removable individually and clearable; empty state with suggestion. |
| **F13** | Hashtag page | P1 | Header shows tag, post count and description; grid of posts containing the tag; follow has no-op beyond count; back returns to search/explore. |
| **F14** | Follow / unfollow / private | P0 | Follow adds to following immediately for public accounts and creates a follow-back notification after a short local simulation; following a private account creates a pending request ("Requested"), auto-accepted after ~2.5s by the local simulation with a notification; turning "Private account" on makes new followers requests instead of follows and shows a seeded incoming request in Activity. |
| **F15** | Activity / notifications | P0 | List shows likes, comments, follows, follow requests, mentions, story replies grouped Today / This week / Earlier; unread dot per item + count badge on the Home heart icon; "Mark all read" clears badge; follow requests have Confirm/Delete; tapping navigates to the post/profile. |
| **F16** | Direct messages | P0 | Inbox lists chats with avatar, username, last message preview, relative time, unread count; Notes row shows friends' notes + "Share a note" editor (max 60 chars, expires 24h); composing a new message picks a user; unread count badge on the messages icon. |
| **F17** | Chat thread | P0 | Sends text messages (trimmed, ≤ 1,000 chars) and images (camera/gallery, resized); bubbles align by sender; shared posts/reels render as a card that opens the post; double-tap message adds ❤️ reaction; "Seen" appears on the last own message once read; opening marks chat read; simulated "typing…" + auto-reply after user messages to demo users. |
| **F18** | Share sheet | P0 | From any post: "Send to" list sends a post card into the chosen chat (creating the chat if needed) + toast; "Copy link" copies `instaclone://post/<id>` + toast. |
| **F19** | Profile (own & others) | P0 | Header shows avatar, posts/followers/following counts, name, bio, website, pronouns, verified badge; own buttons: Edit profile, Share profile, +; other buttons: Follow/Following, Message; highlights row; tabs Posts / Reels / Tagged (+ Saved on own profile); 3-column grids with reel/multi-photo/pin indicators; private profile hides grid behind lock CTA; tapping a tile opens the post. |
| **F20** | Edit profile | P1 | Change avatar (camera/gallery), name, username, bio (≤ 150), website, pronouns; username uniqueness + format validation; save updates everywhere + toast; cancel discards. |
| **F21** | Post options | P1 | Own post: Pin/Unpin, Archive/Unarchive, Edit caption, Delete (confirmation + Undo toast restoring the post). Other post: Report, Not interested (hides post for this session), Unfollow/Unmute. |
| **F22** | Settings | P1 | Theme (Dark / Light / System) applies instantly; Private account toggle; notification toggles (likes, comments, follows, messages) gate new notifications; Reduce motion; Reset demo data (confirm → re-seed, sign out); storage usage estimate; version + about; Log out. |
| **F23** | Highlights | P2 | Profile shows highlights; tapping opens a story-style viewer; own profile "+" lets creating a highlight from an image + title; delete own highlight via long-press/options. |
| **F24** | Seeded demo world | P0 | First run seeds 12 users (incl. current demo user `@sara.rahimi`), 26 photo posts (some carousels), 4 reels (bundled videos), 6 stories from 5 users, 5 chats with messages, notes, notifications, 1 follow request; all media references resolve to bundled assets; reset restores identical data. |

## 4. Non-functional requirements
| ID | Requirement | Target |
| --- | --- | --- |
| N1 | Offline | 100% of v1 features work with network disabled |
| N2 | Cold start | ≤ 2.5s to interactive Home on mid-range Android |
| N3 | Frame rate | Feed/reels interactions at 60fps; no long tasks > 50ms in scroll |
| N4 | CLS | < 0.02 on feed load |
| N5 | Bundle | Entry JS ≤ 260KB gzipped (React + store); heavy screens lazy-loaded |
| N6 | Storage | Uploaded media ≤ 1.2MB per image (resized 1080px, JPEG 0.82) |
| N7 | Accessibility | All icon buttons labelled; 44px targets; contrast ≥ 4.5:1; reduced motion respected |
| N8 | Reliability | Corrupt/missing local data re-seeds without a crash |
| N9 | Security | Passwords stored as SHA-256 hashes (local only); no secrets in repo; no remote calls |
| N10 | Compatibility | Android 8.0+ (API 26+), targetSdk 37, arm64 + armv7 + x86_64 |

## 5. Success metrics (v1 exit)
- 24/24 F-requirements accepted, N1–N10 verified in docs/tests.
- `npm test` green (≥ 45 assertions across ≥ 6 suites), `npm run build` clean, `./gradlew assembleDebug` produces APK.
- Manual smoke on Chrome phone viewport: all 10 golden paths in `EXPERIENCE.md` completed with zero console errors.
- GitHub repository reachable with README, docs, BMAD artefacts and source.

## 6. Non-goals for v1
Real network sync/accounts, Play Store submission (documented in `company/release-plan.md` as v2), push notifications, live video, shopping/ads, iOS, story stickers/polls/questions, effects/AR filters, close friends, notes on reels audio licensing.

## 7. Open questions (resolved)
- *Which stack?* React 19 + Vite 8 + TS 7 + Tailwind 4 + Capacitor 9 — the machine has Node 26 but no Android Studio/Flutter. **Resolved.**
- *Backend?* None in v1; repository interface ready for v2. **Resolved.**
- *App name?* InstaClone (project + package `com.instaclone.app`). **Resolved.**
