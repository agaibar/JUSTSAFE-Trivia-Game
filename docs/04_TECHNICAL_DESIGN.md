# JUSTSAFE Serious Game

# Technical Design Document (TDD)

## Responsive Progressive Web Application (PWA)

Technical Architecture Specification for MVP Implementation


---

# Document Control

- **Document Version:** 2.1.0
- **Status:** Approved Technical Architecture Specification
- **Target Release:** Progressive Web Application (PWA) MVP
- **Reference Specification:** docs/03_SDD.md


## Architectural Guidance Note

All TypeScript interfaces, state data structures, folder structures and code examples provided in this document represent architectural guidance.

They describe the intended structural contracts of the application and may evolve naturally during implementation.

Implementation decisions should prioritise maintainability, simplicity and MVP validation over premature technical complexity.


---

# 1. Frontend Technology Stack & Tooling Decisions

To satisfy the requirements of playability, usability, cross-device responsiveness, accessibility and future extensibility, the MVP will use the following technology stack:


| Layer | Technology Choice | Purpose |
|---|---|---|
| Framework | React 18+ with TypeScript | Component-based UI and type safety |
| Build Tooling | Vite | Fast development and production bundling |
| UI Components | shadcn/ui with Radix primitives | Accessible reusable components |
| Styling | Tailwind CSS + CSS Variables | Responsive design and visual tokens |
| PWA | vite-plugin-pwa | Manifest and service worker support |
| Testing | Vitest + Testing Library | Logic, component and accessibility testing |
| E2E Testing | Playwright | Complete gameplay validation |


---

# 1.1 React with TypeScript

## Choice

React 18+ with TypeScript.


## Rationale

TypeScript provides:

- strong typing for questions, categories and difficulty levels;
- safer state management;
- maintainable component development;
- clearer future backend integration.


React provides:

- reusable components;
- declarative UI development;
- mature ecosystem;
- suitability for responsive web applications.


The MVP remains fully independent from backend infrastructure.


---

# 1.2 UI Component Approach: shadcn/ui

## Choice

shadcn/ui using Radix UI primitives.


## Rationale

shadcn/ui provides:

- accessible components;
- WAI-ARIA compatible behaviour;
- keyboard navigation support;
- focus management;
- reusable UI foundations.


Components remain owned by the project and can be customised.

The implementation should maintain:

- WCAG 2.2 alignment;
- minimum 44x44px touch targets;
- high contrast support;
- clear focus indicators.


---

# 1.3 Styling Approach: Tailwind CSS

## Choice

Tailwind CSS with CSS Variables for design tokens.


## Purpose

Tailwind provides:

- responsive layouts;
- consistent spacing;
- rapid UI iteration;
- maintainable styling.


CSS variables will manage:

- colours;
- contrast modes;
- typography;
- theme adaptation.


---

# 2. Visual Design & Gamification Principles

JUSTSAFE Trivia Game must be designed as a serious game, not as a traditional educational questionnaire.

The experience should combine climate learning with engaging game mechanics.


## 2.1 Visual Identity Principles

The design should balance:


## Kahoot-like engagement

Inspired by:

- clear question cards;
- immediate feedback;
- strong visual hierarchy;
- simple interaction patterns.


## Duolingo-like progression

Inspired by:

- visible progress;
- category development;
- milestones;
- achievement feeling.


## Resilience Kit Visualisation

The Resilience Kit should provide:

- collectible visual elements;
- progress indicators;
- achievement feedback;
- sense of personal development.


## Accessibility-first Game Design

The visual system must support:

- elderly users;
- users with disabilities;
- different digital literacy levels.


Principles:

- large interactive elements;
- readable typography;
- generous spacing;
- simple layouts;
- optimistic and empowering visual language;
- reduced cognitive load.


Animations must respect:

```css
prefers-reduced-motion


---

# 3. Backend Foundation (added 2026-10-27)

Direction recorded in 01_PROJECT_DECISIONS/MVP_DECISIONS.md §9 (Django REST Framework; SQLite for development; PostgreSQL later). Only the foundation exists; gameplay does not use it.


```text
React/Vite PWA (justsafe-trivia-app/)
      ↓  /api/…  (JSON over HTTP)
Django REST API (backend/)
      ↓
