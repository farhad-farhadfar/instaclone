# Test Strategy — InstaClone v1 (Murat, TEA)

**Config:** `_bmad/config.toml` → `modules.tea` (`test_framework: auto`, `test_stack_type: auto`, TEA defaults). Artifacts live in `_bmad-output/test-artifacts/`.

## 1. Risk-based priorities

| Risk | Likelihood | Impact | Mitigation |
| --- | --- | --- | --- |
| State corruption on write/read | Medium | High | Snapshot round-trip test, version check, re-seed fallback |
| Story expiry / viewer bugs | Medium | Medium | Pure `activeStories()` + unit tests with fake clock |
| Private account / follow request flow | Medium | High | Unit tests for toggle, request, accept, decline |
| Like/comment count drift | High | Medium | Store tests assert counts and relation arrays |
| Media upload size | High | High | `resizeImage` unit-tested with stubbed canvas; max-edge + quality constants |
| Search indexing | Medium | Medium | Query normalisation tests (case, `#`, `@`, spaces) |
| Feed ordering / archived / pinned | Medium | Medium | Selector tests with fixture store |
| APK manifest issues | Medium | High | Gradle build + `aapt2 dump badging` verification |

## 2. Test levels

1. **Unit (vitest, `environment: node`)** — `src/store/__tests__/appStore.test.ts`, `src/lib/__tests__/*.test.ts`.
   - Store is created via `createAppStore(buildSeedData(now))`; no IndexedDB/canvas in unit tests.
   - Fake clock: `now` injected as an argument to seed/selectors (`buildSeedData(now)`, `activeStories(stories, now)`), so no timer mocking needed.
   - Assertions on both behaviour (return values) and state invariants (relations in sync with counts).
2. **Static** — `tsc --noEmit` (strict, noUnusedLocals) as part of `npm run build`.
3. **Integration-lite** — selectors over a seeded store: feed contents follow graph, explore filters by hashtag, search across entities, unread counts for chats/notifications.
4. **UI smoke (manual + browser)** — the 10 golden paths from `EXPERIENCE.md` at 390×844 phone viewport; zero console errors; screenshots reviewed against `DESIGN.md` tokens.
5. **Performance** — feed scroll on browser DevTools CPU 4× throttle: no long tasks > 50ms during steady scroll; bundle sizes from `vite build` output; `content-visibility` present on cards.
6. **Packaging** — `./gradlew assembleDebug` exit 0; APK present; `aapt2 dump badging` shows `package: name='com.instaclone.app'`, `application-label:'InstaClone'`, minSdk 26, targetSdk 37.

## 3. Suites & key cases

### `seed.test.ts` — demo world integrity
- 12 users, 26 photo posts, 4 reels, 6 stories, 5 chats, notes, notifications, highlights exist.
- Referential integrity: every `post.userId`, `comment.userId`, `story.userId`, `message.senderId`, `chat.participantIds` exists; every likes/saves/follow id exists; media refs start with `/media/seed/` or `media:`.
- Determinism: `buildSeedData(1_700_000_000_000)` equals a second call (same JSON).
- Current demo user is `@sara.rahimi`; the feed is non-empty for that user.

### `appStore.test.ts` — behaviour (≥ 45 assertions)
- **Auth:** signup validation (name, username regex, duplicate, short password), successful signup logs in, login ok/bad password, logout keeps data, demo `logInAs`, account switch.
- **Profile:** update name/bio/website, username uniqueness, avatar change, togglePrivate on/off.
- **Social:** follow/unfollow public user (adds follow-back notification via simulation hook), follow reveals followRequest, accept/decline request, followers/following counts.
- **Posts:** `createPost` (photo, carousel ≤ 5, filter, location, hashtags), ordering newest first, `deletePost` + restore (undo), `togglePin`, `toggleArchive`, `updateCaption`.
- **Interactions:** `toggleLike` idempotent toggle + count, `toggleSave`, `addComment` trimmed validation + count + notification for target, `toggleCommentLike`, `deleteComment` (only own).
- **Stories:** `createStory` text/image, `activeStories` hides > 24h, `markStorySeen` adds viewer once, `deleteStory`, `replyToStory` creates DM message.
- **Notifications:** unread count, `markAllRead`, `markRead`, request notifications gated by settings.
- **Chats:** `getOrCreateChat` stable id, `sendMessage` updates last message + readAt, unread count for recipient, `markChatRead`, `reactToMessage`, `createNote`/`clearNote`.
- **Search:** `search()` matches username, name, hashtag, location, caption; `#tag` and `@user` prefixes; recent searches add/remove/clear.
- **Data:** `resetDemoData` restores seed and clears session; `settings` toggles persist.

### `selectors.test.ts` — derivations
- `selectFeed`: only followed + own, excludes archived/reels, pinned own first, order desc.
- `selectExplore`: category filter maps to hashtags; "All" includes photos + reels.
- `selectSaved`, `selectUserPosts` (hides archived for others), `selectReels`, `selectStoriesForBar` (unseen first, own first), `selectHashtagPosts`, `selectUnreadNotifications`, `selectChatSummaries` ordering by last message time, `selectSuggestedUsers` excludes self/followed.

### `format.test.ts` — pure helpers
- `formatCount` (0, 999, 1,284, 12,400 → "12.4K", 1,200,000 → "1.2M"), `timeAgo` (now, 59s → "1m", 59m → "1h", 23h → "1d", 6d → "6d", 8d → "1w"), `extractHashtags`, `normalizeUsername`, `validateUsername`, `uid` uniqueness/length.

### `persist.test.ts` — snapshot helpers
- `serializeState(state)` omits actions and volatile UI fields; `hydrateState(json)` validates shape/version and returns null on corrupt input.
- Media ref resolution: `mediaSrc('media:x')` uses the object-URL cache, absolute paths pass through.

## 4. Gates (definition of done)
1. `npm run typecheck` → 0 errors.
2. `npm test` → all suites green.
3. `npm run build` → dist produced; entry chunk ≤ 800KB raw (target ≤ 260KB gzip).
4. Browser smoke: 10 golden paths pass; console clean.
5. `./gradlew assembleDebug` → APK produced; `aapt2 dump badging` matches expectations.
6. Traceability matrix (`_bmad-output/test-artifacts/traceability.md`) maps F01–F24 → tests/verification.

## 5. Not covered in v1 automation
Native camera hardware, Android hardware back at the OS level, video codec support across OEMs, Play Store pre-launch report. These are listed as manual v2 publish checks in `company/release-plan.md`.
