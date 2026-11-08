JUSTSAFE Trivia Game
MVP_DECISIONS.md

Location: 01_PROJECT_DECISIONS/
Document purpose: Freeze remaining MVP implementation decisions before development begins.

Version: 1.0
Status: Approved MVP Decision Baseline

1. Purpose of this document

This document records the final product and implementation decisions that complete the MVP definition phase.

The purpose is to ensure that development starts from a stable foundation, avoiding unnecessary scope expansion and maintaining alignment between:

product vision;
gameplay experience;
technical implementation;
development roadmap.

These decisions are considered the reference baseline for MVP development.

2. Scoring Model Decision
Decision

The MVP will not use a traditional numerical score as the main gameplay mechanic.

The primary progression mechanism will be the Resilience Kit advancement system.

Rationale

The purpose of JUSTSAFE Trivia Game is not to create a competitive quiz platform.

The game should prioritise:

climate learning;
understanding;
resilience awareness;
positive progression.

A traditional score-based system could shift the focus towards competition rather than learning.

MVP Scoring Approach

The MVP will use:

Resilience Progression

Correct answers contribute to the player's Resilience Kit progress.

Progress is represented through:

category advancement;
unlocked resilience elements;
completion achievements.
Correct Answer Rewards

When a player answers correctly:

The answer is validated.
Educational feedback is provided.
Resilience progress increases.
New resilience elements may be unlocked.
Incorrect Answers

Incorrect answers:

provide educational feedback;
do not unlock new resilience elements;
allow the player to continue learning.

The experience should remain supportive rather than punitive.

Future Possibilities

Future versions may introduce additional scoring mechanisms if required, such as:

personal statistics;
learning history;
achievement systems.

These are outside MVP scope.

3. Facilitator Mode MVP Decision
Decision

Facilitator Mode is included in the MVP, but its scope is intentionally limited.

The MVP will support guided educational sessions without introducing complex management features.

Included MVP Features

Facilitator Mode will include:

Category selection

The facilitator can select the climate topic or resilience area.

Difficulty selection

The facilitator can choose:

Basic;
Challenge.
Question presentation

The application displays questions in a format suitable for:

classrooms;
workshops;
community sessions;
shared screens.
Answer reveal

The facilitator can reveal the correct answer after discussion.

Educational explanation

After revealing the answer, the game provides:

explanation;
educational context;
resilience connection.
Excluded from MVP

The following features are postponed:

facilitator accounts;
participant registration;
participant management;
dashboards;
session analytics;
advanced classroom controls;
collaborative scoring.
Future Facilitator Enhancements

Possible future developments:

saved facilitator sessions;
reusable activity templates;
classroom analytics;
learning reports;
LMS integration.
4. MVP Implementation Strategy Decision
Decision

Development will follow a vertical slice approach.

The first implementation goal is not to build all features independently, but to validate the complete gameplay experience.

Vertical Slice Definition

The first playable version must demonstrate the complete loop:

Question
    ↓
Feedback
    ↓
Resilience Progress
    ↓
Unlock
    ↓
Result
Initial Scope

The first implementation slice will include:

One category

Development begins with a single climate category.

The selected category should provide enough content diversity to validate:

question interaction;
feedback;
progression;
resilience unlocking.
Small validated question set

The initial version will use:

a limited number of validated questions;
representative content;
correct metadata structure.

The objective is not repository completeness.

Complete gameplay loop

The first slice must demonstrate:

question display;
answer selection;
answer validation;
educational feedback;
Resilience Kit progression;
unlocking logic;
final result experience.
Expansion Strategy

After successful validation of the vertical slice:

Phase 1

Expand content:

additional questions;
additional resilience elements.
Phase 2

Expand gameplay:

all four categories;
both difficulty levels;
all MVP game modes.
Phase 3

Prepare pilot-ready version:

complete validated repository subset;
Demo 4 adaptation;
PWA deployment.
5. Implementation Principles Frozen by this Document

Development must follow these principles:

Prioritise gameplay validation

The first objective is proving that the serious game experience works.

Avoid unnecessary complexity

The MVP will not introduce:

multiplayer;
rankings;
backend services;
user accounts;
advanced analytics.
Preserve future extensibility

The MVP architecture should continue allowing:

