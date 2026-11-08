# Backlog — not to be implemented without an explicit request

Recorded on 2026-11-06 by the product owner. No decision of the current phases may make these harder than necessary.

## Closing / production

1. **Definitive question bank**: integrate the real (validated) bank, replace the invented development questions.
2. **Translations**: the web application (navigation, sections, explanations, How to play, system messages, Profile…); later the questions, when the translated bank exists.
3. **Project design and accessibility guide**: integrate it when the consortium delivers it (typography, colours, components, iconography, accessibility requirements). Do not invent a definitive guide before.
4. **Review with the communication and design partners**: incorporate their feedback when it arrives; no full redesign round before.
5. **GDPR / data protection / accounts** (very important, before production): which data, purpose, legal basis, retention, storage location, who can access, minors' data, privacy notice, consent where needed, explicit acceptance at account creation (a checkbox; the account cannot be created without the mandatory conditions), later data management, erasure / export. No legal texts invented now.
6. **Daily Challenge**: a different challenge each day (e.g. 5 correct answers in a Quiz, win a Multiplayer game, 3 correct Climate Justice answers), with rewards.
7. **Rewards / avatars**: avatar system, cosmetic rewards (profile photo frames, accessories, details) for Daily Challenges and other achievements.
8. **Board Trivia**: a possible classic board Trivia; the current mode could become "Trivia Express". No renaming now.
9. **Production**: final preparation (real bank, accounts, GDPR, translations, accessibility, QA, deployment).
10. **PWA / offline / cache**: cache strategy, offline where it makes sense, service worker, assets, version updates, behaviour without a connection.
11. **Performance**: bundle review, chunks above 500 kB reported by the build, the 3D die bundle, lazy loading.
12. **Final multiplayer review**: synchronisation, states, reconnection, devices, results, accessibility, UX.

## Tasks noted during the Profile / history phase

- **Development data cleanup** — a separate, explicit task, done only when the definitive bank is installed: delete the development game history and old results, delete invented / test questions, keep only the necessary structure, start the history from zero with real questions. Not mixed with any other change.
- **First access screen** (Continue as Guest / Sign in / Create an account) — with the accounts phase and its GDPR consent. Guest = the local profile of the browser/device; no IP identification.
- **Local data in Settings / Privacy** — offer "Clear games on this device" there if needed (the capability exists and keeps the nickname).
- **Recent games with accounts** — history stored by the account (across devices), guest/account sync, migration of the local history when an account is created.
- **Trivia result review** — converge it onto the shared Questions and answers component (GameReview) when the Trivia result is next revised.
