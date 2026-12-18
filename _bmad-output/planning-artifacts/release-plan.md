# Release Plan — InstaClone v1 (Local) → v2 (Publish)

**Author:** Nadia (Founder Advisor) · **Record folder:** `company/` · **Related:** `architecture.md` (ADR-08), `README.md`

## 1. What ships now (v1)
| Artefact | Where | State |
| --- | --- | --- |
| Debug APK (installable, sideload) | repo root `InstaClone-1.0.0-debug.apk` (also `android/app/build/outputs/apk/debug/app-debug.apk`) | built locally with AGP 9.4.1 / Gradle 9.8.2 / compileSdk 37 |
| Source + docs | GitHub repository `instaclone` (private by default; user can flip to public) | committed and pushed |
| BMAD runtime | `_bmad/` + `_bmad-output/` in repo | installed (7.2.1) and committed |
| Demo media | `public/media/seed/` (photos/avatars/videos, offline) | bundled in APK |

### Install instructions (v1)
1. Copy `InstaClone-1.0.0-debug.apk` to the Android phone.
2. Allow "Install unknown apps" for the file manager/browser.
3. Install → open **InstaClone** → "Try a demo account".

## 2. Release checklist (v1, done)
- [x] `npm run typecheck` clean, `npm test` green, `npm run build` clean.
- [x] `npx cap sync android`, Gradle `assembleDebug` exit 0.
- [x] APK verified (package `com.instaclone.app`, label InstaClone, minSdk 26, targetSdk 37, permissions: camera only + no INTERNET).
- [x] `local.properties`, caches, keystores not committed (`.gitignore`).
- [x] README with run/build/test/APK instructions.
- [x] GitHub repository created and pushed.

## 3. Path to v2 (publish)

### Stage A — signed release build (1–2 days)
1. Generate an upload keystore (keep it out of git, back it up):
   ```bash
   keytool -genkeypair -v -keystore instaclone-upload.jks -alias upload \
     -keyalg RSA -keysize 4096 -validity 10000
   ```
2. Add a `release` signingConfig in `android/app/build.gradle` reading
   `INSTACLONE_STORE_FILE`, `INSTACLONE_STORE_PASSWORD`, `INSTACLONE_KEY_ALIAS`,
   `INSTACLONE_KEY_PASSWORD` from environment / `~/.gradle/gradle.properties` (never committed).
3. `./gradlew bundleRelease` → `android/app/build/outputs/bundle/release/app-release.aab`.
4. Enable R8 minify + test release APK on a device (Capacitor 9 defaults R8 on for release).

### Stage B — Play Console listing
- App name **InstaClone**, package `com.instaclone.app`; default language + short/full description from `creative/voice-bible.md`.
- Graphics: 512×512 icon, 1024×500 feature graphic, 4–8 phone screenshots (Home, Stories, Reels, Explore, Create, DM, Profile, Settings).
- Content rating questionnaire (social/communication), target audience 18+, Data Safety form: **no data collected, no data shared, all data stays on device** (v1).
- Privacy policy page (static, in-repo + GitHub Pages) stating: local-only storage, camera used for capture only, no analytics, no accounts server.
- App access: no login required for review → instruct reviewers to tap **"Try a demo account"**.

### Stage C — testing tracks
- Internal testing (closed) → 5–10 testers, 3 days; collect crashes/ANRs (Play vitals).
- Closed testing on a low/mid-range device: verify camera permission, hardware back, reel playback, dark/light theme.
- Pre-launch report: fix any accessibility/contrast/API warnings.

### Stage D — production rollout (staged)
- 10% → 50% → 100% over one week; monitor ANR/crash rate (< 1.09% bad behaviour threshold for new apps).

## 4. v2 product additions that publishing unlocks
1. **Accounts + sync backend** (behind `src/lib/repo.ts`): email/OAuth, server-side media storage, real-time likes/comments/follows, push notifications (FCM), password reset, report/block/moderation tools.
2. **Compliance:** privacy policy for server data, terms of service, account deletion flow (Play requirement), age gating.
3. **Growth:** deep links (`https://instaclone.../post/<id>`), share intents, invite flow.
4. **Monetisation (later):** none in v2; keep the app free and privacy-first.

## 5. Unit economics (v2 sketch)
| Line | Monthly at 1k DAU | Monthly at 50k DAU |
| --- | --- | --- |
| Media storage + CDN | ~$15 | ~$450 |
| API + DB | ~$25 | ~$400 |
| Push (FCM) | $0 | $0 |
| Play Console (yearly) | $25/yr | $25/yr |
Total under $100/month until real traction; v1 costs $0.

## 6. Risks & mitigations
| Risk | Mitigation |
| --- | --- |
| Keystore loss blocks updates | Back up + Play App Signing |
| Server work delays v2 | Repository façade + no server assumptions in UI; ship signed local release first |
| Trademark naming issue with "InstaClone" | Internal/portfolio use for v1; rename before any public store listing (brand kit is token-driven — one CSS/strings change) |
| Play review rejection (login wall) | Demo account button exposed; Data Safety says no data collected |
| Large APK size (bundled media/fonts ≈ 10MB + WebView shell) | Acceptable for v1; v2 can stream media instead of bundling |
