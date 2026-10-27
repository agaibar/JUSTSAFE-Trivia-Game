# Development Plan Document
## JUSTSAFE Serious Game – Progressive Web Application (PWA)
*Implementation Roadmap & Milestone Guide for Development*

---

## Document Control
- **Document Version:** 1.1.0
- **Status:** Approved Implementation Roadmap
- **Target Release:** Progressive Web Application (PWA) MVP
- **Reference Specifications:**
  - [docs/00_JUSTSAFE_Trivia_Project_Context.md](file:///c:/Adrián/JUSTSAFE%20APP%20-ANTIGRAVITY/docs/00_JUSTSAFE_Trivia_Project_Context.md.md)
  - [docs/01_PRD_MVP.md](file:///c:/Adrián/JUSTSAFE%20APP%20-ANTIGRAVITY/docs/01_PRD_MVP.md.md)
  - [docs/02_GAME_DESIGN.md](file:///c:/Adrián/JUSTSAFE%20APP%20-ANTIGRAVITY/docs/02_GAME_DESIGN.md.md)
  - [docs/03_SDD.md](file:///c:/Adrián/JUSTSAFE%20APP%20-ANTIGRAVITY/docs/03_SDD.md.md) (v2.0.0)
  - [docs/04_TECHNICAL_DESIGN.md](file:///c:/Adrián/JUSTSAFE%20APP%20-ANTIGRAVITY/docs/04_TECHNICAL_DESIGN.md.md) (v2.1.0)

---

## 1. Development Principles

To ensure predictable software quality, rapid iteration, and maintainability, all development activities must adhere to six core principles:

1. **Build Progressively:**
   - Create the smallest working version first.
   - Implementation must proceed in small, controlled, sequential steps.
   - Build component by component (e.g. core engine before UI views; state machine before complex components).
   - Large, unverified automatic code generation must be strictly avoided.

2. **Avoid Premature Complexity:**
   - Do not introduce backend infrastructure, databases, user authentication, CMS portals, or analytics tools before MVP validation.
   - The MVP scope is strictly locked to a zero-backend, guest-access Progressive Web Application.
   - *Update 2026-10-27 (phase C):* Multiplayer (Multiple Devices) is being built in phases C0–C6 (01_PROJECT_DECISIONS/MULTIPLAYER_TECHNICAL_DESIGN.md); C0 (realtime foundation, local-network testing, shared rule scenarios) is implemented and validated, including on a real phone over the local network; C1 (rooms, lobby, QR, joining) is implemented and under review. The single-device game keeps working without a backend.
   - *Update 2026-10-27:* the backend direction is now decided (MVP_DECISIONS.md §9) and a backend foundation exists in `backend/` (health endpoint only). Gameplay stays frontend-only and must keep working without a backend; accounts and persistence come as separate, reviewed phases.
   - Focus technical effort exclusively on core playability, pedagogical feedback, visual Resilience Kit progression, and WCAG 2.2 accessibility.

3. **Keep Content Independent from Application Logic:**
   - Questions, categories, resilience elements, and localized strings must remain strictly decoupled from game engine rules and UI rendering code.
   - Content updates and expansion (up to 600+ questions) must be possible purely by updating data files without changing application code.

4. **Prioritise Maintainability & Reusable Components:**
   - Leverage React, TypeScript, Tailwind CSS, and shadcn/ui (Radix primitives) to maintain a clean, modular, and accessible component hierarchy.
   - Avoid creating custom interactive components from scratch when tested shadcn/ui primitives exist.

5. **Validate Every Milestone Before Adding New Functionality:**
   - Every phase must end with concrete, empirical validation (running automated unit tests, verifying TypeScript compilation, checking responsive layouts, and inspecting keyboard accessibility).
   - A phase is considered complete *only* when all its validation criteria pass without errors or warnings.

6. **Preserve Future Extension Possibilities:**
   - Design data service interfaces (`services/questionService.ts`) cleanly so a future Django backend, user accounts, cloud persistence, analytics, or Task 5.4 LMS integration can be plugged in seamlessly in later phases without refactoring the frontend game engine or UI views.

---

## 2. Implementation Roadmap (Phases 0 through 8)

```
+-------------------------------------------------------------------------------+
|                           DEVELOPMENT ROADMAP                                 |
+-------------------------------------------------------------------------------+
| Phase 0: Documentation & Architecture Preparation     [COMPLETED]             |
| Phase 1: Project Initialisation (Vite + React + TS + Tailwind + shadcn)       |
| Phase 2: Design System & Application Shell                                    |
| Phase 3: Core Game Engine & State Machine                                     |
| Phase 4: Gameplay Modes (Quiz, Personal Challenge, Facilitator)               |
| Phase 5: Resilience Kit Progression & Rewards                                 |
| Phase 6: Question Repository & Seed Dataset                                   |
| Phase 7: PWA Integration & Deployment                                         |
| Phase 8: Future Extensions (Django Backend, Accounts - Future Scope)           |
+-------------------------------------------------------------------------------+
```

---

### Phase 0: Documentation and Architecture Preparation
- **Objective:** Establish clear, locked product specifications, game design rules, software requirements, technical architecture, and implementation guidelines before writing application code.
- **Main Tasks:**
  - Audit existing project files, Grant Agreement requirements, and Question Repository Protocol.
  - Create baseline Software Design Document (`docs/03_SDD.md`) locking the 4 categories, 2 difficulty levels, 3 game modes, and WCAG 2.2 baseline.
  - Create Technical Design Document (`docs/04_TECHNICAL_DESIGN.md`) specifying React, TypeScript, Vite, Tailwind CSS, shadcn/ui, and PWA strategy.
  - Establish the Development Plan (`docs/05_DEVELOPMENT_PLAN.md`).
- **Expected Result:** A complete, coherent, and approved set of documentation files guiding implementation.
- **Validation Criteria:** All documentation files present, consistent, aligned, and approved.

---

### Phase 1: Project Initialisation
- **Objective:** Initialize a clean, modern, type-safe development workspace with React, TypeScript, Vite, Tailwind CSS, shadcn/ui, and Git source control.
- **Main Tasks:**
  - Initialize Vite project using React + TypeScript template.
  - Configure Tailwind CSS with CSS variables for high-contrast design tokens.
  - Initialize shadcn/ui configuration (`components.json`, `src/lib/utils.ts` `cn` helper).
  - Install base dependencies (lucide-react, clsx, tailwind-merge, Radix primitives).
  - Initialize Git repository, configure `.gitignore`, and create initial commit.
- **Expected Result:** A runnable, blank React + TypeScript + Vite project configured with Tailwind CSS and shadcn/ui conventions.
- **Validation Criteria:**
  - `npm run dev` starts the development server without console errors.
  - `npm run build` generates a clean, type-checked production bundle.
  - A test component using shadcn/ui primitives renders correctly with Tailwind styling.

---

### Phase 2: Design System and Application Shell
- **Objective:** Build the core layout shell, view state coordinator, responsive grid containers, and accessibility design foundations.
- **Main Tasks:**
  - Implement basic project directory structure (`src/core/`, `src/content/`, `src/components/`, `src/services/`, `src/types/`).
  - Create layout shell components (`Header`, `ViewContainer`, `Footer`).
  - Build view state coordinator in `App.tsx` handling view switches (`WELCOME`, `MODE_SELECT`, `SETUP`, `GAMEPLAY`, `FEEDBACK`, `RESULTS`, `KIT_OVERVIEW`).
  - Set up WCAG 2.2 design tokens: minimum 44×44px touch targets (`min-h-[44px] min-w-[44px]`), `:focus-visible` focus rings, high-contrast mode toggle, and `A11yLiveAnnouncer` component (`aria-live="polite"`).
  - Verify layout responsiveness across mobile (320px+), tablet (768px+), and desktop/projector (1024px+) viewports.
- **Expected Result:** A responsive application shell with working navigation between screen placeholders, accessible controls, and responsive layout.
- **Validation Criteria:**
  - Navigating between views works smoothly via state triggers.
  - Keyboard `Tab` navigation reveals high-contrast focus rings on all interactive elements.
  - High-contrast toggle applies root CSS class hook without breaking layouts.
  - Layout scales gracefully up to 200% text zoom without horizontal scrolling or text truncation.

---

### Phase 3: Core Game Engine
- **Objective:** Develop the framework-agnostic domain logic engine for state management, question filtering, answer evaluation, and session scoring.
- **Main Tasks:**
  - Define core TypeScript models in `src/types/` (`question.ts`, `game.ts`, `resilienceKit.ts`).
  - Implement `gameStateReducer.ts` for managing session state transitions (`START_GAME`, `SELECT_OPTION`, `SUBMIT_ANSWER`, `NEXT_QUESTION`, `COMPLETE_SESSION`).
  - Implement `gameEngine.ts` logic for filtering questions by the 4 confirmed categories, 2 difficulty levels, and pilot tags (`pilotTags`).
  - Implement answer evaluation logic (comparing selected option index to correct index).
  - Create data service abstraction `services/questionService.ts` for loading question datasets.
  - Write unit tests for state machine reducer transitions and answer evaluation.
- **Expected Result:** A fully tested, framework-agnostic core game engine that processes questions, evaluates answers, and manages game state deterministically.
- **Validation Criteria:**
  - 100% pass rate on unit tests (`Vitest`) for state transitions and scoring.
  - Engine correctly handles state transitions from setup through final results.

---

### Phase 4: Gameplay Modes
- **Objective:** Build presentation views and UI interaction modifiers for the three confirmed game modes.
- **Main Tasks:**
  - **Quiz Mode View (`GameplayView.tsx` & `FeedbackView.tsx`):** Self-paced question presentation, high-contrast option cards, immediate correctness indicator, scientific explanation, and practical takeaway modal.
  - **Personal Trivia Challenge Mode View:** Challenge selection, category completion goals, and milestone achievement feedback (strictly personal challenge; no online multiplayer/rankings).
  - **Facilitator Mode View (`FacilitatorBar.tsx`):** Educator control bar enabling answer pauses, manual reveal triggers, advance buttons, discussion notes drawer, and presentation font scaling for projectors.
- **Expected Result:** All 3 confirmed game modes fully functional with distinct UI interaction modifiers operating on the single core engine.
- **Validation Criteria:**
  - Quiz mode completes self-paced runs with immediate feedback.
  - Personal Trivia Challenge mode tracks category completion goals.
  - Facilitator mode controls properly hide/reveal answers and scale text for shared screen displays.

---

### Phase 5: Resilience Kit
- **Objective:** Implement the gamification reward and visual progression system.
- **Main Tasks:**
  - Implement `resilienceKit.ts` logic mapping correct answers to category progress and threshold unlocks.
  - Create `ResilienceKitProgress` UI component showing visual progress bars for the 4 Resilience Areas (*Climate Knowledge*, *Adaptation Actions*, *Inclusive Resilience*, *Climate Awareness*).
  - Create `KitOverviewView.tsx` showcasing unlocked virtual resilience elements, badges, and practical takeaways.
  - Connect reward unlock notifications to post-answer feedback modals.
- **Expected Result:** A visual Resilience Kit system that rewards players with unlocked knowledge cards and adaptation actions upon answering correctly.
- **Validation Criteria:**
  - Answering questions correctly increases category progress percentages.
  - Reaching thresholds unlocks kit elements and badges.
  - Unlocked elements appear in the Resilience Kit overview screen.

---

### Phase 6: Question Repository
- **Objective:** Establish the modular static JSON question bank, seed dataset, and dataset validation testing suite.
- **Main Tasks:**
  - Create modular static JSON files in `src/content/questions/` for the 4 categories (`climate-science.json`, `extreme-weather.json`, `climate-justice.json`, `disinformation.json`).
  - Populate a representative seed dataset (20–30 validated questions) covering both difficulty levels (Basic and Challenge) and Demo 4 context tags (`demo4:zilina`, `demo4:chios`).
  - Implement automated dataset validation test suite (`Vitest`) verifying unique IDs, 4 options, valid correct index, non-empty explanations, and correct category/difficulty types.
- **Expected Result:** A validated, modular question bank ready for gameplay, expandable without code changes.
- **Validation Criteria:**
  - All seed question JSON files pass automated validation tests.
  - Questions render with options, explanations, and takeaways without runtime errors.

---

### Phase 7: PWA Integration and Deployment
- **Objective:** Configure Progressive Web Application (PWA) features and deploy the application to a public web URL for pilot testing.
- **Main Tasks:**
  - Configure Web App Manifest (`manifest.webmanifest`) with app icons, standalone display mode, and theme colors.
  - Configure `vite-plugin-pwa` with basic Service Worker caching for static app shell assets and static question JSON sets.
  - Set up static production build (`npm run build`).
  - Deploy static bundle to a public web URL (e.g. Vercel, Netlify, Cloudflare Pages, or GitHub Pages) and generate QR codes for pilot distribution.
  - *Progressive Offline Strategy:* Basic asset caching and installation are primary MVP goals. Full offline optimization and service worker hardening should be introduced progressively and can be refined after initial MVP validation without blocking the first release.
- **Expected Result:** A deployed, publicly accessible PWA reachable via URL or QR code, ready for Demo 4 pilot testing.
- **Validation Criteria:**
  - Public URL loads cleanly on mobile, tablet, and desktop devices.
  - PWA install prompt functions correctly on mobile/tablet browsers.
  - Application operates reliably under standard network conditions with basic offline caching.

---

### Phase 8: Future Extensions (Post-MVP Scope)
- **Objective:** Document the technical roadmap for future project phases beyond the MVP scope.
- **Main Tasks:**
  - Django REST Framework backend integration (REST API endpoints for `/api/questions/`, `/api/sessions/`).
  - User accounts, personal profiles, and cloud progress persistence.
  - Learning management integration (Task 5.4 LMS & Task 3.5 CEP).
  - Analytics dashboard and teacher tracking interfaces.
- **Expected Result:** Clear technical guidance for extending the MVP into a full multi-user platform in future project milestones.
- **Validation Criteria:** Current frontend data abstraction (`services/questionService.ts`) verified to support API integration without UI refactoring.

---

## 3. Summary of Phase Deliverables & Testing Pyramid

```
+-------------------------------------------------------------------------------+
|                         PHASE DELIVERABLES SUMMARY                            |
+-------+-----------------------------+-----------------------------------------+
| Phase | Focus                       | Key Deliverable & Validation            |
+-------+-----------------------------+-----------------------------------------+
|   0   | Documentation               | Approved SDD, TDD, and Development Plan |
|   1   | Setup & Initialisation      | Runnable Vite + React + Tailwind + shadcn|
|   2   | App Shell & Accessibility    | View coordinator, shell layout, WCAG a11y|
|   3   | Core Engine                 | Tested state reducer & answer evaluator |
|   4   | Game Modes                  | Quiz, Challenge & Facilitator views     |
|   5   | Resilience Kit              | Progress tracking & kit unlocks         |
|   6   | Content Repository          | Modular JSON question bank & test suite |
|   7   | PWA & Deployment            | Service worker, manifest, public URL    |
|   8   | Future Extensions           | Django backend migration strategy       |
+-------+-----------------------------+-----------------------------------------+
```
