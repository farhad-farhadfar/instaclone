# S01 — Data world: types, seed, store, selectors, persistence, media pipeline

**Agent:** Mary (analyst) → Amelia (dev) · **Requirements:** F24, N1, N6, N9 · **Architecture:** ADR-02, ADR-05, ADR-06

## Acceptance criteria
- [ ] `src/lib/types.ts` defines User, Post (photo|reel), Comment, Story, Highlight, NotificationItem, Chat, Message, Note, Settings, AppData.
- [ ] `buildSeedData(now)` is deterministic (seeded PRNG) and creates 12 users, 26 photo posts (incl. carousels), 4 reels, 5+ active stories, 5 chats with messages, notes, notifications, highlights, 1 follow request; demo user `@sara.rahimi` has a populated feed.
- [ ] All seeded media references point at bundled files under `/media/seed/` (posts, stories, avatars, videos) and exist on disk.
- [ ] Store factory `createAppStore(initial)` exposes all actions; `useApp` hook uses the module store.
- [ ] Selectors compute feed, explore, search, saved, profile grids, reels, story bar, hashtags, notifications, chat summaries, unread counts, suggestions.
- [ ] Persistence: IndexedDB `kv` snapshot debounced 250ms + flush on `pagehide`; blobs in `media` store; `serializeState`/`hydrateState` validate version and reject corrupt data with a re-seed fallback.
- [ ] Media helpers: `pickImage`, `pickVideo`, `resizeImage` (max 1080px, JPEG 0.82), `mediaSrc` object-URL cache.
- [ ] Password hashing via Web Crypto SHA-256 with pure-JS fallback; demo accounts one-tap.

## Notes
Tests for this story live in `seed.test.ts`, `appStore.test.ts`, `selectors.test.ts`, `format.test.ts`, `persist.test.ts`.
