# S04 — Home feed, stories tray, post card, like/comment/save/share

**Agent:** Amelia (dev) with Sally (UX) · **Requirements:** F03, F04, F05, F18, F21

## Acceptance criteria
- [ ] Top bar: wordmark + aurora spark, heart (with unread badge) → Activity, messages icon (with unread count) → Messages.
- [ ] Stories tray: own "Your story" with + badge, unseen aurora rings, seen neutral rings, horizontal scroll, label truncation.
- [ ] Feed: followed + own non-archived photo posts, pinned first, newest first; suggested-people card after the 3rd post; end marker "You're all caught up"; pull-to-refresh with spinner (works with touch + mouse/pointer).
- [ ] Post card: header (avatar, username, location/time, `…`), carousel media with scroll-snap + `1/N` pill + dots, double-tap like with heart burst at the tap point, action row (like/comment/share/save), like count, caption with "more" when long, "View all N comments" (opens comments sheet), 2 comment previews, "Add a comment…" input.
- [ ] Comments sheet: list with per-comment like (heart), add comment (trimmed, 1–500), delete own comment, count updates, input focused.
- [ ] Share sheet: "Send to" users (sends post card to chat + toast), "Copy link" (clipboard + toast).
- [ ] Post options sheet: own → pin/unpin, archive/unarchive, edit caption, delete (confirm + Undo toast); others → report, not interested (hides from feed this session), unfollow.
- [ ] Feed re-renders only the affected card on like/save (per-id selectors + memo).
