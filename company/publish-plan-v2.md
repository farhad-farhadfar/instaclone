# Publish Plan — InstaClone v2 (after local v1 is solid)

**Owner:** Nadia (Founder Advisor) · **Record folder:** `company/` · **Companion:** `_bmad-output/planning-artifacts/release-plan.md`

v1 ships as a local-first debug APK (`InstaClone-1.0.0-debug.apk`) and this GitHub repository. Nothing below blocks v1; this is the checklist that turns v1 into a Play Store release without a rewrite.

## 1. Signing (Stage A)

1. Create an upload keystore once and back it up somewhere safe (never commit it):
   ```bash
   keytool -genkeypair -v -keystore instaclone-upload.jks -alias upload \
     -keyalg RSA -keysize 4096 -validity 10000
   ```
2. Add a `release` signing config in `android/app/build.gradle` that reads the four values from environment variables or `~/.gradle/gradle.properties` (kept out of git):
   ```gradle
   release {
       if (project.hasProperty('INSTACLONE_STORE_FILE')) {
           storeFile file(project.property('INSTACLONE_STORE_FILE'))
           storePassword project.property('INSTACLONE_STORE_PASSWORD')
           keyAlias project.property('INSTACLONE_KEY_ALIAS')
           keyPassword project.property('INSTACLONE_KEY_PASSWORD')
       }
   }
   ```
3. Build the bundle: `./gradlew bundleRelease` → `android/app/build/outputs/bundle/release/app-release.aab`.
4. Capacitor 9 already enables R8 (`minifyEnabled true`) for release; install the release APK on a device once and walk the 10 golden paths.
5. Enroll in **Play App Signing** on first upload.

## 2. Play Console listing (Stage B)

| Item | Source |
| --- | --- |
| App name | **InstaClone** (rename before listing if trademark-sensitive; strings live in `android/app/src/main/res/values/strings.xml`, `capacitor.config.ts`, the wordmark and `creative/voice-bible.md`) |
| Short description | "Your moments, on your device. Stories, reels and DMs that work offline." |
| Full description | Built from `creative/voice-bible.md` (tone: warm, concise, privacy-first) |
| Icon | 512×512 (replace the Capacitor launcher icons before submitting) |
| Feature graphic | 1024×500 |
| Phone screenshots | 4–8 from `docs/screenshots/` (Home, Stories, Reels, Explore, Create, Chat, Profile, Settings) at 1080×1920+ |
| Category | Social |
| Content rating | Social / communication, 18+ |
| Data safety | **No data collected, no data shared** until a sync backend exists (v1 stores everything on device) |
| Privacy policy | Static page (GitHub Pages) stating: local-only storage, camera used for capture only, no analytics, no accounts server |
| App access | "No login needed": reviewers tap **"I already have an account" → first demo avatar (@sara.rahimi)** |

## 3. Testing tracks (Stage C)

1. **Internal testing** — 5–10 testers, 3 days: crashes, ANRs, reel decode, camera permission, hardware back.
2. **Closed testing** on a low/mid-range Android device (Android 8–17): check camera capture, video pick from chooser, splash/status-bar, keyboard insets, storage after 20+ uploads, dark/light theme.
3. **Pre-launch report**: fix accessibility, contrast and API warnings it flags.

## 4. Staged production rollout (Stage D)

10% → 50% → 100% over one week. Keep an eye on user-perceived crash rate and ANR rate. Play's bad-behaviour thresholds for new apps are roughly ~1.09% crash and ~0.47% ANR; stay well below.

## 5. v2 product additions that publishing unlocks

1. **Accounts + sync backend** behind `src/lib/` + `src/store/selectors.ts` (the UI never assumes local-only): email/OAuth sign-in, server media storage, real-time likes/comments/follows, push via FCM, password reset, report/block/moderation, account deletion (Play requirement).
2. **Compliance**: privacy policy + terms for server data, data-deletion flow, age gating, data-safety form updated to what the backend collects.
3. **Growth**: deep links (`https://…/post/<id>`), share intents, invite flow, story/reel share sheets using the native share sheet.
4. **Monetisation**: none in v2 — stay free and privacy-first; revisit later.

## 6. Unit economics (v2 sketch)

| Line | Monthly at 1k DAU | Monthly at 50k DAU |
| --- | --- | --- |
| Media storage + CDN | ~$15 | ~$450 |
| API + DB | ~$25 | ~$400 |
| Push (FCM) | $0 | $0 |
| Play Console | $25 / year | $25 / year |

Under $100/month until real traction; v1 costs $0.

## 7. Risks & mitigations

| Risk | Mitigation |
| --- | --- |
| Keystore loss blocks updates | Back up + Play App Signing |
| Server work delays v2 | Repository façade + selectors isolate the store; ship signed local releases while backend is built |
| Trademark naming ("InstaClone") | Internal/portfolio use for v1; rename before a public store listing (tokens + strings are centralised) |
| Play review rejection over a login wall | Demo-account button exposed on Login; data safety says no data collected |
| Large APK (bundled media + fonts ≈ 10 MB assets) | Acceptable for v1; v2 can stream media instead of bundling |
