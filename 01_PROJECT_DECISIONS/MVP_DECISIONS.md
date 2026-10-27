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

Foundation (2026-10-27, pending review)

- `backend/` at the repository root, beside `justsafe-trivia-app/`: separate tooling (Python/pip vs npm/Vite) and separate deployment later. Django 5.2 LTS + Django REST Framework 3.16, SQLite file `backend/db.sqlite3` (git-ignored).
- Only `GET /api/health/`; no models of our own, no authentication. The frontend has an API client and a health check that nothing in the game uses yet; the game works with the backend stopped.
- Next: accounts + minimal persistence, then an architectural review before the visual/game-feel redesign.