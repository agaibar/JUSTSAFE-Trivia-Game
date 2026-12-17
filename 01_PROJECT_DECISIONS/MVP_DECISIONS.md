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

- **Four pieces are not the end**. With the four pieces, the player's next turn rolls the **final die** (visual reference: `design/visual-reference/06-visual-reference/`): six mystery faces — deep purple framed in gold, a large white "?" with the game's ink outline (high contrast: white, ink "?") — with a few gold sparkles round it while it waits; on landing, only the face that came up shows its category (uniform among the four; **never Choose**). Reduced motion: shown at once, no sparkle movement. Entering it plays a short anticipation sound (`finalQuestion`: a soft rising swell under a climbing call that stops on an open note, ≈1 s; once, on every device, in place of the turn chime; the reading waits for it). The intro screen's hero is **"FINAL QUESTION"** on a gold banner, then "You have all four pieces. Roll for one last question and answer it correctly to complete your Kit." and Roll. The category's accent sounds; the question is marked "Final question" (a gold label in the band, and read aloud before it). On the final question the Kit raises **no category piece** (unlike normal turns): its four complete pieces stay as they are, the centre awaiting completion.
- **The fourth piece** keeps its piece sound and says "All four pieces! Answer one final question to complete your Kit." — no dialog; the automatic continue applies (it is no longer the last answer). Whenever the same player goes on to their final question (after the fourth piece, or after a missed final), the button says **"Go to final question"** (instead of "Next turn" / "Roll again"), and the final die's screen does not repeat "Correct! Roll again." (several players).
- **Answered right**: verdict sound; the Kit's own reward — its core, the case, in gold — appears and flies into the centre of the Kit like every part before it (on phones, to the Kit row's status line), first on the same gold reward card as every piece ("Resilience Kit · Final Kit piece!", the centre gold), then — as the card and words fade — flying as the Kit's real centre piece (its disc, ink outline and case), **gold throughout**, with its own short, brighter sound as it lands (`kitPiece`, distinct from a category piece's); the core then lights up in gold and the Kit row says "Resilience Kit complete" (reduced motion: no flight, at once). The explanation (read aloud if on); the **celebration opens by itself once that reading is over** (never before 3 s), with the complete Kit's fanfare, then its reading. Its second button says where it goes — **"Back to the explanation"** (was "OK" with a small hint) — next to "See results"; Escape does the same. No automatic continue (it ends the game).
- **Missed** (wrong or time out) — **D2 as clarified by the PO**: the same validated flow as any answer: verdict → explanation / automatic reading → the normal 15-second automatic continue when enabled (Stay on this screen, Next and the accessibility behaviour unchanged) → the next final-question roll. The four pieces stay ("Your four pieces stay in your Kit · Keep going: on your next turn, you'll get another final question."); no immediate re-roll. While a player is in the final phase, their Kit's core waits with a "?" and the Kit row says "Final question to answer".
- **Multiplayer (D1)**: on One device and on several devices (facilitator included), each player with the four pieces rolls the final die on each of their turns; the others play normally; the turn rule is unchanged (a miss passes the turn); **the first to answer their final question right wins** (server-authoritative on several devices: MULTIPLAYER_TECHNICAL_DESIGN §14.8).
- **Winning and "Kit complete" (D4)** everywhere — results, Recent games, Profile statistics, accounts — means the four pieces **and** the final question answered right. Players with the four pieces but no right final answer show "8 of 8 Kit parts · final question not answered" (results) / "4 of 4 Kit pieces, final question not answered" (Recent games). Records and account games saved before this rule keep their result (four pieces = won): local records carry `finalRule`, account games a new nullable `won` (migration `games 0002`; null = the old rule). The final questions count in their category's figures; the reviews mark them "Final question".