SQLite (development and tests) → PostgreSQL later (shared / deployed)
```


## Responsibilities

- **Frontend:** the whole game — interface, game rules (pure, in src/core), content loading (src/services/contentService.ts), accessibility settings stored on the device. It keeps working with no backend.
- **Backend:** the API and the data that must outlive a browser tab or be shared — later accounts (guest and email), players, saved games, progress, Resilience Kit, multi-device sessions.
- **SQLite:** a local file, no server to install; enough to build and test the API. Not the shared or final database.
- **PostgreSQL:** expected for any deployed or shared backend (later phase).
- **Authentication and persistent game data:** accounts (email + optional profile), session authentication + CSRF, saved finished games and derived statistics — backend done in phase A (2026-10-27, pending review), frontend in phase B. Development data only until the personal-data review (MVP_DECISIONS.md §9).


## Current state

- `backend/` (repository root, beside the frontend): Django 5.2 LTS project `config/`; apps `api/` (`GET /api/health/`, public), `accounts/` (User, Profile, auth endpoints) and `games/` (saved games, statistics). JSON, session authentication; everything private except health and the auth endpoints. Data model and endpoints: backend/README.md. Tests: `python manage.py test`.
- Frontend: `src/services/apiClient.ts` (the only place that knows the API address: `VITE_API_BASE_URL`, default `/api`) and `src/services/backendHealth.ts` (never throws; "ok" or "unavailable"). The game itself never calls them.
- Accounts in the frontend (phase B, 2026-10-27, pending review): `src/account/` (account state — checking, unavailable, guest, authenticated — its texts and rules, the provider, and saving finished games) and `src/components/account/` (Sign in / Create account, Profile with photo, statistics and recent games, the header and Welcome entries, the "could not be saved" notice). Account screens are dialogs over any screen, so they never interrupt a game. A guest sends nothing: the session is only checked at start-up on a device where someone signed in before, or when Sign in is opened. A finished game is sent in the background (`src/services/finishedGame.ts`: Player 1's results per category, never names or answers) only to the account that started it, with one automatic retry; the result never waits for it. With the backend stopped, the game works exactly as before and the account features say they are unavailable.
- Development: the Vite server forwards `/api` to the backend (`BACKEND_URL`, default http://localhost:8000), so the browser needs no cross-origin access. Cross-origin (CORS) settings are decided with deployment.
- How to run and check it: backend/README.md.
- Email verification and password reset (2026-10-27, pending review): Django's token mechanism, links in the URL fragment (`#verify-email/…`, `#reset-password/…`) handled by the account provider and `src/components/account/EmailLinkPanel.tsx`; unverified accounts are not blocked. Email delivery (console, file or SMTP) and links are configured through environment variables. Details and manual test steps: backend/README.md.


## Multiplayer foundation (phase C0, 2026-10-27, validated on a real phone over the LAN)

Django serves ASGI through Daphne; Django Channels carries WebSockets under `/ws/` (forwarded by Vite like `/api`); an in-memory channel layer by default, Redis only by `REDIS_URL`. `ws/health/` proves the realtime path. The server's rules (`backend/play/rules/`, pure Python) and the frontend's TypeScript rules must pass the same cases in `shared/rule-scenarios/`. Local-network testing: `scripts/lan-dev.ps1`, `npm run dev:lan`, `/connection-check` (development only). Full design and phases: 01_PROJECT_DECISIONS/MULTIPLAYER_TECHNICAL_DESIGN.md.

## Multiplayer rooms and lobby (phase C1, 2026-10-27, pending review)

The `play` app stores rooms (`Room`, `Participant`, `Connection`); the database is the source of truth and every change bumps the room's version. Creating, joining and leaving are REST (`/api/rooms/…`, guests welcome, a signed-in player is linked to the account); the lobby is live over `ws/rooms/<code>/` (the device identifies with its token, then heartbeats; the host starts). The join link and its QR come from `DJANGO_FRONTEND_URL` (`<frontend>/#join/<CODE>`), so no address is written in the code. Frontend: `src/multiplayer/` (codes, device tokens, lobby texts, room state, socket manager), `src/hooks/useRoom.ts`, the views Create a room / Join a room / Room. Decisions: MULTIPLAYER_TECHNICAL_DESIGN.md §14.2.

## Implemented now (development and testing)

React/Vite PWA frontend · Django REST Framework backend · SQLite · email accounts with an optional profile (display name, photo, country, birth year) · guest play with no backend at all · session authentication with CSRF · saved finished games · statistics (absolute counts) and recent games · account deletion · email verification · password reset · email configuration through environment variables (Mailpit as the local development inbox) · unverified accounts allowed to play · confirmed sign-out.

## Future / production (not done)

PostgreSQL · production settings and security hardening (HTTPS, secure cookies, hosts, CORS if needed) · rate limiting with a shared store across processes · the final email provider (production SMTP, sending domain, a task queue for sending) · definitive storage for profile images (object storage) · deployment, domain and HTTPS · the personal-data review before a real pilot · full internationalisation (English, Greek, Slovak at least; texts already kept in one place per side) · Multiple Devices play (rooms, QR or join codes, synchronisation; tested first on a local network).
