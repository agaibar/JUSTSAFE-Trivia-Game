# Software Design Document (SDD)
## JUSTSAFE Serious Game – Trivia-Style Climate Resilience & Disaster Risk Education
*Evolving AGORA Quiz into an Engaging Serious Game for Vulnerable Communities*

---

## Document Control
- **Document Version:** 1.1.0
- **Status:** Draft – requirements baseline under review
- **Target Release:** Responsive Web Application (Prototype / MVP)
- **Contractual & Project Source of Truth:**
  - `[GA]` JUSTSAFE Grant Agreement (GAP-101215174, Task 5.1 & Demo 4)
  - `[Confirmed Decision]` WP5 Presentation (14.09.2026) & Project Confirmations
  - `[Meeting Minutes]` AGORA Quiz Meeting Minutes (14.09.2026)
  - `[Demo 4]` Demo 4 Pilot Specifications (Žilina & Chios)

---

## 1. Objective

The primary objective `[GA]` `[Confirmed Decision]` of the **JUSTSAFE** serious game is to transform climate change adaptation (CCA), disaster risk reduction (DRR), and climate justice education into an accessible, engaging, trivia-style serious game that evolves and expands upon the foundational work of **AGORA Quiz**.

### 1.1 Core Mission & Purpose
- **Empower Vulnerable Communities:** Address the climate resilience needs of specific vulnerable and marginalized target groups, with an explicit emphasis on inclusive, equitable engagement.
- **Democratize Climate & Hazard Literacy:** Deliver scientifically sound, practical knowledge covering acute weather extremes, preventive civil protection protocols, and day-to-day sustainable practices.
- **Action-Oriented Pedagogy:** Move beyond passive hazard warnings by pairing immediate feedback with actionable, real-world practical takeaways.
- **Incentivize Preparedness without Climate Anxiety:** Reward learning progress through a visual **Resilience Kit** progression model, fostering proactive agency rather than doomism.
- **Day-One Accessibility & Inclusivity:** Guarantee equitable access for individuals with varied accessibility, mobility, and digital literacy backgrounds.

---

## 2. Project Context & Demonstrator Scope

### 2.1 Horizon Europe JUSTSAFE & Task 5.1
JUSTSAFE is funded under Horizon Europe (Grant Agreement No. 101215174). Under **Task 5.1: Empowering citizens through serious games** `[GA]`:
- Ibercivis (IBER, Task Lead) is tasked with leveraging the gamified mobile application (AGORA Quiz) from the previous AGORA project to create a serious game that educates and raises awareness on climate change and extreme weather events.
- Partner institutions—including UNIZA, UAEGEAN, UGA, EUT, and RCC—collaborate in designing, validating, and testing questions and game flows.
- Task 5.1 contributes directly to **Deliverable D5.1** (*"Development of HBM simulator based serious games and mobile quiz for capacity building"*, Month 30, Lead: UGA/IBER).

### 2.2 Demo 4 Demonstration Contexts `[GA]` `[Demo 4]`
The game serves as a frontline educational tool for **Demonstration 4**, encompassing two distinct pilot settings:

```
+---------------------------------------------------------------------------------------------------+
| DEMO 4a: Žilina Region (Slovakia)              | DEMO 4b: Chios Island / North Aegean (Greece)    |
+------------------------------------------------+--------------------------------------------------+
| - Partners: UNIZA, Žilina Region (ZSK)         | - Partners: University of the Aegean (UAEGEAN),  |
| - Target Group: Elderly people with mobility   |   Chios Municipality                             |
|   disabilities in peri-urban and rural areas   | - Target Group: School communities, secondary &  |
| - Priority Hazards: Floods & Heatwaves         |   university students, and teachers              |
| - Key Context: Limited digital literacy, rural | - Priority Hazards: Heatwaves & Urban Heat       |
|   isolation, high physical vulnerability       |   Island (UHI) effects, coastal vulnerability    |
| - Operational Approach: Facilitator-supported  | - Operational Approach: Classroom educational    |
|   workshops and community center sessions      |   integration, student self-study & team debates |
+---------------------------------------------------------------------------------------------------+
```

### 2.3 Core Common Architecture with Content Layer Contextualization `[Confirmed Decision]`
The underlying software engine and game mechanics must remain **single, common, and reusable across all regions**. Pilot-specific contextualization (e.g., rural flood protocols for Žilina vs. urban heat island dynamics for Chios) is achieved **strictly through the content and question layer** (via tagging, category subsets, or localized question packs), avoiding fragmented or divergent software builds.

