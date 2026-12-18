# InstaClone — EXPERIENCE.md

> The UX contract: how every flow feels, what every state looks like, and the words we use. Companion to `DESIGN.md`. Authored with Sally (UX Designer).

## 1. Product promise

For people who want the joy of sharing photos without an account on a server: **open the app, your feed is already alive.** Everything you post, like, comment, save, or send stays on this device (IndexedDB) and works with zero network. Version 1 is local by design; publishing is planned after local stabilises.

Primary jobs:
1. *Catch up* — see what the people you follow posted (feed + stories).
2. *Share a moment* — post a photo, a story or a reel in under 30 seconds.
3. *React* — like, comment, save, send to a friend.
4. *Browse* — explore, search, watch reels.
5. *Talk* — DM a friend, reply to a story, share a post.
6. *Shape identity* — profile, highlights, bio, private account, settings.

## 2. Navigation model

- **Bottom nav (persistent):** Home · Explore · **Create** · Reels · Profile.
- **Stack navigation:** detail screens push from the right; the hardware/browser back button pops (Capacitor `App.backButton` + `history.popstate`), and at the root it returns to Home or exits the app.
- **Sheets:** Comments, Share / Send to, Post options, Account switcher, Followers/Following filters, Story viewers, New highlight, Confirmations.
- **Full-screen overlays:** Story viewer, Create flow, Reels (immersive).
- Scroll positions are remembered per screen; returning to a tab restores where you were.

## 3. Screen-by-screen states

| Screen | Loading | Empty | Error / edge | Rich |
| --- | --- | --- | --- | --- |
| **Boot** | Brand splash: Aurora wordmark pulse (≤ 600ms on warm start) | — | Corrupt local data → toast + re-seed | Hydrated feed |
| **Onboarding** | — | — | — | 3 slides + "Create account" / "Log in" |
| **Login** | Button spinner on submit | Demo account row always shown | Wrong password / unknown username inline under field; offer "Use demo account" | Signed in → Home |
| **Signup** | Spinner | — | Username taken (inline, with suggestion), short password, empty name; avatar optional | New account → Home with "Welcome, @user" toast |
| **Home feed** | Skeleton: 2 story circles + 3 post skeletons | "Follow people to fill your feed" + Suggested people carousel (still has content) | Pull-to-refresh failure → inline retry toast; "You're all caught up" at end | Stories tray, suggested-users cards, posts, infinite-feel |
| **Stories tray** | Avatar placeholders | Only "Your story +" | Own story expired (>24h) → turns back to "+" | Unseen aurora rings → seen neutral rings |
| **Story viewer** | Image fade-in with blur-up; next story preloaded | "No stories right now" if expired mid-view | Missing media → branded fallback card, timer keeps going; broken reply → inline error | Segmented progress, hold-to-pause, reply-to-DM, reactions, viewers list, delete own |
| **Post detail** | Skeleton header + media | — (a post always has a body) | Deleted while open → sheet closes + toast | Media, full caption, all comments, add comment |
| **Comments sheet** | — | "No comments yet. Start the conversation." | Comment send failure → keep draft + toast | First 3 inline in feed; all in sheet; per-comment like |
| **Share sheet** | — | "Follow someone to send posts" | — | Send to users, copy link (toast), share reel to story |
| **Post options** | — | — | — | Own: pin, edit caption, archive, delete (confirm + Undo). Others: report, not interested, unfollow |
| **Explore** | 3×3 skeleton tiles | "Nothing to explore yet — reset demo data in Settings" | — | Filter chips, mosaic grid, progressive load |
| **Search** | Inline spinner only if query is debounced | Recent searches hidden when none; "No results for 'x'" + suggestion | Search offline is instant (local) | Tabs: Accounts / Tags / Places / Posts; recent searches removable |
| **Hashtag** | — | "No posts with this tag yet" | Unknown tag → empty state | Header, post count, grid |
| **Reels** | Poster + spinner on active video | "No reels yet — record your first reel" | Video decode error → poster + "Tap to retry" | Snap feed, autoplay muted, tap pause, mute toggle, like/comment/share/save rail |
| **Create** | Processing overlay while resizing media | Before media: two big actions (Gallery / Camera) + "Post", "Story", "Reel" hints | Camera denied → "Allow camera access or pick from gallery"; file too large → auto-resized (≤1080px, ≤0.82 JPEG) | 3 tabs: Post (multi-photo ≤5, filters, caption, location), Story (image/text, gradient background), Reel (video, music, caption) |
| **Activity** | Skeleton rows | "No activity yet. When people interact with you, you'll see it here." | Follow request already handled → row disappears | Filters (All / Likes / Comments / Follows), unread dots, Mark all read, Confirm/Delete on requests |
| **Messages** | Skeleton rows | "No messages yet. Say hi to someone." + suggested people | — | Notes row, inbox rows with unread dots, online dots, timestamps |
| **Chat** | — | "Say hi to @user" starter row | Empty message ignored; image picker denied → toast | Bubbles, shared-post card, images, reactions, typing indicator, seen receipt, auto-reply simulation |
| **Profile (own)** | Skeleton header | "Share your first photo" + New post CTA | — | Counts, bio, highlights, tabs (Posts / Reels / Tagged / Saved), grid |
| **Profile (other)** | Skeleton header | "No posts yet" | Private & not following → lock card + Follow CTA | Follow/Following, Message, grid, tagged |
| **Edit profile** | Avatar upload spinner | — | Username taken, bio >150, invalid URL → inline | Live preview |
| **Settings** | — | — | Storage estimate unavailable → hide row | Canvas toggle, Private account, Notification toggles, Theme, Reduce motion, Reset demo data, About |
| **Followers / Following** | — | "No followers yet" | — | Rows with Follow/Following buttons |

