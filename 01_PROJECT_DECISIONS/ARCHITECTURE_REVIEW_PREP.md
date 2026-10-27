# Architecture Review — Preparation (2026-10-27)

For the architecture review (Antigravity) after the accounts, persistence and email phase.
**Architecture only: no interface redesign.** Each section is self-contained, so the review
can take one topic at a time. Format: what exists, where, and what is worth reviewing.

Sources: backend/README.md (backend detail), docs/04_TECHNICAL_DESIGN.md §3,
MVP_DECISIONS.md §9, UX_NAVIGATION_ACCESSIBILITY_DECISIONS.md.

---

## 1. Frontend / backend separation

- Exists: `justsafe-trivia-app/` (React, TypeScript, Vite PWA) and `backend/` (Django REST Framework) at the repository root, separate tooling. The game runs entirely in the browser; the backend is optional (identity, saved games, statistics). One client module knows the API (`src/services/apiClient.ts`); same-origin through the Vite proxy in development.
- Review: the contract between them is documented by hand (README tables) — is an OpenAPI schema worth it now or at Multiple Devices? The proxy keeps the browser Host (needed for CSRF); confirm the production equivalent (reverse proxy) before deployment.

## 2. Django structure

- Exists: project `config/`; apps `api/` (health), `accounts/` (user, profile, photos, auth, emails, tokens), `games/` (saved games, statistics). Rules in `services.py`; views only translate HTTP; serializers validate shapes.
- Review: `accounts/views.py` holds many endpoints — split when Multiple Devices adds more? Emails are sent from a thread (`accounts/emails.py`); in production a task queue may be preferable.

## 3. Data model

- Exists: `User` (email login, `email_verified`) 1:1 `Profile`; `User` 1:N `GameRecord` 1:N `GameCategoryResult` (answered, correct). Wins, Kit pieces and totals are derived. Database constraints for counts, modes, players, one save per `client_game_id`.
- Review: a Trivia win is derived from "every category of the game is complete" — this relies on the frontend sending every category (documented contract, tested on both sides). Category ids are free slugs (content lives in the frontend): acceptable, or validate against a shared list? The country list exists on both sides (kept equal by hand; both have 249 codes).

## 4. Authentication and sessions

- Exists: Django session cookie (HttpOnly, SameSite=Lax, Secure when debug is off) + CSRF on every change, including public endpoints (login CSRF). No JWT. Passwords: Django hashing and validators. Email verification and password reset on Django's token generator; links in the URL fragment.
- Review: session lifetime (Django default, 2 weeks); "remember me" not offered. Registration says "This email is already registered." and offers Sign in / Forgot your password? — a conscious MVP decision for usability (product owner) that reveals whether an address is registered; confirm it, or propose a sign-up flow that hides it (it would conflict with signing in at once while unverified).

## 5. Security

- Exists: secret key guard (debug off requires a key); throttling (auth 10/min, email 5/h, one reset email per address per 10 min); no enumeration through password reset; photos re-encoded without metadata, random names; no personal data in emails; nothing secret in the repository (`.env*`, SQLite, media, sent emails ignored).
- Review: rate-limit counters live in each process's memory (shared cache needed for several processes); photos are public by unguessable URL; client-reported game results are trusted (fine without rankings). The personal-data review (legal basis, privacy notice, retention, minors) is required before a real pilot.

## 6. Game persistence

- Exists: only finished games, sent once in the background by the frontend (`src/account/useGameSaving.ts`, `src/services/finishedGame.ts`) for the account that started the game; one automatic retry, then a discreet notice; Player 1 is the account holder; other players' names never stored.
- Review: no offline queue (a failed save is lost if the player dismisses it) — is that acceptable for the pilot?

## 7. Statistics

- Exists: derived on request from the saved games (`games/services.py`), absolute counts only, never negative.
- Review: query cost is fine at MVP scale; caching or materialised figures only if it ever matters.

## 8. Guest vs authenticated

- Exists: a guest is not an account and sends nothing; the session is only checked on a device where someone signed in before, or when Sign in is opened. Accounts unavailable → the game is unchanged.
- Review: "Create an account to save your progress" for a finished guest game is prepared (same request body) but not built.

## 9. Preparation for PostgreSQL

- Exists: standard Django fields and migrations; constraints expressed in the ORM; no SQLite-specific SQL; emails stored lower-case.
- Review: run the test suite against PostgreSQL once before switching; choose a settings mechanism for the database URL.

## 10. Preparation for deployment

- Exists: settings from environment variables; debug-off guard; secure cookies follow debug; media through Django's storage API (an object storage later changes settings only).
- Not done: hosting, domain, HTTPS, static/media serving, email provider, production database, monitoring. The frontend build and the API should share one origin (reverse proxy) to keep the cookie and CSRF model.

## 11. Extensibility for languages

- Exists: account texts in one frontend module (`src/account/accountText.ts`); email sentences in one backend module marked for `gettext`; game texts in per-feature text modules (`quizText.ts`, `triviaText.ts`, …); content (questions) in JSON per category.
- Review: choose the i18n approach (library, message format, where the person's language is stored: device preference vs profile) before translations start; English, Greek, Slovak at least.

## 12. Accessibility

- Exists: WCAG 2.2 AA as the criterion; device preferences (text size, contrast, reading aloud, voice speed) separate from game and account state; account forms with labels, hints and errors linked, focus management, polite announcements.
- Review: no automated component or accessibility tests (no Testing Library / axe in the project) — worth adding before the visual redesign?

## 13. Frontend maintainability

- Known debt: `App.tsx` coordinates many flows (Quiz, Trivia, menus, accounts) and is large; `QuizSetupView` also sets up Trivia (name no longer fits); an older single-category flow (`useGameSession`, `gameEngine`, `ResultView`) is unreachable but still in the code; one lint warning in the generated `ui/button.tsx`.
- Review: a small navigation/state layer before the redesign? Remove the unreachable flow.

## 14. Preparation for Multiple Devices

- Exists: game rules are pure and serialisable (`src/core`, sessions are plain data), so a server can hold a game and the same rules can run there or be ported; players on a device are not accounts; saved games are separate from any future live game.
- To decide in that block: where the authoritative game state and randomness live (server); a room / join-code model and player identities on each device (guests included); synchronisation (polling first, or WebSockets with an added dependency); how a finished multi-device game becomes saved games for each signed-in participant. Must run for free on a local network (computer as server, phones on the same Wi-Fi).

## 15. Technical debt before the visual redesign

- Unreachable legacy flow (13); `App.tsx` size (13); no component tests (12); in-memory rate limits (5); emails sent from a thread (2); the country list on two sides (3); registration enumeration trade-off (4); React development double session check at start-up on a device with a previous sign-in (development only).
