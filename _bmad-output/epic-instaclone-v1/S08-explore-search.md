# S08 — Explore, search, hashtag pages

**Agent:** Murat (TEA) → Amelia (dev) · **Requirements:** F11, F12, F13

## Acceptance criteria
- [ ] Explore: search bar (tap → Search), filter chips (All, Trending, Travel, Food, Art, Style, Fitness, Music), 3-column mosaic grid (varied aspect), progressive rendering (24 → 48 → …) with sentinel, skeleton on first paint, tap tile → PostScreen.
- [ ] Category filters map to hashtags; "All" mixes photos and reels (reel tiles show a play glyph).
- [ ] Search: auto-focused input, debounce 180ms, results tabs (Accounts / Tags / Places / Posts), account rows with avatar, name, username, follower count, Follow/Following button; hashtag rows with post count; place rows; posts mini-grid.
- [ ] Recent searches: persisted, shown when the query is empty, individual remove + Clear all.
- [ ] Empty state: "No results for 'q'" + suggestion; prefix `#` searches tags only, `@` searches accounts only.
- [ ] Hashtag page: header with `#tag`, post count, description; post grid; back returns.
- [ ] Search runs locally (no network) and stays instant on the seeded dataset.
