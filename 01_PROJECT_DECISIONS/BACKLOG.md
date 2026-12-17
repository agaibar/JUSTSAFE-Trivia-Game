# Backlog — not to be implemented without an explicit request

Recorded on 2026-11-06 by the product owner. No decision of the current phases may make these harder than necessary.

## Closing / production

1. **Definitive question bank**: integrate the real (validated) bank, replace the invented development questions.
2. **Translations**: the web application (navigation, sections, explanations, How to play, system messages, Profile…); later the questions, when the translated bank exists. *Groundwork done, nothing translated yet (2026-11-10): interface wording gathered in the text modules, `src/i18n/`, three separate layers — TECHNICAL_PREPARATION_2026-11.md §3.*
3. **Project design and accessibility guide**: integrate it when the consortium delivers it (typography, colours, components, iconography, accessibility requirements). Do not invent a definitive guide before.
4. **Review with the communication and design partners**: incorporate their feedback when it arrives; no full redesign round before.
5. **GDPR / data protection / accounts** (very important, before production; *requirements for minors, educational use, usage evaluation (aggregated / pseudonymous) and the future data model recorded 2026-11-19: MVP_DECISIONS §17, notice version `mvp-draft-2026-11-19`*; a required Privacy Notice box at account creation since 2026-11-09; **MVP draft notice since 2026-11-17**, version `mvp-draft-2026-11`, MVP_DECISIONS §16 — still to decide with Ibercivis: legal basis, retention periods (rooms included: finished rooms are never purged yet), contact details, minors and consent, whether the photo / country / birth year are needed (hidden now), data export, and whether those who acknowledged an earlier version must see the definitive notice again): information given when an account is created, which data, purpose, legal basis, retention (how long), storage location, who can access, transfer / use of the data by others, minors' data, privacy notice, consent where needed, explicit acceptance at account creation (a checkbox; the account cannot be created without the mandatory conditions), later data management, erasure / export. No legal texts invented now.
6. **Daily Challenge**: a different challenge each day (e.g. 5 correct answers in a Quiz, win a Multiplayer game, 3 correct Climate Justice answers), with rewards.
7. **Rewards / avatars**: avatar system, cosmetic rewards (profile photo frames, accessories, details) for Daily Challenges and other achievements.
8. **Board Trivia**: a possible classic board Trivia; the current mode could become "Trivia Express". No renaming now.
9. **Production**: final preparation (real bank, accounts, GDPR, translations, accessibility, QA, deployment).
10. **PWA / offline / cache**: cache strategy, offline where it makes sense, service worker, assets, version updates, behaviour without a connection. *Implemented and validated (real offline play) 2026-11-10 (TECHNICAL_PREPARATION_2026-11.md §1); pending: installation over HTTPS on pilot devices, definitive icons, deployment headers.*
11. **Performance**: bundle review, chunks above 500 kB reported by the build, the 3D die bundle, lazy loading.
12. **Final multiplayer review**: synchronisation, states, reconnection, devices, results, accessibility, UX. *Facilitator inventory and PostgreSQL / Redis recommendation: TECHNICAL_PREPARATION_2026-11.md §8–9.*

## Tasks noted during the Profile / history phase

- **Games on several devices in the account history** — the server writes no `GameRecord` for a finished room (Trivia C2 nor Quiz C5); it needs a `multi_device` play mode (model, constraint, statistics). Devices keep their own local record meanwhile.
- **Development data cleanup** — a separate, explicit task, done only when the definitive bank is installed: delete the development game history and old results, delete invented / test questions, keep only the necessary structure, start the history from zero with real questions. Not mixed with any other change.
- **First access screen** (Continue as Guest / Sign in / Create an account) — with the accounts phase and its GDPR consent. Guest = the local profile of the browser/device; no IP identification.
- **Local data in Settings / Privacy** — offer "Clear games on this device" there if needed (the capability exists and keeps the nickname).
- **Recent games with accounts** — history stored by the account (across devices), guest/account sync, migration of the local history when an account is created.
- **Trivia result review** — converge it onto the shared Questions and answers component (GameReview) when the Trivia result is next revised.

## Noted after the gameplay block (2026-11-08)

- **Background music / ambient sound** — a future sound design decision, mainly for the board Trivia ("Trivia Classic"); none now. The current game sounds are short generated cues (Web Audio), replaceable by recorded files later without touching the screens.
- **Browser compatibility** — test and fix on Chrome Android, Samsung Internet, Safari / iOS and Firefox (the development tests run on desktop Chrome).
- **Screen Wake Lock on HTTPS / production** — it cannot work on the plain-HTTP local network; verify it on phones once the app is served over HTTPS. *Reviewed 2026-11-10, unchanged; test matrix in TECHNICAL_PREPARATION_2026-11.md §7.*
- **Final accessibility review** — the whole app, with the project guide when it arrives.
- **Final voice + timer review** — reading aloud with the time per question (30 s is short for the longest questions at the slowest voice: MVP_DECISIONS §11) and the automatic continue, with the real bank. *Analysis and proposal (a shared reading allowance) and `npm run reading-report`: TECHNICAL_PREPARATION_2026-11.md §4–5.*

## Noted with the provisional bank of 721 questions (2026-12-17)

- **Bank fit, configurations not measured** — Large text on phones, small phones (360 × 740), desktop, and some four-player states (three answers on phones; four-answer learning states sideways at Extra Large): `scripts/check_bank_fit.mjs` one configuration at a time (the parallel runs exhausted the computer's memory). MVP_DECISIONS §21.
- **Editorial review of the bank** — with the partners: the 49 tagged rows, JS-0001's note against its marked answer, the duplicate JS-0121 / JS-0178, JS-0023 / JS-0247; then the definitive bank and its licence (README: not decided).
