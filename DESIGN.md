# InstaClone — DESIGN.md

> The visual contract for InstaClone v1. Every screen, component and animation reads its colours, type, spacing, radii and motion from this file. Authored with Sally (UX Designer) and enforced in `src/index.css` (`@theme` + semantic classes).

## 1. Brand in one line

**InstaClone is a dark studio for your photos.** Black canvas, white type, the work is the hero — chrome disappears, photos glow. An "Aurora" gradient (yellow → orange → pink → violet → blue) is used only where Instagram uses it: the wordmark spark, story rings, the primary CTA and the Create moment.

Personality: *calm, confident, tactile, playful in small doses.*

## 2. Colour tokens

### Dark theme (default)

| Token | Value | Use |
| --- | --- | --- |
| `--bg` | `#08080A` | App canvas |
| `--bg-elev` | `#101013` | Cards, top bar, bottom nav |
| `--surface` | `#17171B` | Inputs, chips, secondary buttons |
| `--surface-2` | `#212127` | Pressed/active surfaces, skeletons |
| `--line` | `rgba(255,255,255,.08)` | Hairlines, dividers |
| `--line-strong` | `rgba(255,255,255,.16)` | Focus rings, outlines |
| `--text` | `#F7F7F9` | Primary text |
| `--text-2` | `#A5A5AE` | Secondary text, meta |
| `--text-3` | `#6E6E78` | Placeholders, disabled |
| `--accent` | `#0095F6` | Links, primary action (IG blue) |
| `--accent-press` | `#1A7FD4` | Pressed blue |
| `--like` | `#FF3040` | Liked hearts, unread badges |
| `--danger` | `#FF4D5A` | Destructive actions, errors |
| `--ok` | `#3DD68C` | Success toasts, online dot |
| `--scrim` | `rgba(0,0,0,.62)` | Sheet / modal backdrop |
| `--nav-bg` | `rgba(8,8,10,.86)` | Blurred app chrome |

### Light theme

| Token | Value |
| --- | --- |
| `--bg` | `#FFFFFF` |
| `--bg-elev` | `#FFFFFF` |
| `--surface` | `#F4F4F5` |
| `--surface-2` | `#E9E9EC` |
| `--line` | `rgba(0,0,0,.09)` |
| `--line-strong` | `rgba(0,0,0,.18)` |
| `--text` | `#111114` |
| `--text-2` | `#6B6B73` |
| `--text-3` | `#9A9AA3` |
| `--nav-bg` | `rgba(255,255,255,.9)` |

### Aurora gradient

`--aurora: linear-gradient(45deg, #FFD600 0%, #FF7A00 22%, #FF0069 48%, #D300C5 74%, #7638FA 100%)`

Used for: story rings (unseen), brand spark, "Create account" / "Share" primary CTA, note bubble accent, reel progress bar, highlight rings. Never as a large background behind text.

### Theme switching

`data-theme="dark" | "light"` on `<html>`; `system` follows `prefers-color-scheme` and listens for changes. `<meta name="theme-color">` is updated to `--bg`.

## 3. Typography

| Role | Font | Size / weight / tracking |
| --- | --- | --- |
| Wordmark | **Grand Hotel** (script) | 30px / 400 |
| Screen title | Inter | 22px / 700 / -0.02em |
| Section / sheet title | Inter | 17px / 700 / -0.01em |
| Body | Inter | 15px / 450 |
| Post caption / comment | Inter | 14px / 400, line-height 1.38 |
| Meta (time, counts) | Inter | 12px / 500, `--text-2` |
| Overline / chip | Inter | 11px / 700, uppercase, 0.06em |
| Button | Inter | 15px / 650 |

Inter is a variable font (400–800) self-hosted from `public/fonts/inter-400_800.woff2`; the wordmark uses `public/fonts/grand-hotel-400.woff2`. Font stack: `'Inter', system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif`.

Numbers use `font-variant-numeric: tabular-nums` in counters and story timers.

## 4. Space, shape, depth

- **Spacing scale (px):** 2, 4, 6, 8, 12, 16, 20, 24, 32, 40. Screen gutter = 16. Post header gutter = 12.
- **Radii:** `--r-xs` 6, `--r-sm` 10, `--r-md` 14, `--r-lg` 20, `--r-xl` 28, `--r-pill` 999. Media corners: 0 in feed (edge-to-edge), 14 inside cards/sheets, 12 in grids.
- **Layout:** single column; app frame max-width **480px** centred; on ≥ 640px viewports the frame sits on a soft aurora glow with 12px rounded corners and a hairline border.
- **Fixed chrome:** top bar 52px, bottom nav 58px + safe-area, sheet max height 88dvh with drag handle (36×4 pill).
- **Grid:** Explore / profile grids use 3 columns, 2px gaps (1:1 tiles for profile; 2:3 to 1:1 mosaic for Explore).
- **Elevation:** only two levels — `--shadow-sheet: 0 -18px 48px rgba(0,0,0,.45)` and `--shadow-pop: 0 10px 30px rgba(0,0,0,.35)`. Cards do not cast shadows; they use hairlines.

## 5. Iconography

