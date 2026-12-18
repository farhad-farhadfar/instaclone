# S06 — Create: photo carousel, filters, caption, location; reels upload

**Agent:** Amelia (dev) · **Requirements:** F08, F09 · **Experience:** golden path 4, 5, 6

## Acceptance criteria
- [ ] Create opens as a full-screen flow with tabs: Post · Story · Reel, close X, and Share/Next action.
- [ ] Media selection: "Gallery" (multi-select up to 5 images for carousel), "Camera" (native via Capacitor Camera, web file input fallback); permission denial shows an inline explanation.
- [ ] Preview: 4:5 crop frame, tap to switch 1:1 / 4:5 / 16:9 aspect, filter strip with 8 CSS filters (Normal, Clarendon, Gingham, Moon, Lark, Reyes, Juno, Noir) applied live and stored with the post.
- [ ] Caption textarea (≤ 2,200 chars, counter), location picker (sheet list), alt text optional.
- [ ] Reel tab: pick video (gallery/camera), preview muted loop, caption, music picker list; Share creates reel.
- [ ] "Share" shows progress + disabled state, resizes/stores media, creates post/story/reel, navigates home, scrolls top, toast "Post shared", schedules local simulation (likes/comments).
- [ ] Draft discard confirm when closing with media selected.