---

## 3. Target Users & Vulnerability Focus

JUSTSAFE targets four key groups, centered on the vulnerable populations defined in `[GA]` and `[Demo 4]`:

1. **Older Adults & People with Mobility Disabilities `[Demo 4]`:**
   - Individuals living in rural or peri-urban areas (e.g., Žilina pilot).
   - Often face lower digital literacy, visual or motor impairments, and distinct vulnerabilities during heatwaves or evacuation events.
   - Primary interaction often occurs via a workshop facilitator or in small community gatherings.
2. **School Communities (Students & Educators) `[Demo 4]`:**
   - Secondary and university students and teachers (e.g., Chios pilot).
   - Require engaging, pedagogically sound, and interactive material that fits into curriculum schedules and classroom discussions.
3. **Workshop Facilitators, Trainers & Community Organizers `[Confirmed Decision]`:**
   - Teachers, civil protection volunteers, NGO personnel, and social workers leading group educational sessions.
   - Need dedicated controls to guide group pacing, foster deliberation, and unpack explanations on shared screens or projectors.
4. **General Citizens & Community Teams `[GA]`:**
   - Broader public learners and neighborhood groups seeking practical domestic and community resilience knowledge.

---

## 4. User Needs

| Target Persona | Key Needs | Product Requirement | Traceability |
| :--- | :--- | :--- | :--- |
| **Older Rural Users / Low Digital Literacy** | Simplified controls, legible high-contrast visuals, assistance-ready interface, zero setup overhead. | Facilitator-led mode, large click targets, clear text, minimal friction. | `[Demo 4]` `[Meeting Minutes]` |
| **Students & Youth** | Fast-paced, engaging game loop, modern interaction, clear validation of facts vs. misinformation. | Trivia game format, visual progression, "Myths vs Reality" category. | `[Confirmed Decision]` `[Demo 4]` |
| **Educators & Facilitators** | Presentation control, discussion triggers, flexible session lengths, actionable summaries. | Facilitator Mode, structured practical takeaways, pause/reveal capabilities. | `[Confirmed Decision]` `[Meeting Minutes]` |
| **Collaborative Teams** | Group deliberation, shared decision-making without multiple physical devices. | Single-device Team Mode with consensus-confirm step. | `[Confirmed Decision]` |
| **Users with Diverse Disabilities** | Screen reader operability, keyboard accessibility, scalable UI, non-color status cues. | WCAG 2.2 alignment, semantic HTML, ARIA announcements, focus indicators. | `[GA]` `[Confirmed Decision]` |

---

## 5. Game Modes

The game features **EXACTLY THREE (3)** confirmed game modes `[Confirmed Decision]`. No additional modes may be introduced.

```
+-------------------------------------------------------------------------+
|                               GAME MODES                                |
+-----------------------+-------------------------+-----------------------+
|   1. INDIVIDUAL       |      2. TEAM            |    3. FACILITATOR     |
| - Solo self-study     | - Shared screen / device| - Educator/leader-led |
| - Self-paced flow     | - Collaborative debate  | - Classroom/workshop  |
| - Immediate feedback  | - Explicit confirmation | - Discussion triggers |
+-----------------------+-------------------------+-----------------------+
```

### 5.1 Mode 1: Individual
- **Concept:** A solo player answering questions at their own pace on mobile, tablet, or desktop.
- **Dynamics:** Player selects an option and receives immediate feedback, explanation, practical takeaway, and kit progression.
- **Use Case:** Independent self-assessment, student homework, or personal literacy training.

### 5.2 Mode 2: Team
- **Concept:** A small group of participants (e.g., 2–6 students or community members) playing collaboratively on a single shared device.
- **Dynamics:** Encourages peer discussion and consensus before locking in an answer. Features a distinct confirmation step to avoid accidental submissions.
- **Use Case:** Classroom small-group exercises, library activities, and community workshops.

### 5.3 Mode 3: Facilitator
- **Concept:** An educator, trainer, or community leader driving the session displayed on a shared screen, interactive whiteboard, or projector.
- **Dynamics:** 
  - The facilitator controls question display, timer pacing, and when to reveal the answer.
  - Explanations and practical takeaways serve as structured debriefing prompts for plenary debate.
