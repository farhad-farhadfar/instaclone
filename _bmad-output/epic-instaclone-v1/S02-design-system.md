# S02 — Design system, tokens, icons and UI primitives

**Agent:** Sally (UX) → Amelia (dev) · **Requirements:** N2, N7, DESIGN.md, EXPERIENCE.md

## Acceptance criteria
- [ ] `src/index.css` implements the dark + light tokens from `DESIGN.md` (`@theme` + `[data-theme]`) and the semantic classes (btn, input, sheet, chip, skeleton, etc.).
- [ ] Self-hosted fonts load: Inter variable (400–800) + Grand Hotel wordmark; `font-display: swap`.
- [ ] `Icon` renders the full 40+ icon set from a single 24px grid component with filled/outline variants.
- [ ] Primitives: Button (primary/aurora/secondary/ghost/danger), IconButton, Avatar (sizes, ring, online, gradient fallback), Badge, VerifiedBadge, Sheet (drag handle, backdrop, Esc), Toast (undo action), Skeleton, EmptyState, Spinner, SegmentedControl.
- [ ] Motion tokens + keyframes: like pop, heart burst, sheet slide, screen push, shimmer, story progress; all collapse under `prefers-reduced-motion` or `reduceMotion`.
- [ ] All icon buttons have `aria-label`; 44px minimum tap targets; focus-visible ring.
- [ ] On ≥ 640px viewport the app sits in a centred 480px frame on an aurora glow; on phones it's full-bleed with safe areas.