**Audio refinements.**
- **Variants to compare** (D8): `src/audio/cues.ts` holds 8 die rolls and 8 landings (physical synthesis: noise ringing at a die's resonant frequencies, a click and the table's low answer, a little random variation each time; one landing variant is **none**), 5 Climate Justice accents (soft gavel, scales, together, low bell, the first one), 5 Climate Science accents (atmosphere, weather radar, lab glass, thermometer, bubbles), and 3 complete-Kit sounds. **Sound lab** (development only, `/sound-lab`, not in the production build): plays each one and can try it in the game. **Defaults chosen by the PO** after testing in the Sound lab (2026-11-08, refinement): roll *felt*, landing *felt*, Climate Science *bubbles*, Kit complete *fanfare* (≈1.4 s, a small victory), Climate Justice *gavel* for this version (to be replaced later by a recorded wooden courtroom gavel: a recorded sound replaces a cue by its name); Extreme Weather (wind), Disinformation (ping), Choose, selection and confirmation sounds kept. Confirming a category replays its accent only when the selection's did not just play (within 2 s): a quick select + confirm no longer sounds twice.
- **Choose**: landing on Choose has its own small "an option for you" sound; selecting a category plays its accent, short (≤ 0.35 s), and confirming plays it once more. Not over a reading in progress (the selection).
- **Sound and voice never overlap**: every automatic reading after a cue waits for that cue to end (`afterCue`): the die's result, the Choose screen, the learning state (after the verdict; in Trivia after the reward's flight and sound), the celebration, the Quiz result. Game sounds Off silences every cue (tested over all of them). No background music (BACKLOG).

**Results sound (both games).** Opening a results screen — Quiz, or Trivia's "See results" — plays the same end-of-game sound, then its reading (one shared hook, `useResultsArrival`). Trivia with several players: the player cards are shown from the strongest result — the player who completed the Kit, then the most correct answers (equal: set-up order) — each keeping their number; no podium.

**Quiz results.** "All correct" is no longer written: a category with every answer right shows the green tick only (said "all correct" to screen readers). With several players (One device), the players are listed from the most correct answers to the fewest (equal scores keep the set-up order); each keeps their number; "Most correct answers" unchanged; no podium, medals or positions.

# 14. Profile breakdowns, die timing and the Privacy Notice acknowledgement (2026-11-09, PO-reviewed)

**Profile statistics — breakdowns.** For Trivia and the Quiz, "Games played", "Questions answered" and "Correct answers" each open a small breakdown: games **by mode** (Single Player · Multiplayer · One device · Multiplayer · Multiple devices) and questions **by category** (the four categories with their colour and icon; answered and correct are two separate breakdowns, never mixed). Shown only while the card is pointed at — under the mouse, while it has the keyboard focus, or after a tap on a touch screen until the next tap elsewhere — and never kept open (no pinned state: revised 2026-11-09 after review, panels could pile up); one shown at a time; Escape hides it (only it: WCAG 1.4.13). In "Games by mode" each mode looks like its button on Home: Single Player solid (ink, white text), the two Multiplayer modes outlined. "Games won" is set slightly apart (a trophy, a warm ground) and opens nothing — personal progress, no ranking.
- One source each: an account's breakdowns are computed by the backend from the games it already stores (`/api/stats/`: `games_by_mode`, `answered_by_category`, `correct_by_category`; accounts never hold games on several devices: 0); the device's statistics keep them as counters next to the totals (`withGame`). A device's statistics stored before this keep their totals; their breakdowns only count games played since (no "Earlier games" line: development data only, cleared with the real bank).

**Die timing.** On every landing — a category, Choose, and the final die — the category's accent (or Choose's sparkle) starts **0.3 s after the landing knock has ended** (`LANDING_GAP`): two sounds, never one. The automatic reading still waits for both (`afterCue`). Sounds, the final question's anticipation and Choose's behaviour unchanged.

**Account creation — Privacy Notice acknowledgement (first version, for review).** A required box, **never ticked in advance**: "I have read the Privacy Notice and understand how my account data will be used.", with "Required to create an account." and "Read the Privacy Notice" (outside the label), which shows the notice **inside the Create account dialog** — never another tab. One way back, always in view: the dialog's header button "Back to create account" (and Escape); the form keeps what was typed. Reading the notice ticks nothing: the box is ticked only in the form. Unticked: no account — the form says "To create an account, confirm that you have read the Privacy Notice." next to the box (`aria-invalid`, read with it) and moves the focus to it; the backend refuses it too (`privacy_notice_accepted` must be true). The account keeps **when** and **which version** of the notice (`privacy_notice_accepted_at`, `privacy_notice_version`; migration `accounts 0003`), so a later definitive notice can be shown again to those who read the draft.
- An acknowledgement, **not a consent**: the legal basis of the processing is not decided here. Optional consents (e.g. news by email) would be separate boxes.
- The notice (in the dialog, and on its own page `/privacy` for a direct link) is a **placeholder**, clearly marked "Draft — pending review", listing only what the notice will explain; no legal content is written before the data protection review (BACKLOG).