600+ questions;
backend integration;
user accounts;
LMS integration.

However, these remain outside the first implementation scope.

6. Final MVP Definition

The JUSTSAFE Trivia Game MVP will be:

An accessible Progressive Web serious game where users learn about climate resilience through validated questions, receive educational feedback, and progressively build their Resilience Kit.

The MVP success criterion is not achieving the largest feature set.

The MVP succeeds when it demonstrates a complete, engaging and educational gameplay loop that can later expand into the full JUSTSAFE Trivia Game platform.

# 7. Development Workflow Decision

Development will be performed incrementally with AI-assisted programming tools.

The workflow will follow:

1. Analyse before implementing.
2. Create small functional increments.
3. Validate every milestone.
4. Avoid large untested code generation.
5. Maintain documentation and code consistency.

Claude Code will be used for implementation assistance, while project documentation remains the source of truth.

# 8. PWA Implementation Approach — Project Officer Clarification (addendum, 2026-10-07)

Context

The Grant Agreement (Annex 1, Task 5.1) describes the app as developed "for Android and iOS systems". The MVP is implemented as a Progressive Web App (see §4).

Clarification received

Through the project coordinator, the Project Officer stated that the PWA approach is not a significant change to Annex 1 and only needs to be included as a deviation in the next periodic report. The coordinator also asked to consider whether JUSTSAFE partners involved need to be informed about the PWA development.

Decision

- The PWA is confirmed as the primary implementation target; it is no longer an open decision.
- The deviation will be reported in the next periodic report (outside the scope of this repository).
- The architecture stays packageable for Android/iOS distribution if the consortium later requires it; no native or app-store infrastructure is added now.
- PWA technical completeness (web app manifest and icons, installability, offline behaviour / service worker) is not yet implemented; it is a later technical task, to be addressed before the final technical review and tested on pilot devices.
- Partner communication is handled by the IBER project lead; development decisions with an impact on partners (e.g. UNIZA, UAEGEAN, Demo 4 pilots, co-designed content, deployment/testing) are flagged to the project lead.

Status: Confirmed.


# 9. Backend Direction — Provisional, Not Implemented (2026-10-27)

Context

The MVP has no backend (see the exclusions in CLAUDE.md and §2). Future features need one: guest players and players with an account (email), progress, achievements, activity, each player's Resilience Kit, saved games and, later, Multiple Devices play. A Supabase account was created to explore options. After discussion with Fran (IBER), the provisional direction is a separate Django backend.

Decision (provisional)

- Architecture: the current frontend (React, TypeScript, Vite, PWA) stays a separate application and talks to a **Django REST Framework** API. Django owns the API and persistence; the frontend owns the interface and keeps running the game rules locally (src/core), which are pure and serialisable so they can later also run on the server.
- Database: **SQLite3 at first, only as a local test database** for development. It is not the shared or final infrastructure and must not be treated as such (no shared data, no pilot data, no deployment on it).
- Later: **PostgreSQL** for any shared, deployed or pilot environment.
- Supabase is **not** part of the agreed architecture. The account remains a possible alternative to evaluate later; nothing is integrated.
- Scope the backend will need to support (to design later): guest users, users with an account/email, progress, achievements, activity, Resilience Kit, games; then the rooms and synchronisation of Multiple Devices.
- Personal data / GDPR (accounts, schools, older adults) must be reviewed with the project lead before any account or data collection is implemented.

Not now

- No backend, models, endpoints, authentication or persistence of users is implemented yet. The current work finishes and reviews Trivia first; the backend is the next development block after that review.
- Accessibility preferences remain device preferences (local storage), separate from game state; whether they also sync to an account is decided with the backend.

Confirmed direction (2026-10-27, after a further conversation with Fran)

