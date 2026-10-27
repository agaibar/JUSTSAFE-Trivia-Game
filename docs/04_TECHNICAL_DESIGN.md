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
- **Authentication and persistent game data:** later phases (accounts + minimal persistence next).


## Current state

- `backend/` (repository root, beside the frontend): Django 5.2 LTS project `config/` and app `api/` with `GET /api/health/` → `{"status": "ok", "database": "ok"}` (503 if the database is unreachable). JSON only, no authentication yet. Tests: `python manage.py test`.
- Frontend: `src/services/apiClient.ts` (the only place that knows the API address: `VITE_API_BASE_URL`, default `/api`) and `src/services/backendHealth.ts` (never throws; "ok" or "unavailable"). Nothing in the game calls them yet.
- Development: the Vite server forwards `/api` to the backend (`BACKEND_URL`, default http://localhost:8000), so the browser needs no cross-origin access. Cross-origin (CORS) settings are decided with deployment.
- How to run and check it: backend/README.md.