**Choose, read aloud (2026-11-09, revised after review).** After a "Choose" roll the automatic reading says: "You rolled: Choose a category." then "Pieces remaining:" and each category not complete yet with what is still missing, in words ("Climate Science: one. Disinformation: two."), from the live game; a complete category is not said (revised 2026-11-09). On the tiles, a complete category keeps its colour and icon and gets a gold frame with a hard gold edge and a gold "Complete" tag; selected, its own colour highlight shows as before. No "Choose" twice, no "of 2 parts" per tile. Listen reads the same (with whose turn, One device). Tiles, sounds and timing unchanged.

**Account creation — Confirm email (2026-11-09).** Required; must equal the email exactly (only spaces around it ignored; case counts). Pasting and dropping are refused (paste/drop events and `beforeinput` paste types), the field says so in its hint, and the browser offers no suggestions (`autocomplete="off"`). It only catches typing mistakes: **the verification email is still what proves the address**. Frontend only (the backend receives the email once).

**First access — the Welcome screen (2026-11-09, revised after review).** When nobody is signed in, a full-screen Welcome comes before Home (Home itself unchanged): its own header (logo, How to play, About, Accessibility; no Back, no Menu), "Welcome to JUSTSAFE Trivia", "Explore climate knowledge, learn and build your resilience." and three ways in — **Continue as a guest** (primary; the device's local profile, as always; confirmed first: "Continue as a guest? Your games and progress will be saved on this device. You can sign in or create an account later." — Continue as a guest / Cancel; the same confirmation for the "Continue as a guest" of the Sign in and Create account forms, where Cancel or Escape finds the form as it was; never between Sign in and Create account, which switch directly), **Sign in**, **Create account** — then the EU emblem and the grant, on a small light surface so they read clearly over the world. Home's 3D die is loaded meanwhile and drawn directly (never the CSS die for a moment while it loads). Sign in / Create account open the existing forms over it (their Back returns to it); signing in or creating the account goes on to Home by itself (`AccountProvider`: `entry`, `leaveEntry`; no second account system). Once per visit (this tab); never for someone signed in (checked first if they signed in here before: nothing is shown meanwhile), nor when the app is opened from an account email's link or a room's join link.

**Final Kit sequence (2026-11-09).** The final question answered right: verdict and the golden piece's flight at once; the celebration opens as soon as the piece's sound is over (no longer after the explanation's reading); the complete Kit's fanfare, then the celebration is read, ending with "Choose See results to see how you did, or Back to the explanation to read the last question's explanation again." The explanation is not read meanwhile; "Back to the explanation" reads it from the beginning (automatic reading on).

# 15. Technical preparation for the pilots (2026-11-10, closed after the PO's manual validation)

A technical phase, no change to validated behaviour; details and analysis in `TECHNICAL_PREPARATION_2026-11.md`.

- **PWA implemented**: manifest, provisional icons from the JUSTSAFE logo, a service worker that keeps the app's files on the device (Single Player and One device play offline as a guest; `/api` and `/ws` never cached), new versions offered on Home and Multiplayer only ("A new version is available · Update"), never during a game (PO choice). No service worker in development. Validated by the PO, real offline play included.
- **`App.tsx`** split into hooks and modules by responsibility (rooms, dialogs and pauses, local time, finished games, tab titles, the Quiz flow); same behaviour.
- **i18n groundwork, nothing translated yet** (no library, PO choice: infrastructure and extraction): the remaining inline interface wording moved unchanged into the text modules; `src/i18n/` (en / el / sk, only English available); interface, game content and legal texts (`src/legal/`) kept as three separate layers.
- **Voice and timer**: analysed, unchanged. The room's deadline is the same for everyone today; the proposal for the decision with the real bank is a reading allowance computed from the text at a fixed reference speed, the same for every player (never from a device's own setting). `npm run reading-report` measures every question's reading.
- **Still pending**: the distributed Multiple devices gameplay (creating and joining rooms work; starting the game shows the "next step" note) and the facilitator's own gameplay (display, controls).
- **Not done (by decision)**: PostgreSQL / Redis (recommended for the pilot / production), minors' accounts, the definitive bank and its translations.

# 16. Closing the web MVP (2026-11-17)

- **Privacy Notice, MVP draft** (`src/legal/privacyNotice.ts`, version `mvp-draft-2026-11` in the frontend and `backend/accounts/services.py`): Fundación Ibercivis as responsible; only the minimum data (account: email, password, optional display name; saved results; session cookie); guest mode keeps everything on the device; rooms keep the typed name and answers; what stays on the device; purposes; minimisation; retention in general terms; rights; contact; minors. **Not invented**: retention periods, contact details, minors and consent conditions are stated only in general terms (since 2026-11-18 the notice reads as a normal notice: no "draft" or "To be confirmed" labels; those sections are marked internally `toComplete` for the data protection review). Also not stated: legal basis, DPO, postal address, parental consent. Whether those who acknowledged the earlier draft must see the notice again is still open. Reachable from Home's footer, Home's Menu, account creation and the first-access Welcome's footer.
- **Data minimisation**: the Profile no longer asks for the photo, country or birth year (`EXTRA_PROFILE_FIELDS = false`, `src/account/profileFields.ts`); the backend fields and code are kept, so they return without a migration if the data protection review confirms them. Values already stored (development data only) are not deleted.
- **Home player summary** — UX_NAVIGATION_ACCESSIBILITY_DECISIONS D-NAV-14; data: `src/account/homeSummary.ts` (reuses the local profile, the account's statistics endpoint — shared with the Profile through `useAccountStatistics` — and `recordLines`).
- **Controls for values** — D-A11Y-11.
- **Responsive, targeted**: the Quiz's reading column 3xl with less air; Multiplayer limited to 4xl, its two ways side by side from tablets; the Trivia result's review beside the result on large screens; tighter spacing in the set-ups and results. The die and Trivia game screens are unchanged.
- **Die sound**: the rattle starts when the die starts to spin and the landing sounds when it first touches the ground (`ROLL_SPIN_START`, `ROLL_LANDING` in `motion.ts`, shared with the 3D throw); the reveal (1.6 s), the reading and the timer are unchanged. The 3D die is fetched when Home is idle, so the first roll never waits for it (also with high contrast, where Home shows no die).

- **Pre-game screen (2026-11-20, pending PO review)**: Single Player and One device (Trivia and Quiz) go set-up → a short welcome → Start game → the game. The set-up is for choosing (the Game mode cards say each mode in one sentence); the welcome says what the players will do, the essential rule (One device: the turn rule, the turn order, who goes first) and the chosen game (`src/components/game/PreGameView.tsx`, texts in `preGameText.ts`). It is a step of the set-up itself: Back returns to it with every choice kept; the game, its timer and the voice start only with Start game. Not shown on Play again, nor in the rooms (Create / Join have their own lobby). The difficulty's separate "Both" control is removed: ticking Basic and Challenge plays both (the data value `both` is unchanged).

# 17. Privacy, minors and usage evaluation — requirements (2026-11-19)

Requirements from the product owner, recorded so that later phases do not need a redesign. **Nothing below is built yet** unless it says so: no analytics pipeline, dashboard, ranking, age check or guardian-consent flow.

## Requirements

- **Educational use and minors.** The game will be used in schools (Demo 4 / Chios), often led by a teacher or facilitator; students may have school email addresses. An email address, an account, reading the Privacy Notice or ticking its box prove **no age** and are **not** a parent's or legal guardian's consent. The GA sets general requirements for informed participation and consent procedures in the project's activities; a specific written guardian-consent requirement for school activities with minors could not be confirmed in the GA (PO, 2026-11-19), so the notice does not state one. The definitive workflow (age, guardian consent or authorisation, facilitated sessions) is decided in the legal/ethical review and must fit the current design (accounts optional, guest play by default, facilitator role prepared).
- **Evaluation of real use**, mainly in aggregate: plays and sessions; games started and completed; questions answered, right and wrong; categories, difficulty levels and game modes used; Resilience Kit progression; educational/facilitated use; patterns over time. For the project's evaluation and reports. **Rankings / leaderboards are not in the MVP** (possible later, as an optional personal feature).
- **Privacy by design**: minimisation, purpose limitation, privacy by default, appropriate security, limited retention, pseudonymisation / aggregation. No third-party analytics, advertising trackers or tracking cookies to obtain these figures.
- **Three kinds of data, kept apart**:
  - **A. Account data** (only if an account is used): email, password hash, optional display name, the Privacy Notice acknowledgement.
  - **B. Usage / evaluation data**: what was played and how, not who; aggregated or pseudonymous, never linked to an account unless a stated purpose needs it.
  - **C. Optional personal features** (profile statistics, history, achievements, rankings): only what the person chooses, linked to their account, deletable with it.
- **Retention**: personal data never kept indefinitely; the periods per kind of data are set by the review (none invented). Aggregated figures that identify no one are not personal data and may follow a different retention.

## What the application processes today (as implemented)

| Where | Data | Kind |
|---|---|---|
| Server, account (`accounts.User`, `Profile`) | email, password hash, `email_verified`, `date_joined`, display name, Privacy Notice acknowledgement (date, version). The photo, country and birth year fields exist but are not asked (`EXTRA_PROFILE_FIELDS = false`). | A |
| Server, saved games (`games.GameRecord`, `GameCategoryResult`) | finished games of an account holder: type, mode, player count, difficulty, Kit setting, won, date; per category answered / correct. No question texts, no individual answers, no other players' names. | C (also usable, aggregated, as B) |
| Server, rooms (`play.Room`, `Participant`, `RoomQuestion`, `RoomAnswer`) | typed name, the account if signed in, questions asked, answers (option, right/wrong) and their times, presence. Finished rooms are **never purged yet**. | B/C, pseudonymous (a typed name) |
| Server, transient | session and CSRF cookies; rate-limit counters (DRF throttling: the connection's address for anonymous requests, the account id otherwise, in the cache for at most an hour); email sending (verification, password reset). No IP address is stored in the database. | technical |
| Device only (`localStorage`) | accessibility settings, nickname, statistics, the last games (question texts, answers, typed player names), room tokens, a "signed in" hint. Never sent. | — |
| Memory only | the game in progress (`QuizSession`, `TriviaSession`): every answer and its timing until the game ends. | — |

So, today: **guest games send nothing to the server**, games abandoned before the end are not recorded anywhere, and the only server-side game data are the account holders' finished games and the rooms. Aggregate evaluation of guest and school use is therefore **not possible yet**.

## Future data model (concepts to support, not a schema)

The existing structures already carry most concepts; the gaps are noted.

| Concept | Today | Gap for evaluation |
|---|---|---|
| Game session, start / completion | `GameRecord.finished_at`; rooms `started_at` / `finished_at`; a client game id (UUID) per game | starts and abandoned games are not recorded |
| Game mode | `game_type` (trivia / quiz) + `play_mode` (single / one_device; rooms = multiple devices) | — |
| Category, difficulty, question | content ids (`category_id`, `question_id`), `difficulty` | per-question results only in rooms |
| Answer / question response | rooms: `RoomAnswer`; finished games: per-category counts | — |
| Resilience Kit progression | derived from category results and `parts_per_piece` | — |
| Educational / facilitated context | rooms: `Role.FACILITATOR` (prepared) | no context marker for single / one-device play |
| Timestamps | finished, started, answered times | coarse (e.g. day) is enough for B |
| Identifiers | client game id; account id (A/C only); room participant (pseudonymous) | B needs no person or device identifier |

Direction for B, when the review allows it: a **separate, minimal usage record per game** (mode, context, categories, difficulty, counts answered / correct, Kit progress, started / completed, a coarse date), with **no account, name, device id or IP**, aggregated on the server; never joined to A. Sending it from guest devices changes what the Privacy Notice says about guest play, so it needs that decision first. Rankings or personal history, if ever, belong to C and stay optional.

## Privacy Notice (2026-11-19, version `mvp-draft-2026-11-19`)

Updated to the facts above, without inventing what the review must provide: the two technical cookies; rooms (questions, answers and times; linked to the account when signed in); the room code kept on the device; evaluation **only with aggregated figures**; use in schools; minors (no age proof, no guardian consent; the conditions only in general terms, left to the legal/ethical review); what is not asked (age, school, real name); how the data are protected (hashed password and room codes, limited repeated attempts, aggregated figures); retention principles (never indefinite, account deletion, device data, aggregated figures); "About this notice" (an acknowledgement, not a consent). Still **not stated** (to be supplied by the review): legal basis, retention periods, contact details / DPO, postal address, hosting and storage location, processors (e.g. the email provider), the minors' workflow. The acknowledgement box at account creation ("I have read the Privacy Notice and understand how my account data will be used.", required, never ticked in advance) can be ticked only once the notice has been opened from "Read the Privacy Notice" (opening it, not scrolling it, is what counts; it never ticks the box): an acknowledgement, never a consent (`src/account/privacyAcknowledgementState.ts`).

## Open — before a real pilot

Legal basis per purpose · retention periods (and a purge of finished rooms, today never deleted) · contact / DPO · hosting, storage location and processors · the minors' workflow (age, guardian consent, facilitated sessions) · whether guest devices may send the usage record B · whether those who acknowledged an earlier notice version must see the new one.


# 18. Questions with two, three or four answers (2026-11-26, PO-approved plan)

- **Model**: a question has 2, 3 or 4 options (`AnswerOptions` in `src/types/question.ts`: a pair, a triple or four; `MIN_OPTIONS = 2`, `MAX_OPTIONS = 4`). True / False, Yes / No and the like are two-option questions with no special logic. The options keep their order (never shuffled) and their letters follow it (`OPTION_LETTERS`: A, B, C, D), on screen and read aloud ("Option B: False").
- **Validation**: the frontend (`src/services/contentValidation.ts`) and the server (`backend/play/content.py`) accept 2–4 options and refuse 0, 1 or more than 4, malformed options (not an object, no id or text), duplicate ids and a correct option that is not among them; the frontend also refuses duplicate texts, as before. Every other check is unchanged.
- **Layout** (`src/components/game/answerLayout.ts`, shared by the active player's answers and the other devices' view): four answers keep the validated 2 × 2 (unchanged); two or three answers are always one under the other, no wider than 48rem from 768px. No fixed heights: a long answer grows its tile.
- **Unchanged**: select → Confirm answer → learning state → Next / Continue (no automatic advance), the server's authority and the sync of rooms, saved games (`GameRecord` already copies the options as played), the API.
- The definitive bank (~700 questions) is not imported yet: analysing it is the next phase.

# 19. Ibercivis internal session: fixes and adjustments (2026-12-15, PO-approved)

- **A selected option is confirmed when the time runs out** (replaces D9's "the selection is discarded", 2026-10-28). If the player has selected an option but not pressed Confirm when the time per question reaches zero, that option is their answer, exactly as if confirmed: the normal verdict ("Correct!" / "Not quite."), the turn rule, Kit parts and, in Trivia, the win on the final question. With nothing selected it stays a time out ("You ran out of time."). Every mode: Single Player and One Device (the device's clock: `TIMEOUT` carries the selection, `useQuizSession` / `useTriviaSession` keep it), Multiple devices (the server confirms `turn.selectedOptionId`, already shared by SELECT_OPTION; one `RoomAnswer`, ANSWERED). A Confirm arriving after zero is never a second answer (refused `stale_turn` on the server; ignored on the device). Known limit: a selection that reaches the server after the deadline does not count.
- **No question twice in a game**, to any player, in every mode and both games (it was per player). Trivia draws among the questions asked least in the whole game (on the server also those shown to a player who was then skipped); the Quiz deals one shuffled deck per category to all the players. When a category runs out its questions come back, least used first: the number of questions still never blocks a game (2026-10-09). The server is the authority in rooms, so every device sees the same.
- **Statistics of games on several devices**: the server records one `GameRecord` (`play_mode = multi_device`) for each signed-in player who answered at least one question, when the room's game ends; never for the facilitator or a guest; idempotent. Devices never send these games. Games played before 2026-12-15 are not recalculated (no backfill). One Device still records for Player 1 (the signed-in owner) only.
- **Resilience Kit during the question**: the large Kit is hidden in the question and learning (feedback) phases, where only the small progress indicators show; when a part is won, the large Kit appears briefly in the centre with the part's animation, then hides again. The die and choice phases, and the validated Multiple devices layout, are unchanged.
- **Visual clean-up** (no palette change, no redesign): no tray card around the answers (each answer keeps its own card); Trivia shows its category inside the question card, as the Quiz; the time left stands out in the last 10 seconds (the existing orange "learning" tokens, a gentle pulse unless reduced motion); on several devices, a clear "Your turn" / "Waiting for …" state, the waiting device dimmed and without game controls; long labels wrap inside their cards.
- **Privacy contact**: ethics@ibercivis.es (notice version `mvp-draft-2026-12-15`). *Superseded 2026-12-17 (PO-approved, still provisional): notice version `mvp-draft-2026-12-17` — the controller's full details (Fundación Ibercivis, NIF, address), the Data Protection Officer rgpd@ibercivis.es, the AEPD and Ibercivis' privacy policy as accessible links, accounts and games on several devices described as they work, cookies and browser storage, a prudent line on technical logs, and retention told as it is (no periods set, finished rooms not purged). Pending the data protection review (not in the notice): legal bases, retention periods, minors, hosting location, recipients and access, processors (e.g. the email service), the hidden profile fields the server still accepts (photo, country, birth year), online read-aloud voices, and whether existing accounts must confirm the definitive notice.*
- **Listen**: "CO2" is spoken as "C O 2" (the text shown is unchanged).

# 20. Trivia visual refinement (2026-12-16/17, PO-validated)

No change to the palette, the type or the game rules. One Device and Multiple devices share one visual logic.

- **Turn**: "Your turn" / "Playing now" with ▶ stay visible beside the active player's name (a long name is truncated, never the turn words). A very subtle pulse marks the active player: on One Device, and in Multiple devices only on the device whose turn it is; none with reduced motion. Players not playing are shown a little faded, never with ▶.
- **After the die**: when the die shows a category, a 5-second countdown opens the question ("Continues in N seconds"); Continue works at any moment. Its own Accessibility setting, "Continue automatically after the die" (on by default), separate from the answers' automatic continue (WCAG 2.2.1); it pauses with the Menu, dialogs or a hidden page. Never on "Choose a category". In rooms: only on the active player's device (MULTIPLAYER_TECHNICAL_DESIGN AC-5).
- **Listen**: on the question, the learning state and "Choose a category" (at the right of its title); not on Roll, waiting or "X rolled" (their text is still read automatically when that setting is on).
- **Desktop**: the die screen keeps its Kit card and the large Kit; "Choose a category" keeps its card. During the question and its learning state the active player's card and their four pieces float on the world (no container card), with the other players above them in chips of one size whatever the name (truncated with "…", the mini Kits aligned).
- **Complete piece**: die screen (desktop 2×2, 2026-12-17, PO-approved): the same marks as the question's Kit bar — the gold piece in its category's colour, the icon's thick ring and "✓ Complete", no corner seal; the name and "✓ Complete" follow the text-size setting and reflow (never cut), the four pieces always one size (rows as tall as the tallest). Phones: a small ✓ on the icon, no word. Results: a single "✓ Complete". Screen readers always hear "complete".
- **Phones (< 640px)**: one top block on the die and question screens: the active player's card at the left (name, then the turn words and ▶ when they fit), the other players as compact chips at its right (two per line, a third centred under them), the active player's pieces right under both; no cream card behind the die screen's pieces; no scroll in the game.
- **Rewards**: a little slower and steadier part flight, a longer final Kit moment; only the receiving piece is marked, the other pieces never move or resize; reduced motion respected.

# 21. Prisma Inmersivo and the provisional bank of 721 questions (2026-12-17, PO-approved)

- **Visual identity: Prisma Inmersivo (A2)**, chosen from the JUSTSAFE Design Lab and approved after personal tests on a computer and a phone. A static light (sky, sun, rays, warm horizons, depth) on the neutral screens only — Home, mode, set-ups, rooms, lobby, the pre-game card, results — drawn by AppShell (`data-ambient`) from one stylesheet (`src/components/layout/prismaAmbient.css`); never a global filter. The lab's rose horizon is warmed to coral and its violet vignette is a deep sky blue, so nothing competes with the category colours; secondary and ochre text are a deeper tone on these screens (AA on every point of the sky). Category worlds, dialogs (How to play, About, Settings, Accessibility, Profile, Privacy) and high contrast are unchanged.
- **Common map** (die before the roll, Choose a category, Welcome): its drawing unchanged (symbols, route, river, the die's clearing), over a softer Prisma light, a small sun above the die; its SVG only lost its paper (the page ground shows through). The die stays the protagonist.
- **Die**: sound, animation, trajectory, timings and mechanics unchanged (the lab's sound alternatives were rejected).
- **Players on phones (< 640px), multiplayer question**: the other players' column keeps the four-player width whatever their number, so the active player's card keeps one size with two, three or four players; a lone other player is a step larger. Desktop and Single Player unchanged.
- **Question bank**: the initial bank (273 questions selected from `docs/justsafe_question_bank.xlsx`) is replaced by the **provisional updated bank of 721 questions** (`docs/justsafe_question_bank_actualizado.xlsx`, sheet `refined_corto`: 359 Basic, 362 Challenge; 580 with four answers, 26 with three, 115 with two). Still under review by the partners: not the definitive bank. Every row imports (no structural problem); no text is rewritten. One source for every mode: the same JSON files (`src/content/questions/`) are bundled by the frontend and read by Django's rooms.
- **Reproducible import**: `python scripts/build_question_bank.py` (standard library only) writes the JSON files and `docs/question_bank_report.md` (left out, pending review, possible duplicates, ids changed since the previous bank). The Excel files stay out of the repository. How to import a new version: `src/content/questions/README.md`.
- **Explanations**: `explanation_short` is "Remember", always shown after an answer. `explanation_long` (564 questions) continues it in Read more, under "Why", never repeating it (a sentence of the long part already in the short one would be left out; none is). `reference` is the source in Read more: an address as a link opening in a new tab (`noopener noreferrer`), a citation without an address as plain text (16), a temporary signed link as text (1). Read more appears only when it adds something; its panel closes with "Read less". The automatic continue after an answer stays off (§19), so the explanation never disappears on its own; on several devices the active player's Next still moves every device on (sync rules unchanged).
- **Pending editorial review** (played, listed in the report): 49 rows with `check_answer` / `wording_unclear` tags (19 with a review note); JS-0001's review note names C as the marked answer while the Excel marks B; JS-0121 and JS-0178 are the same question; JS-0023 and JS-0247 are very similar. Since the previous bank, JS-0638 is gone and 11 questions kept their id with a new wording (saved games keep their own copy, accounts only totals).
- **Fit of the bank in the real app** (`scripts/check_bank_fit.mjs`: the app's components and CSS, every question swapped into the question and learning screens). Measured: phones 390 × 844 at Standard and Extra Large (1–4 players) and phones held sideways 844 × 390 (Standard and Extra Large, 1 and 4 players): no overflow, clipping or overlap in any of them. Phones, Standard: 1–7 of 721 questions scroll on the question screen, Confirm and Next always in view. Extra Large: most questions scroll (normal scroll, Confirm pinned). Sideways: always scroll (a 390px-high window), Confirm reached by scrolling. Several devices (phones, 2–4 players, Standard and Extra Large): no problem. **Not measured** (the runs were stopped by the computer's low memory): Large text on phones, small phones (360 × 740), desktop, and some states with four players: three-answer questions on phones (Standard and Extra Large: the question and the learning state after a right answer) and four-answer learning states sideways at Extra Large.
- **Recommended limits for future revisions**: question 150 characters; answers 100 with two or three answers, about 80 with four (or question + four answers within about 330 characters: the only case that scrolls on a phone at Standard size); short explanation 200; long explanation 300.
- **Local access** (development only): one Vite on every interface (`npx vite --host --port 5199 --strictPort`) serves the computer (localhost:5199) and phones (the computer's Wi-Fi address, port 5199); one Django on 127.0.0.1:8010 (`--noreload`) with that address in `DJANGO_ALLOWED_HOSTS`, shared by every device (the in-memory channel layer needs a single server). No production setting changed.
