# InstaClone — 10-Agent Workstream Plan

InstaClone v1 is built by ten BMAD agent workstreams running in parallel against one shared contract (`DESIGN.md`, `EXPERIENCE.md`, `architecture.md`, `prd.md`). Each workstream owns a vertical slice with clear files and a done-check. This file is the board that coordinates them.

| # | Agent (role) | Workstream | Owns (files) | Done when |
| --- | --- | --- | --- | --- |
| 1 | **Mary** — Business Analyst | Product brief, competitive read, local-first–vs–backend decision | `_bmad-output/planning-artifacts/product-brief.md` | Brief states the problem, users, scope and the "local v1 → publish later" strategy |
| 2 | **John** — Product Manager | PRD: features F1–F24, non-goals, success metrics | `_bmad-output/planning-artifacts/prd.md` | Every feature has acceptance criteria and priority |
| 3 | **Sofia** — Product Owner | Epic + story tickets for the 10 slices | `_bmad-output/epic-instaclone-v1/` | Epic + 10 stories with ACs and traceability ids |
| 4 | **Sally** — UX Designer | `DESIGN.md`, `EXPERIENCE.md`, micro-interaction + state catalogues | `DESIGN.md`, `EXPERIENCE.md` | Every screen lists loading/empty/error/rich states; tokens are implementable |
| 5 | **Winston** — System Architect | Architecture, data model, ADRs (Capacitor shell, IDB, blob media, no animation lib) | `_bmad-output/planning-artifacts/architecture.md` | Data model + module map + perf budget agreed before code |
| 6 | **Amelia** — Developer | The React/Vite/Capacitor app (screens, store, components) | `src/**`, `public/**`, `android/**` | `npm run build` + `vitest run` pass; APK built |
| 7 | **Murat** — Test Architect (TEA) | Test strategy, vitest suites, traceability, perf/UI checks | `src/**/*.test.ts`, `_bmad-output/test-artifacts/` | Store tests green; traceability matrix complete |
| 8 | **Clio** — Creative Director | Voice, copy bank, wordmark + brand story | `creative/voice-bible.md` | Copy deck used in empty states, toasts, onboarding |
| 9 | **Nadia** — Founder Advisor | Release plan: debug APK now, GitHub repo now, Play Store later | `company/release-plan.md` | Publish checklist + signing/store steps documented |
| 10 | **BMad Agent** — Orchestrator | Setup, config, coordination, unblocking, workstream sync | `_bmad/**`, `_bmad-output/agent-team.md` | BMAD installed, workstreams unblocked, final report delivered |

## Execution model

The ten workstreams are **roles** (BMAD agent skill definitions), not ten separate processes: this Mac has no multi-agent runtime, so the agent coordinates them in parallel rounds. In each round every independent workstream emits its artefacts or code together (parallel file writes), while long-running jobs (SDK download, `npm install`, Gradle build, test runs) execute as background processes so wall-clock time overlaps.

## Round log (v1)

| Round | Active workstreams | Output |
| --- | --- | --- |
| 0 | BMad Agent | BMAD 7.2.1 installed into `_bmad/` (method, tea, creative, founder, toolsmith, core-tools, bmad-loop); defaults confirmed by the user |
| 1 | Mary, John, Sofia, Sally, Winston | Brief, PRD, epic + stories, DESIGN/EXPERIENCE, architecture, test strategy, voice, release plan |
| 2 | Amelia + Winston | Toolchain bootstrap (Vite 8, React 19, TS 7, Tailwind 4, Capacitor 9); Android SDK download in background; seed media self-hosted |
| 3 | Amelia | Data layer: types, seed, store, selectors, persistence, media pipeline |
| 4 | Amelia + Sally | Design system CSS + UI primitives + icons |
| 5 | Amelia | Screens: auth, home, stories, post, explore/search, reels, create, activity, messages/chat, profile, settings |
| 6 | Murat | Unit suites (store, selectors, seed, persistence helpers) + traceability |
| 7 | Amelia + Winston + Nadia | Web build, Capacitor Android project, Gradle build, `.apk` output |
| 8 | Nadia + BMad Agent | Git commit, GitHub repository, README, final report |

## Non-negotiables (agreed by all ten)

1. Offline-first: every feature works with the network off; nothing calls a remote API.
2. Design tokens only: no hard-coded colours in components.
3. 60fps interactions: transform/opacity animations, memoised cards, lazy media, lazy chunks.
4. Every interactive icon has an accessible label; every screen has its states.
5. No new dependency unless it earns its bytes; the only runtime deps are React, Zustand, idb and Capacitor plugins.