- Frontend: the current application. Backend: Django REST Framework. Database for development and tests: SQLite3. Later database: PostgreSQL.
- Order: the backend is the **next phase**, started only once the frontend and the game loop are closed enough (Trivia and Quiz reviewed and committed). Nothing of it is built before.
- Keep the frontend decoupled from it meanwhile: game rules stay pure in src/core (no React, no storage, no network); content is loaded through one module (src/services/contentService.ts, reading src/content); interface components receive data and callbacks only; device preferences stay in their own layer. The future API is then added behind those seams (content loading, saving a finished game, a player's progress) without rewriting the game.

Status: Direction confirmed; implementation pending (next phase).

Foundation (2026-10-27, approved — commit df8c8e1)

- `backend/` at the repository root, beside `justsafe-trivia-app/`: separate tooling (Python/pip vs npm/Vite) and separate deployment later. Django 5.2 LTS + Django REST Framework 3.16, SQLite file `backend/db.sqlite3` (git-ignored).
- Only `GET /api/health/`; no models of our own, no authentication. The frontend has an API client and a health check that nothing in the game uses yet; the game works with the backend stopped.
- Next: accounts + minimal persistence, then an architectural review before the visual/game-feel redesign.

Accounts and saved games — phase A, backend (2026-10-27, approved)

- Decided with the product owner: email accounts (custom `accounts.User`, email as login, no username or names) with an optional Profile (display name, photo, country, birth year — never a full date of birth); session authentication + CSRF, no JWT; guests are not accounts (nothing is created or stored for them; they play as before); only finished games are saved; the account holder of a One Device game is Player 1 (name prefilled from the profile, still editable in the set-up); other players' names are never stored; statistics are derived from the saved games, absolute counts only (no percentages).
- Data: `GameRecord` (type, mode, player count, difficulty, parts per piece, date) and `GameCategoryResult` (per category: answered, correct), with non-negative counts and `correct <= answered` enforced in the database. Kit pieces, wins, totals and statistics are derived.
- Deletion: deleting a User cascades to its Profile (and photo file), GameRecords and GameCategoryResults; `DELETE /api/account/` exists (password required). Details: backend/README.md.
- Development and testing only, with fictitious data. **Before accounts are used in a real pilot**, review with the project lead: legal basis and consent where needed; information to users (privacy notice); data retention; rights of access and erasure; the processing of minors' data (JUSTSAFE may be used with students and other vulnerable groups; in Spain, under 14 requires parental consent); the procedure to delete an account and its data, available to users.
- Next: phase B (frontend: account state, sign-in / create account, profile, saving finished games, statistics), reviewed separately.

Accounts in the frontend — phase B (2026-10-27, approved after visual review)

- Account state (checking, unavailable, guest, signed in), Sign in / Create account, Profile (photo, display name, country, birth year, statistics, recent games, sign out, delete account), saving finished games in the background to the account that started them. A guest sends nothing to the backend; with the backend stopped the game is unchanged.

Email verification and password reset (2026-10-27, pending review)

- Verification: a new account is unverified and receives a verification email; its link verifies it; it can be sent again. **Unverified accounts are not blocked** (product owner): they sign in, play, save games and edit the profile; the interface says the email is not verified and offers to resend.
- Password reset: "Forgot your password?" always answers "If an account exists for this email, we have sent you a password reset link."; the link leads to a new password, then sign-in. A reset also verifies the email.
- Django's token mechanism only (no token table); links expire (24 h by default) and work once; tokens travel in the URL fragment. Limits on email-sending requests and one reset email per address per 10 minutes.
- Email delivery configured only through environment variables: console (default), files, or SMTP (a free local catcher such as Mailpit, or a real inbox). The production provider is not chosen.
- Languages: emails and account texts are English and kept each in one place (backend/accounts/emails.py, marked for translation; frontend src/account/accountText.ts) so they can be localised with the interface (English, Greek, Slovak at least). No i18n is implemented yet.
- Registration with an email that already has an account (product owner, conscious MVP decision for usability; to be reviewed in the architecture review): it says "This email is already registered." and offers Sign in and Forgot your password?. This reveals whether an address is registered; password reset still never does.
- Local development email: Mailpit (free, local mail catcher; not a project dependency) receives Django's SMTP on 127.0.0.1:1025 and shows the emails at http://localhost:8025. The application only knows the SMTP settings (environment variables), so a real provider replaces Mailpit without code changes. Instructions: backend/README.md "Emails".

Implemented now vs future (2026-10-27)

- Implemented (development and testing, fictitious data): React/Vite PWA frontend; Django REST Framework backend; SQLite; guest play (no backend needed); email accounts; session authentication with CSRF; profile (display name, profile photo, country, birth year); saved finished games; statistics and recent games; account deletion; email verification; password reset; email configuration through environment variables, with Mailpit as the local development inbox; the unverified-account policy; confirmed sign-out.
- Future / production (not done): PostgreSQL; production settings and security hardening (HTTPS, secure cookies on, hosts, CORS if needed); rate limiting with a shared store across processes; the final email provider (production SMTP, sending domain with SPF/DKIM/DMARC, a task queue for sending); definitive storage for profile images (object storage instead of the local media folder); deployment, domain and HTTPS; the personal-data review before any real pilot; full internationalisation; Multiple Devices play (rooms, QR or join codes, synchronisation between devices).

Next large block: Multiple Devices (after the architecture review)

- Goal: a host creates a game; a code / QR is shown; other devices join and identify themselves; the game lives in the backend; devices read and update its state; each player sees their turn; the host starts the game; everything stays in sync.
- Must be testable for free on a local network: the computer as server, phones on the same Wi-Fi, no domain, hosting or paid service. That block will add instructions and scripts to serve the frontend and backend on the LAN (Vite and Django listening on the network, allowed hosts and trusted origins for the computer's LAN address).
- Not started. Preparation already in place: the game rules are pure and serialisable (src/core), so the same rules can run for a game stored on the server; saved games (GameRecord) are separate from a future live game/room model; players on a device are not accounts.

Order agreed: email (this step) → functional review → commit → architecture review (Antigravity, architecture only) → architectural fixes → Multiple Devices → the large visual / game-feel iteration.

Multiplayer (Multiple Devices) — phase C (2026-10-27)

- Design agreed: 01_PROJECT_DECISIONS/MULTIPLAYER_TECHNICAL_DESIGN.md (decisions D1–D15), informed by ANTIGRAVITY_ARCHITECTURE_AUDIT.md (Antigravity reviews only; it never changes the repository). Server-authoritative rules in Python; database as the source of truth; Channels + WebSockets; Redis only as the channel layer when needed; questions may repeat during phase C (the no-repetition rule comes with the complete bank).
- C0 (foundation) implemented and validated (automated checks, and a real phone on the same Wi-Fi: app, API and WebSocket all OK — MULTIPLAYER_TECHNICAL_DESIGN.md §14.1): ASGI/Daphne, WebSocket health, in-memory channel layer, `/ws` proxy, local-network script and docs, shared rule scenarios (TypeScript and Python). The single-device game still needs no backend and opens no WebSocket. Committed (682dd07).
- C1 (rooms, lobby, QR, joining) implemented, pending review and the manual LAN test: rooms for guests and accounts, live lobby over WebSockets, join by code / link / QR (the link comes from DJANGO_FRONTEND_URL), start only when every seat is held, 30 s lobby grace, host leaving closes the room, 10 minutes with the host alone closes it, duplicate names labelled (A), (B)… (MULTIPLAYER_TECHNICAL_DESIGN.md §14.2–§14.3).
# 10. Local Profile, Recent games and Questions & answers (2026-11-05/06, pending review)

Context

Players must have a Profile without an account, see their recent games and review each game's questions and answers, also right after a Quiz. No backend, account or database is added for it. Decisions taken with the product owner on 2026-11-06 after a manual test of the first version.

Decisions (implemented, not committed)

- **Guest = the profile of this browser/device** (`src/history/localProfile.ts`): one local-storage entry, `justsafe.profile` (versioned, validated on reading; a damaged game is dropped on its own; blocked storage keeps it for the visit only). It holds the nickname, simple totals (same shape as an account's statistics, so `StatisticsCards` is reused) and the **10 most recent finished games**. It is restored automatically on every visit. No IP or device identification, no guest/account sync, no history migration when an account is created (later phase).
- **Nickname**: one source of truth (the store). It is shown on Home ("Playing as a guest · Rixitos") and suggested as Player 1 / "Your name" in the One device, Create room and Join room set-ups. Signed in, the account's display name wins.
- **GameRecord** (`src/types/gameRecord.ts`, version 1): every question copied as played (prompt, options, correct option, player, chosen option or a time out, correct or not, the "Remember" takeaway), so a record stays readable when the bank is replaced or translated. Results (score, Kit pieces, won) are derived. Built by pure functions (`src/history/gameRecord.ts`): `triviaRecord`, `quizRecord`, `roomRecord`.
- Recorded: every **finished** game (abandoned games are not). Single Player and One device (every player's questions; the result and totals are Player 1's). **Multiple devices Trivia**: recorded by each playing device (holder = that player; the id comes from the room code, so a reload does not record it twice); the facilitator's device does not record it.
- **One Recent games**: the Profile shows a single "Recent games" section (the latest game, with "Questions and answers") and "View last 10 games" (the 10 kept, in place of the page). It always uses local history, with or without an account; the account keeps its own statistics (the account's server list of games is no longer shown). Cards use the set-up's Trivia / Quiz marks.
- **Guest and account histories are separate** on the same browser (PO, 2026-11-06): the guest's profile (`justsafe.profile`: nickname, totals, games) and each signed-in account's own local profile (`justsafe.profile.account.<key>`, the key a short hash of the account's email — the account's identifier in the frontend — so the address is not written into storage). Signing in shows only that account's games on this device; signing out shows the guest's again; signing in again restores the account's. No copy, merge or migration between them, no sync across devices (backlog).
- **One review model** (`src/history/gameReview.ts`, `reviewOf`: Player → Category → Questions) and one category panel (`CategoryQuestions` in `src/components/review/GameReview.tsx`) for the Profile and the **Quiz result**. Profile: Single Player → category accordions; several players → player accordions, then categories. Quiz result: the "Results by category" cards themselves are the accordions (same colour, icon and score; the questions open inside the card; no second list of categories); on One device each player's section holds their cards. All closed at first (real buttons with aria-expanded / aria-controls inside headings; panels rendered only while open), and **only one item open per level** (PO, 2026-11-06): one player, and one category inside it; opening another closes the open one, so four players never make a long page. On the Quiz result a short hint says the cards open ("Open a category to see your questions and answers." / "Open a player, then a category, …"). One device: each player is a compact closed row ("Player 1 — Adri", their score) in **setup order** (numbers never move; no ranking); the player clearly ahead gets a small "Most correct answers" tag (nobody on a tie or with no correct answer). Category discs reuse the existing category colours (`CATEGORY_COLORS`, white icon on the category colour, as on the cards) in the Profile's review. "Show incorrect answers only" appears inside an open category and filters that category only. The Trivia result keeps its own review (closed visual phase); converging it is in the backlog.
- **Clear games on this device** is not shown in the Profile. `clearGames()` stays (it keeps the nickname) for a future Settings / Privacy page.
- **Time per question as a slider** in every set-up (`TimeSlider`, built on the accessibility panel's `StepSlider`): 30 · 40 · 50 · 60 s · No limit (more time to the right), default No limit. The options and the server validation are unchanged.
- **First access screen** (Continue as Guest / Sign in / Create account): deferred to the accounts phase, together with the GDPR consent. Today guest play is already the default and needs no choice.
- Privacy: the account backend still never stores question texts or answers; the history stays on the device (a shared device shows its games to whoever uses it).

Future work: 01_PROJECT_DECISIONS/BACKLOG.md.

# 11. Gameplay experience: sounds, automatic continue, voice and timer, wake lock, facilitator history (2026-11-08, pending review)

PO decisions while planning the block, before the final screen-by-screen review:

- **Game sounds**: short cues generated in the browser (Web Audio: no files, no dependency,
  no licences) for the die (roll, landing), the verdict (correct; a soft "learning" pair
  for a wrong answer, never a buzzer; time out), a Kit reward (part, piece complete), a new
  turn on the device that plays it, and the end of the game. Not on ordinary buttons or
  option selection. One cue at a time; nothing sounds before the person has pressed or
  typed something (browsers' autoplay rule). **On by default**, "Game sounds" On/Off in
  Accessibility. Every cue also has its visible and written state; the reading aloud
  waits ~0.45 s after a cue so the two do not overlap. The provider (`src/audio/sounds.ts`)
  can later be replaced by recorded sounds without touching the screens.
- **Automatic continue after an answer**: the learning state stays, then the game goes on
  by itself after **15 s** (`FEEDBACK_AUTO_ADVANCE_SECONDS`; the server's `FEEDBACK_SECONDS`)
  — a starting value to adjust after testing. Never on the game's last answer (the result
  is opened by the player). "Continues automatically in N seconds" under the Next button,
  heard at the start and at 5 s; "Stay on this screen" stops it for that answer; the
  Accessibility setting "Continue automatically after answers" (**on by default**) turns it
  off (WCAG 2.2.1). Not a second question timer: the question's time is gone once answered.
  - Single Player / One device: this device's countdown; it **waits while the learning state
    is read aloud** (it starts after the reading), and pauses like the question time
    (game dialogs, hidden page). A manual Next disposes it at once: never two continues.
  - Several devices: **the server decides** (a FEEDBACK deadline, MULTIPLAYER_TECHNICAL_DESIGN
    §14.7): every device shows the same countdown from the server's clock; only the active
    player can continue sooner or stay (HOLD). No device's local timer ever moves the room.
    The shared 15 s may cut a slow reading; the explanation stays in Questions and answers.
- **Voice and timer**: the time per question **starts when the question appears**, in every
  mode, also while it is read aloud (supersedes the C3 decision of 2026-10-28 that paused
  the local time during the automatic reading). Dialogs and a hidden page still pause it.
  The learning state is read most important first: the verdict, then the game progress
  (Kit reward), then the correct answer, Remember / Why and the resilience connection.
- **Finding — 30 s with voice**: the real questions read aloud (position, prompt, four
  options) are 43–60 words (dev bank 24–50). At the slowest speed (0.75×, ≈120 words a
  minute) the longest real question takes ≈30–33 s to hear; ≈20–23 s at normal speed. So
  30 s is not realistic for the longest questions with voice at the slowest speed. Not
  changed now: the options stay one list (`TIME_PER_QUESTION_OPTIONS`, validated by the
  server too), to raise the minimum once the real bank is in.
- **Screen wake lock** while a game is played (local or in a room, also the facilitator's
  device); released on Home, Profile, set-ups, the lobby and the results; requested again
  when the page is seen again. Unsupported or refused: nothing happens. It needs a secure
  page (HTTPS or localhost): **not available on the plain-HTTP LAN setup**.
- **Facilitator history**: the facilitator's device keeps the finished session in Recent
  games (`holderId: null`), marked "Facilitator" (word and icon) with "Session you
  facilitated · N players" instead of a personal result. Its questions and answers show
  every player (Player → Category → Questions). Never counted in the device's statistics
  (and room games are not saved to accounts).
- **Small polish**: the Profile statistics use the set-up's Trivia / Quiz marks and warm
  figures above zero with the reward ochre (zero stays neutral; the number says it); the
  Quiz result's category cards say "See answers" in their band while closed.

# 12. Game audio and the Quiz result review (2026-11-08, pending review)

After the PO's manual test of the gameplay block (automatic continue, voice and timer kept exactly as in §11):

- **The die**: the roll is a tumbling rattle (knocks of filtered noise with a small wooden body, closer together and softer, under a second); the landing a low thud with a small bounce. Louder than before (the overall cue volume was raised a little).
- **Category accents**: when the die **lands on a category** — and only then, never each time a category is shown — the landing carries that category's small accent: Extreme Weather a gust of wind; Climate Science rising bubbles; Climate Justice two warm tones together (balance); Disinformation a ping and its echo (checking). "Choose" (no category): the landing alone. Same on every device of a room.
- **Complete Kit**: its own sound (a rising call, then a held bright chord with a little sparkle, about a second) when the celebration opens; the completed piece's own sound is not played then, so the two never cut each other. The other cues are unchanged.
- Still generated (Web Audio: no files, no dependency), one cue at a time, silent before the first interaction, all governed by "Game sounds" On/Off. No sound on buttons, screen changes or category appearances; no background music (BACKLOG).
- **Quiz result, categories**: every closed card has the same rows — band (name, "See answers"), the score with "All correct" beside it when every answer was right, the marks — so the cards look alike and the cards of a row are as tall as each other. The separate line "You've mastered this category." is no longer shown (it made those cards taller, and "mastered" overclaims after 3–4 questions, GAME_MODES_DESIGN_PROPOSAL §3.10).
- **Reviewing a category**: while one is open, the categories stand one under another (same order, still one open at a time): the open card has the full width for its questions, the others become short rows (score and marks on one line); the open card's band is brought near the top of the screen. Closing it returns to the grid.

# 13. The final Kit question, audio refinements and Quiz results order (2026-11-08, PO-approved plan)

**The final Kit question (Trivia, every mode).** PO decisions D1–D8 (plan approved with the D2 clarification):

- **Four pieces are not the end**. With the four pieces, the player's next turn rolls the **final die**: six neutral faces with a "?" (deep ink, gold "?"; high contrast: white, ink "?") during the wait and the roll; on landing, the face that came up shows its category (uniform among the four; **never Choose**). Reduced motion: shown at once. The category's accent sounds; the question is marked "Final question" (a gold label in the band, and read aloud before it).
- **The fourth piece** keeps its piece sound and says "All four pieces! One final question completes your Kit." — no dialog; the automatic continue applies (it is no longer the last answer).
- **Answered right**: verdict sound, the Kit's core lights up in gold (the Kit row also says "Resilience Kit complete" in words, on every screen size), the explanation (read aloud if on); the **celebration opens by itself once that reading is over** (never before 2.5 s), with the complete Kit's own sound, then its reading. OK still returns to the explanation. No automatic continue (it ends the game).
- **Missed** (wrong or time out) — **D2 as clarified by the PO**: the same validated flow as any answer: verdict → explanation / automatic reading → the normal 15-second automatic continue when enabled (Stay on this screen, Next and the accessibility behaviour unchanged) → the next final-question roll. The four pieces stay ("Your four pieces stay in your Kit · Your next turn brings a new final question"); no immediate re-roll. While a player is in the final phase, their Kit's core waits with a "?" and the Kit row says "Final question to answer".
- **Multiplayer (D1)**: on One device and on several devices (facilitator included), each player with the four pieces rolls the final die on each of their turns; the others play normally; the turn rule is unchanged (a miss passes the turn); **the first to answer their final question right wins** (server-authoritative on several devices: MULTIPLAYER_TECHNICAL_DESIGN §14.8).
- **Winning and "Kit complete" (D4)** everywhere — results, Recent games, Profile statistics, accounts — means the four pieces **and** the final question answered right. Players with the four pieces but no right final answer show "8 of 8 Kit parts · final question not answered" (results) / "4 of 4 Kit pieces, final question not answered" (Recent games). Records and account games saved before this rule keep their result (four pieces = won): local records carry `finalRule`, account games a new nullable `won` (migration `games 0002`; null = the old rule). The final questions count in their category's figures; the reviews mark them "Final question".

**Audio refinements.**
- **Variants to compare** (D8): `src/audio/cues.ts` holds 8 die rolls and 8 landings (physical synthesis: noise ringing at a die's resonant frequencies, a click and the table's low answer, a little random variation each time; one landing variant is **none**), 5 Climate Justice accents (soft gavel, scales, together, low bell, the first one), 5 Climate Science accents (atmosphere, weather radar, lab glass, thermometer, bubbles), and 3 complete-Kit sounds. **Sound lab** (development only, `/sound-lab`, not in the production build): plays each one and can try it in the game. Provisional defaults until the PO chooses: roll *wood-table*, landing *thud-bounce*, Justice *gavel*, Science *atmosphere*, Kit *fanfare* (≈1.4 s, a small victory); Extreme Weather (wind) and Disinformation (ping) kept.
- **Choose**: landing on Choose has its own small "an option for you" sound; selecting a category plays its accent, short (≤ 0.35 s), and confirming plays it once more. Not over a reading in progress (the selection).
- **Sound and voice never overlap**: every automatic reading after a cue waits for that cue to end (`afterCue`): the die's result, the Choose screen, the learning state (after the verdict; in Trivia after the reward's flight and sound), the celebration, the Quiz result. Game sounds Off silences every cue (tested over all of them). No background music (BACKLOG).

**Quiz results.** "All correct" is no longer written: a category with every answer right shows the green tick only (said "all correct" to screen readers). With several players (One device), the players are listed from the most correct answers to the fewest (equal scores keep the set-up order); each keeps their number; "Most correct answers" unchanged; no podium, medals or positions.
