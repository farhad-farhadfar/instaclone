# S05 — Stories: viewer, create story, viewers, highlights

**Agent:** Amelia (dev) · **Requirements:** F06, F07, F23

## Acceptance criteria
- [ ] Story viewer (full-screen overlay): segmented progress per item (5s each), header (avatar, username, time ago, close X, `…`), tap left/right zones, press-and-hold pauses, swipe-down or Esc closes, ←/→ keys navigate.
- [ ] Supports image stories, text-on-gradient stories, and reply input ("Reply to @user…"): send creates a DM message + toast.
- [ ] Own story: viewers list sheet ("Viewers N" with avatars), delete story (confirm), and adding a new story from the viewer.
- [ ] Marking seen happens on each item shown; ring flips from aurora to neutral.
- [ ] Stories older than 24h are excluded from tray, profile highlights unaffected.
- [ ] Create story: image picker or text editor with 6 gradient presets; share adds story + returns home + toast; simulation adds viewers.
- [ ] Highlights: profile row shows covers; viewer plays all stories in the highlight; own profile "+ New" creates a highlight (title + pick from posts/upload); long-press or menu deletes own highlight.