- 24×24 grid, 1.8px stroke, round caps/joins, currentColor.
- Active bottom-nav items switch to the **filled** variant; inactive are outline. Like/save toggle outline → filled with a pop.
- Custom SVG set lives in `src/components/Icon.tsx` (no icon font): home, search, explore (compass), reels, create (plus-square), heart, comment, send, bookmark, more, grid, tag, camera, video, play, pause, volume, mute, music, note, activity, message, chevron, close, check, verified, lock, settings, edit, trash, pin, link, copy, share, eye, sun, moon, monitor, users, refresh, sparkle.

## 6. Core component contracts

| Component | Contract |
| --- | --- |
| **Button** | 44px min height (pill radius). Variants: `primary` (accent fill, white label), `aurora` (gradient CTA), `secondary` (surface fill), `ghost` (transparent), `danger` (danger text/fill). Press: `scale(.97)` 120ms. Disabled: 45% opacity. |
| **IconButton** | 44×44 hit target, 24px glyph, ghost by default; active state = filled + text. |
| **Avatar** | Sizes 24/28/32/40/44/56/77/96. Round; fallback is initials on a deterministic gradient. Optional `ring` (aurora if unseen, line if seen) and `online`. |
| **StoryRing** | 68px ring + 62px avatar for the tray; 2.5px stroke; gradient when unseen; 64px label, ellipsis, 12px. Own ring shows a `+` badge. |
| **PostCard** | Header 52px (avatar 32, username 14/650 + meta 12, `…` button). Media 4:5 (letterboxed never; `object-fit: cover`), carousel scroll-snap + `1/N` pill. Action row 44px (like, comment, send left; save right). Likes 13/600. Caption 14 (2 lines + "more"). Comment preview + "Add a comment…". All rows have 44px tap targets. |
| **Reel** | 9:16 full-bleed, object-fit cover; right rail 44px buttons; bottom-left @user + caption + music marquee; thin progress bar 2px at the bottom; tap = play/pause; double-tap = like. |
| **Sheet** | Bottom sheet, drag handle, title 17/700, optional actions list (56px rows), backdrop tap = close, slide-up 280ms `--ease-out`. Esc closes; focus trapped. |
| **Toast** | Bottom above nav, pill 38px, text 13/500, optional action (blue) and Undo; auto-dismiss 2.6s; enters 200ms fade+rise. |
| **Input** | 48px, `--surface` fill, radius 12, 15px text, placeholder `--text-3`; focus ring `--accent` 36% 3px. Character counters at 11px right. |
| **Chip / Tab** | Pill 34px, 13/600; active = text + underline (2px) on the profile grid tabs, or `--text` fill for filter chips. |
| **Skeleton** | `--surface-2` blocks with a 1.4s shimmer (disabled under reduced motion). |
| **EmptyState** | 44px outline glyph in `--text-3`, title 17/700, one-line body 14 `--text-2`, optional CTA. Centered, 48px vertical padding. |
| **Badge** | Unread dot 8px `--like`; count badge pill 16px, 10/700, white on `--like`. |
| **VerifiedBadge** | 14px rosette in `--accent` with white check, inline after the username. |

## 7. Motion

| Token | Value | Use |
| --- | --- | --- |
| `--dur-1` | 120ms | Press feedback, chip toggle |
| `--dur-2` | 220ms | Fades, tabs, bottomsheets (fade) |
| `--dur-3` | 320ms | Screen push, story viewer, sheets |
| `--ease-out` | `cubic-bezier(.32,.72,0,1)` | Screen push, sheets, story cards |
| `--ease-spring` | `cubic-bezier(.2,1.5,.4,1)` | Heart pop, like bounce |

- **Screen push:** new screen slides in from the right (`translateX(18px)` + fade, 280ms). Back pops instantly to the preserved scroll position.
- **Double-tap like:** heart scales 0.4 → 1.25 → 1, opacity 0 → 1 → 0, 750ms, centred on the tap point.
- **Like button:** scale 1 → 1.35 → 1, colour switches to `--like`.
- **Story progress:** 5s linear per item; paused by press-and-hold; segmented bars 2.5px.
- **Reduced motion:** `prefers-reduced-motion` or the in-app setting collapses all durations to 1ms and disables shimmer/parallax.
- Animations only touch `transform`, `opacity` and `filter`; never layout properties.

## 8. Accessibility

- Every icon button carries an `aria-label`; toggles expose `aria-pressed`; sheets/dialogs use `role="dialog" aria-modal="true"`.
- Text contrast ≥ 4.5:1 on all surfaces (checked against tokens above).
- Minimum tap target 44×44px. Visible `:focus-visible` ring (2px `--accent`, 2px offset).
- Story viewer is keyboard-operable (←/→/Space/Esc). All images carry alt text derived from the caption.
- Safe areas: `env(safe-area-inset-*)` on top bar, bottom nav, sheet footers and the camera notch.

## 9. Do / Don't

- **Do** keep the photo edge-to-edge in the feed; **don't** put drop shadows on media.
- **Do** use one gradient element per screen; **don't** stack gradients.
- **Do** use blue for "do this" and red for "liked / destructive"; **don't** use the aurora gradient for error states.
- **Do** keep every screen usable offline with its empty and error states; **don't** show raw spinners without context.
