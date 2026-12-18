---
title: "Epic — InstaClone v1: the full local Instagram loop on Android"
status: in-progress
owner: Sofia (Product Owner)
sources: prd.md, architecture.md, DESIGN.md, EXPERIENCE.md, test-strategy.md
---

# Epic: InstaClone v1 — the full local Instagram loop

**Outcome:** anyone can install `InstaClone-1.0.0-debug.apk` on an Android phone and run the complete Instagram-style loop offline: see a living feed, react, post photos/stories/reels, explore, search, DM, manage a profile and privacy — with a UI that feels native and a 60fps feel.

**Scope:** F01–F24 in `prd.md`; N1–N10; ADR-01–08 in `architecture.md`.

## Story map (10 stories ↔ 10 workstreams ↔ 10 agents)

| Story | Title | Agent | Requirements | Slice (files) |
| --- | --- | --- | --- | --- |
| S01 | Data world: types, seed, store, selectors, persistence, media pipeline | Mary → Amelia | F24, N1, N6 | `src/lib/*`, `src/store/*` |
| S02 | Design system, tokens, icons and UI primitives | Sally → Amelia | N2, N7, DESIGN.md | `src/index.css`, `components/{Icon,Button,Avatar,Sheet,Toast,...}` |
| S03 | Auth: onboarding, login, signup, demo account, multi-account | John → Amelia | F01, F02 | `screens/{Onboarding,Login,Signup}`, `AccountSwitcher` |
| S04 | Home feed, stories tray, post card, like/comment/save/share | Amelia | F03, F04, F05, F18 | `screens/Home`, `PostCard`, `StoriesBar`, `CommentsSheet`, `ShareSheet` |
| S05 | Stories: viewer, create story, viewers, highlights | Amelia | F06, F07, F23 | `StoryViewer`, `CreateStory`, `Highlights` |
| S06 | Create: photo carousel, filters, caption, location; reels upload | Amelia | F08, F09 | `screens/Create` |
| S07 | Reels: snap feed, single active player, rail actions | Winston → Amelia | F10, N3 | `screens/Reels` |
| S08 | Explore, search, hashtag pages | Murat → Amelia | F11, F12, F13 | `screens/{Explore,Search,Hashtag}` |
| S09 | Activity, notifications, follow requests, DMs, chat, notes, simulation | Amelia | F14, F15, F16, F17 | `screens/{Activity,Messages,Chat}`, `lib/sim.ts` |
| S10 | Profile, edit profile, settings, post options; tests, APK, GitHub | Nadia + Murat + BMad | F19–F22, N2–N10 | `screens/{Profile,EditProfile,Settings}`, tests, `android/` |

## Definition of done (epic level)
- [ ] All 10 stories' acceptance criteria pass (see individual story files).
- [ ] `npm run typecheck`, `npm test`, `npm run build` clean.
- [ ] UI smoke: 10 golden paths in `EXPERIENCE.md`, zero console errors.
- [ ] `IntaClone-1.0.0-debug.apk` built and verified (`aapt2 dump badging`).
- [ ] GitHub repository pushed with README + docs + BMAD artefacts.

## Story files
`_bmad-output/epic-instaclone-v1/S01-data-world.md` … `S10-profile-settings-release.md`
