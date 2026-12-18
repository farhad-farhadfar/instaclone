# S03 — Auth: onboarding, login, signup, demo account, multi-account

**Agent:** John (PM) → Amelia (dev) · **Requirements:** F01, F02 · **Experience:** golden path 1 & 10

## Acceptance criteria
- [ ] First launch (no session) shows Onboarding: wordmark + aurora, headline, feature bullets, "Create your account" (aurora), "I already have an account", and local/offline note.
- [ ] "Try a demo account" on Login logs into the seeded `@sara.rahimi` in one tap; demo accounts are listed as tappable avatars.
- [ ] Signup: name, username, password, optional avatar (gradient presets or upload). Inline errors: required fields, username regex, username taken (with suggestion), password < 6.
- [ ] Login: username + password; wrong credentials show inline error; password hashing matches signup.
- [ ] Logout clears the current session only, returns to Login, keeps data.
- [ ] Account switcher sheet (from Messages header or Settings) lists local accounts, switches instantly, offers "Add account" (Signup) and "Log out".
- [ ] Full keyboard support + autofocus on first field; no console errors.
