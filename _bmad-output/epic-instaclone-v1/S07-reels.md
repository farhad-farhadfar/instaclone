# S07 — Reels: snap feed, single active player, rail actions

**Agent:** Winston (architect) → Amelia (dev) · **Requirements:** F10, N3 · **ADR-07**

## Acceptance criteria
- [ ] Full-screen vertical snap-scroll (`scroll-snap-type: y mandatory`) inside the app frame, dark background, Reels header + camera shortcut.
- [ ] Only the reel nearest the viewport centre plays; `<video playsinline muted loop preload="metadata">`; pausing when tab hidden or a screen is pushed.
- [ ] Tap toggles play/pause (play icon flash); mute button toggles sound; progress bar reflects playback.
- [ ] Right rail: like (heart + count), comment (count), share, save; double-tap on video likes with heart burst at tap point.
- [ ] Bottom-left: avatar + username + Follow button (for others), caption (expandable), music marquee with note icon.
- [ ] Seeded reels play the 4 bundled MP4s with posters; user-recorded reels play their blob URL; decode error shows poster + "Tap to retry".
- [ ] Comments sheet and share sheet reuse the feed components; empty state when no reels.