- **Critical Pilot Role:** Serves as the primary bridge enabling older adults with low digital literacy in rural Žilina to participate meaningfully without being forced to operate personal devices.

---

## 6. Difficulty Levels

The game features **EXACTLY TWO (2)** confirmed difficulty levels `[Confirmed Decision]`. No additional difficulty levels may be introduced.

```
+--------------------------------------------------------------------------+
|                            DIFFICULTY LEVELS                             |
+------------------------------------+-------------------------------------+
|              BASIC                 |              CHALLENGE              |
+------------------------------------+-------------------------------------+
| - Broad accessibility              | - Deeper scientific mechanisms      |
| - Foundational concepts            | - Multi-step emergency protocols    |
| - Essential household safety       | - Policy, rights, & governance      |
| - Clear, plain language            | - Nuanced debunking of fallacies    |
+------------------------------------+-------------------------------------+
```

### 6.1 Basic Level
- **Focus:** Foundational climate facts, immediate household safety, recognizable warning signs, and accessible daily actions.
- **Tone & Vocabulary:** Clear, plain language avoiding dense technical jargon. Must remain accessible to older adults with basic formal schooling as well as young pupils.

### 6.2 Challenge Level
- **Focus:** Complex systemic feedbacks, climate justice frameworks, civil protection responsibilities, regional policy mechanisms, and subtle misinformation analysis.
- **Audience:** High school/university students, environmental enthusiasts, and community leaders seeking rigorous training.

---

## 7. Categories

The game features **EXACTLY SIX (6)** confirmed categories `[Confirmed Decision]`. No additional categories may be introduced.

```
+-------------------------------------------------------------------------------+
|                                  CATEGORIES                                   |
+---+----------------------+----------------------------------------------------+
| # | Category Name        | Core Scope & Thematic Focus                        |
+---+----------------------+----------------------------------------------------+
| 1 | Climate Science      | Atmospheric warming, greenhouse gases, planetary   |
|   |                      | boundaries, feedback loops, scientific consensus.  |
+---+----------------------+----------------------------------------------------+
| 2 | Extreme Weather      | Heatwaves, urban heat islands, flash floods, storms|
|   |                      | droughts, wildfires, meteorological warnings.      |
+---+----------------------+----------------------------------------------------+
| 3 | Prepare & Act        | Emergency kits, family plans, evacuation safety,   |
|   |                      | first response, community mutual support.          |
+---+----------------------+----------------------------------------------------+
| 4 | Daily Life           | Household energy, sustainable transport, diet,     |
|   |                      | circular economy, water conservation, insulation.  |
+---+----------------------+----------------------------------------------------+
| 5 | Society & Rights     | Climate justice, vulnerability, international law, |
|   |                      | democratic participation, intergenerational equity.|
+---+----------------------+----------------------------------------------------+
| 6 | Myths vs Reality     | Debunking climate denial, greenwashing, viral      |
|   |                      | fake news, critical evaluation of sources.         |
+---+----------------------+----------------------------------------------------+
```

### 7.1 Pilot Contextualization via the Content Layer `[Confirmed Decision]` `[Demo 4]`
While all 6 categories apply across the platform, pilot-specific hazards (e.g., Žilina's emphasis on rural flooding and heatwaves; Chios' emphasis on school heat stress and coastal conditions) are addressed by tagging questions within these categories rather than altering the core taxonomy.

---

## 8. Question Bank

### 8.1 Initial Target: Minimum 600 Validated Questions `[Confirmed Decision]`
- **Target:** The first complete version of the game must provide a **minimum of 600 validated questions available for play**.
- **Thematic Matrix:** 6 categories $\times$ 2 difficulty levels $\times \approx 50$ questions per segment $= 600$ questions.
- **Initial Composition:** The pool of 600 available questions will combine:
  1. **Reviewed & Adapted AGORA Questions:** Approximately 500 questions exist in the legacy AGORA Quiz repository. These will be reviewed; suitable questions will be retained or adapted, while unsuitable questions will be discarded.
  2. **Newly Developed Questions:** In parallel, consortium partners (IBER, UNIZA, UAEGEAN, UGA) are co-creating approximately 600 new questions aligned with Demo 4 needs and vulnerable groups.
