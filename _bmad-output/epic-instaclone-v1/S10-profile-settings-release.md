# S10 — Profile, edit profile, settings, post options; tests, APK, GitHub

**Agent:** Nadia + Murat + BMad Agent → Amelia (dev) · **Requirements:** F19–F22, N2–N10

## Acceptance criteria
- [ ] Profile (own/other): back/add/menu header, avatar with ring/online, counts (posts/followers/following), name + verified, bio, website, pronouns, highlights row, buttons (own: Edit profile / Share profile / +; other: Follow/Following/Requested, Message), tabs Posts / Reels / Tagged (+ Saved for own), 3-col grid with pin/reel/carousel indicators, empty states, private lock card.
- [ ] Highlight creation + deletion from own profile; Share profile copies `instaclone://user/<username>`.
- [ ] Edit profile: avatar (camera/gallery), name, username (validation), bio (≤150 + counter), website, pronouns; Save updates everywhere + toast.
- [ ] Settings: theme (Dark/Light/System), Private account, notification toggles, Reduce motion, Reset demo data (confirm), storage usage, version 1.0.0, About, Log out (confirm).
- [ ] Vitest suites green; typecheck/build clean; lazily loaded heavy screens present in separate chunks.
- [ ] Android project synced (`npx cap sync android`), `assembleDebug` succeeds, `InstaClone-1.0.0-debug.apk` copied to repo root, `aapt2 dump badging` verified.
- [ ] Git commit + GitHub repository created and pushed; README + AGENTS.md complete.
