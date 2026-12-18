# S09 — Activity, notifications, follow requests, DMs, chat, notes, simulation

**Agent:** Amelia (dev) · **Requirements:** F14, F15, F16, F17

## Acceptance criteria
- [ ] Activity screen: header "Activity" + "Mark all read"; follow requests section (Confirm / Delete) when requests exist; filter chips (All / Likes / Comments / Follows); grouped rows (Today / This week / Earlier) with actor avatar, action text, post thumbnail, unread dot, time; tap opens post/profile.
- [ ] Notification toggles in Settings gate new notifications (likes/comments/follows/messages).
- [ ] Follow logic: public follow → immediate "Following" + simulated follow-back notification; private → "Requested" + auto-accept after ~2.5s with notification; unfollow removes both directions? (removes your follow only).
- [ ] Turning Private account on → after ~1.5s a simulated follow request appears in Activity with Confirm/Delete; Confirm adds them as follower.
- [ ] Messages inbox: notes row (friends' notes + "Share a note" editor, 60 chars, 24h expiry), chat rows (avatar, username, last message, time, unread badge/dot, online dot), compose new message picker; empty state.
- [ ] Chat: bubbles by sender with time, seen receipt on last own message, shared post/reel cards (tap opens post), image messages, double-tap → ❤️ reaction, input bar with camera + send, auto-grow textarea, Enter sends.
- [ ] Local simulation: after user message, "typing…" then canned reply in 1.6–2.8s (context-aware), unread badges update; after posting, followers like/comment after 2–6s.
- [ ] Unread badges on Home heart + messages icon stay in sync and clear on open.