- **Initial Pool Target:** The first complete release is not restricted to purely new questions; it will draw upon the best vetted combination to achieve $\ge 600$ validated questions.

### 8.2 Continuous Expandability `[Confirmed Decision]`
- The 600-question figure is an **initial milestone**, not a permanent ceiling.
- The content architecture must allow ongoing additions (e.g., localized regional packs, teacher-authored sets) beyond the initial 600 questions without requiring code modifications.
- *(A full web CMS is out of scope for this phase; data ingestion remains modular and file-driven).*

### 8.3 Prototype Game Sessions `[Confirmed Decision]`
- Early prototype testing does **not** require the full 600 questions.
- Prototype game sessions may run with **5 questions** to validate gameplay feel, feedback display, and accessibility across devices.

### 8.4 Consortium Question Authoring & Validation Pipeline `[GA]` `[Meeting Minutes]`
- **Authoring Distribution:** Question development is shared among Task 5.1 partners (IBE, UNIZA, UAEGEAN, UGA).
- **Validation Protocol:** Ibercivis establishes a standardized question creation and review protocol defining:
  - Scientific validation standards and reliable sources (e.g., IPCC, Copernicus, national meteorological bodies).
  - Review criteria for clarity, age-appropriateness, and absence of misleading distractors.
  - Multi-language translation management (English, Slovak, Greek).

---

## 9. Gameplay and Game Flow

```mermaid
flowchart TD
    Start([User / Group Arrives]) --> SelectConfig[1. Select Mode, Difficulty & Category]
    SelectConfig --> LaunchSession[2. Initialize Session e.g., 5 Questions]
    LaunchSession --> DisplayQuestion[3. Display Question & Options]
    DisplayQuestion --> InteractAnswer[4. User / Team / Facilitator Selects Option]
    InteractAnswer --> ShowFeedback[5. Instant Feedback: Validation, Explanation & Takeaway]
    ShowFeedback --> CheckReward{Correct Answer?}
    CheckReward -->|Yes| UpdateKit[Visual Progression: Resilience Kit Updates]
    CheckReward -->|No| MaintainKit[Kit Maintained]
    UpdateKit --> CheckMore{More Questions?}
    MaintainKit --> CheckMore
    CheckMore -->|Yes| NextQuestion[Advance to Next Question]
    NextQuestion --> DisplayQuestion
    CheckMore -->|No| Summary[6. Results Summary & Kit Showcase]
    Summary --> Options[Review Mistakes | Replay | Inspect Kit]
```

### 9.1 Gameplay Stages
1. **Setup & Selection:** User or facilitator selects the Game Mode (Individual, Team, Facilitator), Difficulty (Basic or Challenge), and Category (single category or mixed deck).
2. **Question Presentation:** Clear, high-contrast display of category, question prompt, and multiple-choice options.
3. **Engagement:** Option selection (direct click in Individual mode; discussion buffer and confirm button in Team and Facilitator modes).
4. **Immediate Post-Answer Debrief:** Correctness indication, scientific explanation, practical takeaway, and visual progression feedback.
5. **Session Wrap-Up:** Comprehensive performance review, display of earned Resilience Kit progress, and options to review answers or restart.

---

## 10. Feedback After Answers

Immediate, informative, and empowering educational feedback is a core pedagogical pillar `[Confirmed Decision]` `[Meeting Minutes]`:

```
+-------------------------------------------------------------------------------+
|                        POST-ANSWER FEEDBACK CONCEPT                           |
+-------------------------------------------------------------------------------+
| Status Cue: [Visual Icon + Text] Correct! / Not Quite...                      |
| Selected Option & Correct Option clearly distinguished                        |
+-------------------------------------------------------------------------------+
| Scientific Explanation:                                                       |
| Clear explanation of why the correct answer is valid, resolving common        |
| misconceptions.                                                               |
+-------------------------------------------------------------------------------+
| Practical Takeaway:                                                           |
| Concrete, real-world action tip or safety rule (e.g., emergency kit check,    |
| domestic water safety, verified weather alert source).                        |
+-------------------------------------------------------------------------------+
| Visual Progression:                                                           |
| Feedback on progress made toward the Resilience Kit.                          |
+-------------------------------------------------------------------------------+
```

### 10.1 Key Feedback Principles
- **Empowering Tone:** Non-punitive, solution-oriented messaging that encourages learning from incorrect choices.
- **Actionable Takeaways:** Practical, real-world relevance emphasized wherever appropriate.

