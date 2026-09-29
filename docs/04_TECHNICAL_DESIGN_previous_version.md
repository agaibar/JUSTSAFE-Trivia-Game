# Technical Design Document (TDD)
## JUSTSAFE Serious Game – Responsive Web Application
*Minimum Technical Architecture for the Playable Web Prototype and MVP*

---

## Document Control
- **Document Version:** 1.1.0
- **Status:** Proposed Technical Architecture Baseline (Updated with Project Preferences)
- **Target Release:** Responsive Web Application (Prototype / MVP)
- **Reference Specification:** [docs/SDD.md](file:///c:/Adrián/JUSTSAFE%20APP%20-ANTIGRAVITY/docs/SDD.md) (v1.1.0)

---

## 1. Recommended Frontend Technology Stack

To satisfy the core requirements of playability, usability, cross-device responsiveness, and day-one WCAG 2.2 accessibility without unnecessary overhead—and aligned with organizational development standards—the following lightweight frontend stack is selected:

```
+-------------------------------------------------------------------------------+
|                            RECOMMENDED WEB STACK                              |
+----------------------+--------------------------+-----------------------------+
| Layer                | Technology Choice        | Core Purpose                |
+----------------------+--------------------------+-----------------------------+
| Framework            | React 18+ with TypeScript| Component UI & type-safety  |
| Build Tooling        | Vite                     | Fast development & bundling |
| UI Component Approach| shadcn/ui (Radix Primitives)| Accessible, robust UI base |
| Styling Approach     | Tailwind CSS (with Tokens)| Utility-first, responsive,  |
|                      |                          | high-contrast design system |
| Testing              | Vitest + Testing Library | Unit, logic & a11y tests    |
+----------------------+--------------------------+-----------------------------+
```

### 1.1 Framework: React with TypeScript
- **Choice:** React 18+ with TypeScript.
- **Rationale:**
  - **Type Safety for Content & State:** TypeScript enforces strict typing for the question model (categories, difficulty levels, pilot tags) and game state transitions, catching data inconsistencies at compile time.
  - **Component Reusability & Standards:** React provides an established, declarative component model familiar across the organization.
  - **Zero Backend Dependency for MVP:** React compiles to pure static HTML, CSS, and JavaScript, deployable on any static hosting environment with zero server maintenance.

### 1.2 UI Component Approach: shadcn/ui
- **Choice:** shadcn/ui (leveraging headless Radix UI primitives).
- **Rationale:**
  - **Avoid Reinventing the Wheel:** Rather than writing custom accessible modals, dialogs, progress bars, and focus traps from scratch, shadcn/ui provides pre-built, production-tested components based on Radix UI.
  - **Code Ownership & Customization:** Unlike heavy component libraries distributed as opaque npm packages, shadcn/ui components live directly inside the project codebase (`src/components/ui/`). They can be tailored directly to meet strict WCAG 2.2 requirements (e.g., enforcing 44×44px touch targets and high-contrast color tokens).
  - **No Unnecessary UI Dependencies:** Avoids installing multiple disparate widget libraries; all core UI needs (buttons, dialogs, cards, badges, progress bars) are met with a single unified, lightweight approach.

### 1.3 Build Tooling: Vite
- **Choice:** Vite.
- **Rationale:**
  - **Speed & Simplicity:** Instant dev-server startup with Hot Module Replacement (HMR) and optimized Rollup production bundling.
  - **Zero Complex Configuration:** Out-of-the-box support for TypeScript, modern CSS, and static JSON asset imports without complex bundler pipelines.
  - **Lightweight Footprint:** Generates clean, tree-shaken static assets with minimal bundle size, ensuring fast initial page loads on low-bandwidth connections.

### 1.4 Styling Approach: Tailwind CSS (shadcn/ui Standard)
- **Choice:** Tailwind CSS configured with CSS Variables for Design Tokens.
- **Rationale:**
  - **Built-in Responsive Design:** Ergonomic breakpoint prefixes (`sm:`, `md:`, `lg:`) make multi-device layouts (mobile, tablet, desktop/projector) straightforward to implement and maintain.
  - **Accessibility by Design:** Enables direct enforcement of WCAG 2.2 contrast ratios, explicit minimum touch target sizes (`min-h-[44px] min-w-[44px]`), and distinct `:focus-visible` focus rings.
  - **Predictable Theming:** CSS variables wired through Tailwind enable effortless toggling of high-contrast modes and font scaling without stylesheet duplication.
  - **Zero Runtime Performance Overhead:** All styles are purged and compiled ahead of time into a tiny, static CSS file.

### 1.5 Architecture Strategy Regarding Future Backend (Django)
- **Current MVP Scope:** **No backend is introduced at this stage.** The current MVP does not require authentication, user accounts, databases, server-side persistence, a CMS, online multiplayer, or analytics infrastructure.
- **Decoupled Design for Future Django Extensibility:** The frontend data layer is designed behind a clean service/loader abstraction (`src/services/questionService.ts`). In the current MVP, this service loads static JSON files locally. If the project later requires a **Django backend** (e.g., via Django REST Framework for centralized content management, user accounts, persistence, analytics, or Task 5.4 LMS integration), the frontend can seamlessly switch to remote API endpoints without modifying the UI components or the core game engine.

---

## 2. Project Structure

A modular, clean directory structure strictly separates **presentation (UI)**, **domain logic (Engine)**, and **content (Data)**, while adhering to the standard shadcn/ui layout:

```
src/
├── assets/                  # Static media, icons, and SVG illustrations
├── content/                 # Static question bank and content definitions
│   ├── questions/           # Modular question sets (JSON or TS data modules)
│   │   ├── agora-adapted/   # Vetted questions adapted from AGORA Quiz
│   │   ├── consortium-new/  # Newly authored partner questions
│   │   └── prototype-seed/  # Lightweight seed questions for prototype runs
│   ├── categories.ts        # The 6 confirmed category definitions & metadata
│   └── locales/             # UI text localization dictionaries (en, sk, el)
├── core/                    # Pure domain logic (framework-agnostic)
│   ├── gameState.ts         # State machine / reducer for game flow
│   ├── gameEngine.ts        # Question filtering, shuffling, answer evaluation
│   └── resilienceKit.ts     # Reward / kit progression calculation logic
├── components/              # Reusable UI & presentation components
│   ├── ui/                  # shadcn/ui base primitives (button, card, dialog, badge, progress)
│   ├── common/              # Game-specific compound components (OptionCard, A11yAnnouncer)
│   ├── layout/              # Header, Footer, ViewContainer, ResponsiveGrid
│   ├── views/               # Screen-level views
│   │   ├── WelcomeView.tsx  # Game introduction & start view
│   │   ├── SetupView.tsx    # Mode, difficulty, category selection
│   │   ├── GameplayView.tsx # Question display & active interaction
│   │   ├── FeedbackView.tsx # Post-answer explanation & practical takeaway
│   │   ├── ResultsView.tsx  # Final score summary & kit reveal
│   │   └── KitOverviewView.tsx # Resilience Kit showcase & tips review
│   └── facilitator/         # Facilitator-specific controls & notes bar
├── hooks/                   # Custom hooks (e.g., useGameEngine, useA11yAnnouncer)
├── lib/                     # Standard utility functions
│   └── utils.ts             # shadcn/ui `cn` helper (clsx + tailwind-merge)
├── services/                # Decoupled data access layer
│   └── questionService.ts   # Question loader (loads static JSON now; future Django API adapter)
├── types/                   # Centralized TypeScript definitions
│   ├── question.ts          # Question, Category, Difficulty, and Tag types
│   ├── game.ts              # SessionState, GameMode, and Answer types
│   └── resilienceKit.ts     # Kit item and progression types
├── utils/                   # Helper functions (shuffling, formatting)
├── App.tsx                  # Root application component & view coordinator
├── main.tsx                 # Application entry point
└── index.css                # Global styles, Tailwind directives, CSS variable tokens
```

### 2.1 Architectural Separation
- **`core/` (Game Logic):** Contains 100% pure TypeScript functions and state reducers. It has zero knowledge of the DOM or React, making it easily testable via unit tests.
- **`content/` (Content Layer):** Contains static data files (JSON/TS) for questions and localized strings. Updating or adding questions does not touch application or UI code.
- **`services/` (Data Abstraction):** Provides a clean boundary for question retrieval. Reads local files today; can cleanly point to a future Django REST API tomorrow.
- **`components/ui/` (shadcn/ui Primitives):** Accessible, themeable UI building blocks adapted for project accessibility standards.
- **`components/views/` (Presentation Views):** React views that render game states and handle user interactions.

---

## 3. Core Application Architecture

```mermaid
flowchart TD
    subgraph UI_Layer [Presentation Layer]
        V_Welcome[Welcome View]
        V_Setup[Setup View]
        V_Play[Gameplay View]
        V_Feedback[Feedback View]
        V_Results[Results View]
        V_Kit[Kit Overview View]
    end

    subgraph Shadcn_Base [Accessible UI Primitives]
        Shadcn_Btn[Button / Badge / Progress]
        Shadcn_Dialog[Dialog / Modal / Card]
    end

    subgraph Coordinator [View & Interaction Coordinator]
        AppCoordinator[Active View Controller]
    end

    subgraph Core_Engine [Core Game Engine / State Machine]
        Reducer[Game State Reducer]
        State[(Game Session State)]
        Evaluator[Answer Evaluator]
        KitCalculator[Resilience Progression Engine]
    end

    subgraph Data_Abstraction [Data Access Layer]
        QService[questionService.ts]
        Q_Static[(Static JSON Content Bank)]
        Q_Django[(Future Django REST API)]
    end

    AppCoordinator --> UI_Layer
    UI_Layer --> Shadcn_Base
    UI_Layer -->|Dispatches Actions| Reducer
    Reducer --> State
    State -->|Drives View| AppCoordinator
    
    QService -->|Current: Local Files| Q_Static
    QService -.->|Future Extension| Q_Django
    QService -->|Filtered Question Queue| Reducer
    Evaluator --> Reducer
    KitCalculator --> Reducer
```

### 3.1 Game State Machine
The entire game lifecycle is governed by a predictable, deterministic state machine (implemented via a standard reducer pattern):

```
[SETUP] ──(START_GAME)──> [QUESTION_ACTIVE] ──(SELECT_OPTION)──> [ANSWER_SELECTED]
                                                                        │
                                                                 (SUBMIT_ANSWER)
                                                                        │
                                                                        ▼
[RESULTS] <──(COMPLETE_SESSION)── [FEEDBACK_ACTIVE] <───────────────────┘
    │                                     │
    └──(VIEW_KIT / RESTART)───────────────┴──(NEXT_QUESTION)──> [QUESTION_ACTIVE]
```

#### State Definition:
```typescript
type GameView = 'WELCOME' | 'SETUP' | 'GAMEPLAY' | 'FEEDBACK' | 'RESULTS' | 'KIT_OVERVIEW';

interface GameSessionState {
  currentView: GameView;
  mode: 'Individual' | 'Team' | 'Facilitator';
  difficulty: 'Basic' | 'Challenge';
  selectedCategory: string | 'Mixed';
  questions: Question[];
  currentIndex: number;
  selectedOptionIndex: number | null;
  isAnswerSubmitted: boolean;
  score: number;
  answersHistory: UserAnswer[];
  unlockedKitItemIds: string[];
}
```

### 3.2 Unified Engine Across All 3 Modes
A single core game engine serves **Individual**, **Team**, and **Facilitator** modes. Mode differences are handled strictly as presentation-layer behavior modifiers:

| Game Mode | Interaction Behavior on Option Select | Submission Mechanism | Facilitator Controls Visible? |
| :--- | :--- | :--- | :--- |
| **Individual** | Selects answer card; direct submission allowed or automatic on click. | Immediate single-click submission. | No |
| **Team** | Highlights candidate option for group discussion using shadcn/ui Card/Button states. | Explicit **"Confirm Team Choice"** button required before evaluation. | No |
| **Facilitator** | Facilitator or group discusses options. Answers remain unrevealed. | Facilitator controls the **"Reveal Answer"** and **"Advance"** triggers via facilitator toolbar. | Yes (control bar to pause, reveal explanation, toggle notes) |

*Rationale:* Centralizing question evaluation, scoring, and progression in a single engine eliminates code duplication, guarantees identical pedagogical outcomes, and minimizes testing surface area.

### 3.3 Navigation & View Coordination
- **Lightweight State-Driven Navigation:** Rather than introducing a complex client-side routing library, the application switches views based on `currentView` in the game state.
- *Rationale:* For a serious game with a sequential flow (Welcome $\to$ Setup $\to$ Play $\to$ Feedback $\to$ Results), state-driven rendering avoids URL synchronization bugs, eliminates 404 routing errors on static file hosts, and simplifies kiosk/facilitator projection setups.

---

## 4. Question & Content Architecture

### 4.1 Question Storage Format
Questions are stored as static, human-readable JSON files adhering to a strict TypeScript schema:

```typescript
interface Question {
  id: string;                                // e.g. "CS-BAS-001"
  category:                                  // One of the 6 confirmed categories
    | "Climate Science"
    | "Extreme Weather"
    | "Prepare & Act"
    | "Daily Life"
    | "Society & Rights"
    | "Myths vs Reality";
  difficulty: "Basic" | "Challenge";          // The 2 confirmed levels
  prompt: string;                            // The question text
  options: [string, string, string, string]; // Typically 4 distinct choices
  correctOptionIndex: number;                // Index of valid option (0 to 3)
  explanation: string;                       // Scientific/pedagogical rationale
  practicalTakeaway?: string;                // Actionable real-world safety tip
  pilotTags?: string[];                      // Context tags (e.g., ["demo4:zilina", "hazard:floods"])
  sourceCitation?: string;                   // Reference source (e.g., "IPCC AR6")
  rewardId?: string;                         // Associated Resilience Kit reward identifier
}
```

### 4.2 Representation of Categories and Difficulty Levels
- **Categories (6):** Standardized string union types matching the SDD verbatim. Category metadata (icon asset, color tokens, description) is defined in a separate `categories.ts` lookup table.
- **Difficulty Levels (2):** `"Basic"` and `"Challenge"`. Filtering functions select questions by checking equality against the active configuration.

### 4.3 Demo 4 Contextualization via Question Tagging
- Rather than maintaining separate game builds for Demo 4a (Žilina) and Demo 4b (Chios), questions carry metadata tags in `pilotTags`:
  - Žilina focus: `["demo4:zilina", "hazard:floods", "hazard:heatwaves", "context:rural"]`
  - Chios focus: `["demo4:chios", "hazard:heatwaves", "hazard:urban_heat", "context:school"]`
- In the setup view or preset menu, selecting a pilot context simply filters the question pool by tag, while the game engine and UI remain completely unmodified.

### 4.4 Continuous Expansion Beyond 600 Questions
- Questions are organized modularly into separate files (e.g., partitioned by category: `climate-science.json`, `extreme-weather.json`, etc.).
- A central aggregator module combines them into the available question bank.
- Adding 10, 50, or 500 new questions requires only appending entries to the JSON data files. **Zero gameplay code or component logic needs to be rewritten.**
- Automated JSON schema validation in the test suite ensures that newly added questions conform to all required fields before merging.

---

## 5. Accessibility Architecture (WCAG 2.2 & shadcn/ui Alignment)

Accessibility is treated as an architectural foundation embedded directly into shadcn/ui-based components:

```
+-------------------------------------------------------------------------------+
|                         ACCESSIBILITY ARCHITECTURE                            |
+----------------------+--------------------------------------------------------+
| Requirement          | Implementation Strategy                                |
+----------------------+--------------------------------------------------------+
| Semantic Foundation  | Radix UI primitives under shadcn/ui provide native     |
|                      | roles, keyboard focus traps, and ARIA attributes       |
| Focus Management     | Prominent :focus-visible rings (min 2px solid with     |
|                      | contrasting offset), logical tab order                 |
| Screen Reader Audio  | Dedicated hidden <div aria-live="polite"> announcer    |
|                      | for question loading, answer evaluation, and score     |
| Touch Ergonomics     | All shadcn/ui cards and buttons adapted with explicit  |
|                      | min-h-[44px] min-w-[44px] tap target dimensions        |
| High Contrast Visuals| Minimum 4.5:1 text contrast; state never indicated by  |
|                      | color alone (always paired with icons ✓/✗ and labels)  |
| Motion Sensitivity   | CSS media query @media (prefers-reduced-motion: reduce)|
|                      | disables decorative transitions automatically          |
+----------------------+--------------------------------------------------------+
```

### 5.1 Reusable Accessible Components
- **`OptionCard` (built with shadcn/ui Card + Button semantics):** Includes `aria-checked` / `aria-pressed` states, clear typography, and explicit check/cross icons upon submission.
- **`A11yLiveAnnouncer`:** A lightweight React component connected to a hook (`announce("Question 2: Climate Science. ...")`) that immediately informs screen reader users of state transitions without visual intrusion.

### 5.2 Accessibility Preferences
- **System Preference Detection:** Automatically respects system-level `prefers-reduced-motion` and `prefers-contrast`.
- **User Toggles:** A persistent, accessible header control provides an immediate **High Contrast Mode** toggle and **Text Sizing** adjustment (Standard / Large). These apply class hooks to the root document element (`<html class="high-contrast">`), adjusting CSS variables without layout breakage.

---

## 6. Resilience Kit Architecture

### 6.1 State Representation
In alignment with the SDD, the Resilience Kit is modeled as a clean, decoupled data state tracking learning progression:

```typescript
interface ResilienceKitState {
  unlockedItemIds: string[];                 // Array of earned item identifiers
  categoryProgress: Record<string, number>;  // Completed question count per category
  totalCorrectAnswers: number;
}
```

### 6.2 Decoupling Mechanics from Visual Assets
- **Logic:** When an answer is evaluated as correct, the engine checks whether a kit reward is triggered (either associated with that specific question via `rewardId` or by milestone count) and appends the ID to `unlockedItemIds`.
- **Presentation:** The specific visual designs, icons, badges, or physical inventory artwork are stored as separate data records rendered using shadcn/ui Badges and Cards. The UI simply renders whatever unlocked items exist in state.
- *Rationale:* This ensures game progression logic can be verified and tested immediately in the prototype, without waiting for final graphical assets or finalized reward design.

---

## 7. Responsive Architecture

The web application utilizes a fluid, mobile-first responsive layout powered by Tailwind CSS and shadcn/ui:

```
+-------------------------------------------------------------------------------+
|                           RESPONSIVE BREAKPOINTS                              |
+--------------------+---------------------+------------------------------------+
| Viewport Category  | Width Range         | UI Adaptation                      |
+--------------------+---------------------+------------------------------------+
| Mobile Browser     | 320px – 767px       | - Single-column vertical stack     |
|                    |                     | - Sticky top progress bar (shadcn) |
|                    |                     | - Full-width thumb-friendly buttons|
|                    |                     | - Minimum 44px touch targets       |
+--------------------+---------------------+------------------------------------+
| Tablet Browser     | 768px – 1023px      | - Max reading container (720px)    |
|                    |                     | - 2-column or fluid card grids     |
|                    |                     | - Comfortable tabletop touch reach |
+--------------------+---------------------+------------------------------------+
| Desktop / Projector| 1024px and wider    | - Centered container (max 960px)   |
|                    |                     | - High-contrast enlarged fonts     |
|                    |                     | - Facilitator toolbar docked at    |
|                    |                     |   bottom or sidebar                |
+--------------------+---------------------+------------------------------------+
```

### 7.1 Viewport Ergonomics
- Responsive typography uses fluid scaling (`clamp()`) to ensure questions remain legible whether viewed on a 5-inch smartphone or a 75-inch classroom projector.
- Flexible layouts avoid fixed-pixel dimensions, guaranteeing that zooming up to 200% (WCAG requirement) does not cause text truncation or horizontal overflow.

---

## 8. Testing Approach

A lightweight, high-confidence testing pyramid focused on correctness, game flow, and accessibility:

```
          / \
         / E2E \       Playwright: 5-question game flow smoke test
        /-------\
       /  A11y   \     axe-core automated audits + keyboard checklist
      /-----------\
     / Component   \   Testing Library: option selection, modal reveals
    /---------------\
   /   Unit (Core)   \ Vitest: state reducer, scoring, question filters
  /-------------------\
```

### 8.1 Core Logic Unit Testing (Vitest)
- Test game state transitions (Setup $\to$ Question $\to$ Feedback $\to$ Results).
- Test question filtering by category, difficulty, and pilot tags.
- Test score calculation and Resilience Kit unlock progression.
- Test question bank integrity (valid JSON schema, no missing correct answers, no empty takeaways).

### 8.2 Component & Interaction Testing (React Testing Library)
- Verify that clicking an option in **Individual mode** initiates submission.
- Verify that **Team mode** requires explicit confirmation.
- Verify that **Facilitator mode** properly hides/reveals answers upon facilitator action.

### 8.3 Accessibility Testing
- **Automated Scanning:** Run `@axe-core/react` or `vitest-axe` on rendered views to catch contrast and ARIA omissions during development.
- **Keyboard Navigation Verification:** Test that every view can be fully operated using `Tab`, `Enter`, and `Space`.

### 8.4 Basic End-to-End Game Flow Test
- A single, automated Playwright smoke test that completes a 5-question session from the landing screen to the results view, verifying zero console errors and successful score tallying.

---

## 9. Architectural Summary

### A. Confirmed Technical Decisions
1. **Application Type:** Responsive Web Application running entirely client-side.
2. **Core Tech Stack:** React 18+ with TypeScript, Vite build tool, **shadcn/ui** for UI components, and **Tailwind CSS** as part of the shadcn/ui approach.
3. **Architecture:** Decoupled architecture separating pure domain engine (`core/`), presentation views (`components/`), UI primitives (`components/ui/`), and static content (`content/`).
4. **Data Access Abstraction:** `services/questionService.ts` isolates question loading so the frontend is completely decoupled from storage specifics (local static JSON today, ready for future Django REST API endpoints without UI rework).
5. **No Backend for MVP:** No Django backend, database, authentication, user accounts, server-side persistence, CMS, multiplayer, or analytics at this stage.
6. **Game Modes:** Single unified state machine driving Individual, Team, and Facilitator modes via UI interaction modifiers.
7. **Content Format:** Modular static JSON question bank with metadata tagging for Demo 4 contexts (Žilina and Chios).
8. **Accessibility Standard:** WCAG 2.2 Level AA compliance built directly into shadcn/ui components (Radix accessibility primitives, visible focus rings, minimum 44×44px touch targets, ARIA live regions).

### B. Remaining Technical Decisions
1. **Client-Side Persistence Detail:** Deciding whether Resilience Kit progression should reset on tab refresh (pure in-memory for zero footprint during shared classroom use) or optionally persist via browser `localStorage`.
2. **Localization Integration Utility:** Choosing between a lightweight custom hook vs. a dedicated minimal library (e.g., `i18next`) when loading Slovak and Greek translation files.
3. **Question Schema Validation Tooling:** Selection of a lightweight runtime validator (e.g., Zod) for verifying community/partner question files during development.

### C. Decisions That Can Safely Be Postponed
1. **Django Backend Integration:** Integrating a Django REST Framework backend (for centralized database, user accounts, CMS, analytics, or Task 5.4 LMS integration) is deferred to a future phase if server-side capabilities become necessary.
2. **Android / iOS Packaging & Distribution:** All Capacitor/React Native/App Store packaging is deferred to a future project phase, as contractually planned in the GA.
3. **Offline PWA / Service Worker Caching:** Advanced offline service workers can be added in a later optimization step once core web playability is validated.
4. **Full Content Management System (CMS):** Dynamic web CMS for partner authoring is out of scope; modular file-based authoring fully suffices for the prototype and first complete release.