## 4. Golden paths

1. **First run → feed:** Boot splash → Onboarding → "Try a demo account" (one tap) → Home feed with seeded stories, posts and a suggested-people card. *Time-to-content ≤ 3 taps.*
2. **Like & save:** double-tap the photo → heart burst + haptic → like count increments → bookmark fills → toast "Saved to your collection".
3. **Comment:** tap comment → sheet opens with input focused → type → send → comment appears at the bottom of the feed preview → "View all N comments".
4. **Post a photo:** Create → Gallery (or Camera) → crop preview → filter → caption → Share → progress → returns Home, new post is first, toast "Post shared". A few seconds later the local simulation adds likes/comments to make the feed feel alive.
5. **Story:** Stories tray "+" → pick image or write text → gradient picker → Share to story → ring turns aurora; opening it shows progress and your viewers.
6. **Reel:** Reels tab → swipe snap → autoplay muted → tap for sound → double-tap like → comment.
7. **DM:** Share sheet on a post → pick a friend → chat opens with the post card → send text → "typing…" → auto-reply → read receipt.
8. **Follow:** Explore → Search "sara" → tap account → Follow → button becomes Following (or Requested for private) → their posts appear in the feed.
9. **Privacy:** Settings → Private account on → toast "Your account is now private"; incoming follow requests appear in Activity with Confirm / Delete.
10. **Edit profile:** Profile → Edit profile → change avatar/name/bio → Save → header updates everywhere.

## 5. Micro-interactions

| Moment | Feedback |
| --- | --- |
| Double-tap media | Heart burst at tap point; like toggles on (never off) |
| Like button | Heart pops (1 → 1.35 → 1), fills `--like`, light haptic |
| Save button | Bookmark fills, toast "Saved" / "Removed from saved" |
| Follow | Button swaps to Following; medium haptic; toast when it's a follow request sent |
| Pull-to-refresh | Spinner stretches with pull; snaps back at 72px; 700ms simulated refresh |
| Story hold | Progress pauses; caption stays; release resumes |
| Swipe down on story / sheet | Drag follows finger; release past 96px closes |
| Send DM | Bubble rises 8px + fades in; send icon pulses |
| New post shared | Progress bar fills in the button; success check + haptic; toast with "View" |
| Navigation push | 18px slide + fade, 280ms; reduced motion = crossfade |

## 6. Words (copy)

Tone: short, friendly, lower-case energy, never corporate. Examples:
- Empty feed: "Nothing here yet" / "Follow a few people and their posts will show up here."
- End of feed: "You're all caught up"
- Follow: "Following" → tap → "Follow"; private: "Requested"
- Delete: "Delete post?" · "This can't be undone." · buttons "Cancel" / "Delete"
- Undo toast: "Post deleted" · "Undo"
- Offline: "Saved on this device. Everything works offline."
- Errors: plain, human, actionable: "That username is already taken. Try another."
- Numbers: `1,284` below 10k, `12.4K`, `1.2M`. Time: `now`, `4m`, `2h`, `3d`, `2w`.
- Never say "failed" without a next step; never blame the user.

## 7. Accessibility & inclusion

- Every icon button has a label; toggles expose state; sheets trap focus and close on Esc/backdrop.
- Story viewer and reels are operable with keyboard and screen readers (`aria-live` announces "Story 2 of 4").
- Motion respects the in-app "Reduce motion" toggle and the OS `prefers-reduced-motion`.
- All imagery has alt text (caption or "Photo by @username"); layout survives 200% text zoom (no fixed-height text containers, `min-h` instead of `h`).
- Tap targets ≥ 44px; destructive actions require confirmation and offer Undo where possible.

## 8. Performance as an experience

- The feed paints in ≤ 1 frame after hydration on a warm start; no layout shift (fixed aspect boxes, reserved skeletons).
- Scrolling stays 60fps: `content-visibility: auto`, memoised cards, transform/opacity animations only, no backdrop-blur on scrolling content (only fixed chrome).
- Images are lazy, async-decoded, and uploaded photos are resized once (max 1080px, quality 0.82) before storage.
- First paint is split: Reels, Create and the Story viewer are lazy-loaded chunks; the Home/Explore/Profile shell is in the entry bundle.
- Local data is tiny and synchronous: no spinners where a cache read exists; persistence is debounced 250ms and flushed on background.