---

## 11. Resilience Kit Concept (Rewards & Progression)

### 11.1 Concept & Philosophy `[Confirmed Decision]`
- The **Resilience Kit** is the confirmed mechanism for visual progression and rewards in JUSTSAFE.
- It replaces abstract points or vanity stars with a thematic concept: assembling virtual tools, checklists, and knowledge cards that represent personal and community resilience.

### 11.2 Requirements & Open Product Decisions
- **Confirmed Baseline:** Visual progression reflecting correct answers and completed topics.
- **Open Product Decisions `[Open Product Decision]`:**
  - The exact visual representation (e.g., virtual backpack, badge board, or preparedness checklist).
  - Specific named items and exact unlock thresholds.
  - Exportability or printable formats for community workshops.
  *(These details will be finalized during UI design iterations).*

---

## 12. Accessibility Requirements

Accessibility is a mandatory day-one requirement `[GA]` `[Confirmed Decision]`.

### 12.1 Standard & Scope
- **Standard Baseline:** **WCAG 2.2** (targeting Level AA conformance).
- **Primary Audience Needs:**
  - Older adults with declining visual acuity or motor dexterity.
  - Individuals with mobility impairments who rely exclusively on keyboard or switch controls.
  - Users with low digital literacy who require intuitive, low-cognitive-load navigation.

### 12.2 Functional Accessibility Mandates
- **Perceivable:**
  - High contrast ratios across all text and UI elements.
  - Never convey state (e.g., correct/incorrect) solely through color; pair color with unambiguous text labels, borders, and icons.
  - Scalable typography that gracefully supports browser zoom up to 200%.
- **Operable:**
  - 100% playable via keyboard alone (`Tab`, `Shift+Tab`, `Enter`, `Space`, Arrows) with prominent, high-contrast focus indicators.
  - Touch targets sized comfortably for older users and touch displays (minimum 44×44 CSS px).
  - Respect `prefers-reduced-motion` settings.
- **Understandable:**
  - Clear, straightforward language, particularly in Basic difficulty.
  - Predictable UI behavior with no unexpected auto-advances.
- **Robust:**
  - Native semantic HTML markup (`<main>`, `<fieldset>`, `<legend>`, `<button>`).
  - Clear ARIA live regions for announcing dynamic state changes to screen readers.

---

## 13. Responsive Requirements

The game must provide a fluid, accessible experience across contemporary browser viewports `[Confirmed Decision]`:

- **Mobile Browsers (Smartphone, 320px – 767px):** Single-column layout, thumb-friendly tap targets, sticky progress indicators.
- **Tablet Browsers (768px – 1023px):** Optimized card layouts, balanced reading widths, adaptable for shared handheld team play.
- **Desktop & Presentation Displays (1024px+):** Centered high-readability layouts, clear facilitator presentation views suitable for classroom projectors and interactive whiteboards.

---

## 14. Main Product Views (Functional User Experience Flow)

Without enforcing rigid screen boundaries or implementation architectures, the product requires the following functional user experience views `[Confirmed Decision]`:

1. **Welcome / Landing View:** Introduces the serious game, its objectives, and provides a direct start path into gameplay.
2. **Setup View:** Allows selection of Game Mode (Individual, Team, Facilitator), Difficulty Level (Basic, Challenge), and Category (single category or mixed pool).
3. **Active Gameplay View:** Presents the question prompt, category badge, difficulty indicator, answer options, progress indicator, and facilitator controls (when in Facilitator mode).
4. **Feedback View / State:** Delivers post-answer correctness evaluation, scientific explanation, practical takeaway, and kit progression notification.
5. **Results Summary View:** Displays session performance, showcases Resilience Kit achievements, and offers options to review mistakes, replay, or choose a new topic.
6. **Resilience Kit Overview View:** Allows users to view their accumulated resilience badges, tools, and actionable tips.

---

## 15. Data & Content Requirements

### 15.1 Functional Question Attributes
Every question in the question bank must possess the following information attributes `[Confirmed Decision]`:
- **Identifier:** Unique identifier.
- **Category:** One of the 6 confirmed categories.
- **Difficulty:** Basic or Challenge.
- **Question Prompt:** Clear, unambiguous trivia question.
- **Options:** 3 to 4 distinct answer choices.
- **Correct Option Indicator:** Explicit identification of the valid answer.
- **Explanation:** Pedagogical explanation of why the answer is correct.
- **Practical Takeaway:** Concrete, real-world actionable advice where appropriate.
- **Context / Pilot Tags `[Demo 4]`:** Tags enabling thematic association with pilot hazards (e.g., `hazard:floods`, `hazard:heatwaves`, `context:rural`, `context:school`).
- **Citation / Source:** Scientific or institutional source citation.

### 15.2 Functional Session State Attributes
The game engine must track:
- Selected mode, difficulty, and category.
- Active question queue and current position.
- Recorded user responses and correctness scores.
- Resilience Kit progression state.

*(Exact database technology, serialization schemas, and storage strategies remain open technical decisions).*

---

## 16. Localisation & Contextualisation Requirements

### 16.1 Supported Languages
- **Phase 1 / Development Baseline:** English (`en`).
- **Demo 4 Pilot Languages `[GA]` `[Demo 4]`:**
  - **Slovak (`sk`):** Required for the Žilina pilot with rural older adults.
  - **Greek (`el`):** Required for the Chios pilot with school communities and students.
- **Architecture Readiness:** All user-facing strings (UI chrome, buttons, feedback headers) and question bank content must be externalized for seamless translation into consortium partner languages.

### 16.2 Pilot Contextualization Strategy
Rather than maintaining separate regional game versions, pilot-specific adaptation is handled **strictly in the question content layer** `[Confirmed Decision]`. This allows Žilina sessions to emphasize flood safety and heatwave vulnerability, and Chios sessions to focus on urban heat islands and school preparedness, using the exact same application engine.

---

## 17. User Testing & Pilot Roadmaps

User testing is central to validating pedagogical impact and usability across diverse audiences `[GA]` `[Meeting Minutes]`:

1. **Chios School & Student Piloting (Autumn/Winter 2026) `[Meeting Minutes]`:**
   - UAEGEAN (Amalia Polydoropoulou) confirmed availability to test the playable version with students **before the end of December 2026**.
   - Focus: Playability, engagement of trivia mechanics, clarity of takeaways, teacher collaboration in authoring questions.
2. **Žilina Rural Elderly & Facilitator Workshops `[Demo 4]` `[Meeting Minutes]`:**
   - UNIZA and Žilina Region test the platform with older adults in peri-urban and rural areas.
   - Focus: Facilitator Mode usability, legibility, low-digital-literacy acceptance, and accessibility of Basic difficulty content.
3. **Accessibility Audits `[GA]`:**
   - Verification using keyboard-only navigation, screen readers (NVDA, VoiceOver), and high-contrast simulations.

---

## 18. Platform & Technology High-Level Requirements

### 18.1 Current Platform Scope: Responsive Web Application `[Confirmed Decision]`
- The current development phase focuses exclusively on building a **Responsive Web Application**.
- It must run smoothly in standard desktop, tablet, and mobile web browsers (Chrome, Safari, Firefox, Edge) without requiring installations, account signups, or app-store downloads.

### 18.2 Future Platform Scope: Android & iOS Distribution `[GA]` `[Future Requirement]`
- The Grant Agreement (Task 5.1, p. 85) includes the contractual commitment to deploy the app for **Android and iOS systems**, alongside a **5-year post-project sustainability commitment** by Ibercivis.
- **Architectural Boundary:** This requirement is recorded as a future project deliverable. It must **NOT** dictate or complicate the current responsive web implementation. The transition to packaged mobile apps (e.g., via hybrid wrappers or native frameworks) remains an **open technical decision** to be evaluated at a later phase.

---

## 19. Out of Scope for the Current Responsive Web Phase

To ensure focused delivery of a high-quality playable web application, the following items are strictly out of scope for the current MVP:

- Native Android and iOS app-store builds / packaging (Capacitor, React Native, Xcode/Android Studio).
- Cloud user authentication, personal accounts, and centralized user databases.
- Real-time networked multiplayer between separate physical devices.
- Full-featured web Content Management System (CMS) for question authoring.
- Heavy 3D graphics, physics simulations, or complex audio engines.
- Commercial monetization or third-party advertising.

---

## 20. MVP Acceptance Criteria

To be accepted as complete and ready for Demo 4 pilot evaluations, the Responsive Web MVP must satisfy:

- [ ] **Game Modes:** All 3 confirmed modes (Individual, Team, Facilitator) fully functional in the browser.
- [ ] **Difficulty Levels:** Both Basic and Challenge levels selectable and functioning properly.
- [ ] **Categories:** All 6 confirmed categories selectable (individually or mixed).
- [ ] **Playability:** Ability to play through a complete prototype session (e.g., 5 questions) from landing to results summary without error.
- [ ] **Feedback & Pedagogy:** Every answered question displays immediate validation, an educational explanation, and a practical takeaway.
- [ ] **Visual Progression:** Correct answers visually contribute to the player's Resilience Kit status.
- [ ] **Accessibility (WCAG 2.2 Baseline):**
  - Complete keyboard navigation across all views with visible focus rings.
  - High contrast across text and UI elements; no reliance on color alone for correctness status.
  - Screen reader accessibility for question prompts, options, and feedback announcements.
- [ ] **Responsive Web Execution:** Seamless layout and touch interaction across mobile (320px+), tablet (768px+), and desktop/projector (1024px+) viewports.
- [ ] **Language Extensibility:** Clean externalization of UI strings enabling future Slovak and Greek localization.

---

## 21. Requirements Classification & Traceability Matrix

To maintain total transparency and avoid conflating assumptions with project mandates, all items are classified below:

| Requirement / Decision | Status Classification | Source |
| :--- | :--- | :--- |
| Trivia-style Serious Game format | Confirmed Requirement | `[GA]` `[Confirmed Decision]` |
| 3 Game Modes (Individual, Team, Facilitator) | Confirmed Requirement | `[Confirmed Decision]` |
| 2 Difficulty Levels (Basic, Challenge) | Confirmed Requirement | `[Confirmed Decision]` |
| 6 Thematic Categories | Confirmed Requirement | `[Confirmed Decision]` |
| Minimum 600 validated questions for first complete version | Confirmed Initial Target | `[Confirmed Decision]` |
| Expandable question bank beyond 600 | Confirmed Requirement | `[Confirmed Decision]` |
| Review & adaptation of ~500 existing AGORA questions | Confirmed Requirement | `[Confirmed Decision]` |
| Post-answer explanation + practical takeaway | Confirmed Requirement | `[Confirmed Decision]` `[Meeting Minutes]` |
| Resilience Kit visual progression & reward concept | Confirmed Concept | `[Confirmed Decision]` |
| Current scope: Responsive Web Application (mobile/tablet/desktop) | Confirmed Phase Scope | `[Confirmed Decision]` |
| Demo 4a Žilina context (older adults, mobility, rural floods/heat) | Confirmed Pilot Scope | `[GA]` `[Demo 4]` |
| Demo 4b Chios context (schools, students, teachers, urban heat) | Confirmed Pilot Scope | `[GA]` `[Demo 4]` |
| Content-layer contextualization (single codebase) | Confirmed Requirement | `[Confirmed Decision]` |
| Accessibility reference: WCAG 2.2 | Confirmed Requirement | `[Confirmed Decision]` |
| Contractual Android & iOS deployment + 5-year sustainability | Future Project Requirement | `[GA]` Task 5.1 |
| Chios student testing window (by end of Dec 2026) | Pilot Testing Milestone | `[Meeting Minutes]` |
| Synergy with Istanbul University Climate Literacy Test | Partner Suggestion | `[Meeting Minutes]` |
| Exact Resilience Kit visual items & unlock formulas | **Open Product Decision** | To be defined in UI design |
| Exact question authoring quotas per partner | **Open Product Decision** | To be defined in Question Protocol |
| Session length configuration beyond prototype 5 questions | **Open Product Decision** | To be defined in game settings design |
| Exact frontend technology stack (framework, libraries) | **Open Technical Decision** | To be defined in Architecture Phase |
| Exact state management & client persistence strategy | **Open Technical Decision** | To be defined in Architecture Phase |
| Question data ingestion format (JSON file vs. SQLite/API) | **Open Technical Decision** | To be defined in Architecture Phase |
| Future mobile packaging framework (PWA vs. Hybrid/Capacitor) | **Open Technical Decision** | To be decided in future mobile phase |
| Offline / Service Worker caching requirements | **Open Technical Decision** | To be decided in Architecture Phase |
