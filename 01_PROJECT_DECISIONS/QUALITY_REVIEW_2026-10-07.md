JUSTSAFE Trivia Game
QUALITY_REVIEW_2026-10-07.md

Location: 01_PROJECT_DECISIONS/
Document purpose: Record the responsive / product-quality review of the MVP after Phase 5d, as context for later decisions and for the independent Antigravity audit.

Date: 2026-10-07
Reviewed state: commit 688ea58 (Phase 5d) — before quality fixes Q1–Q4.
Author: Claude Code (implementation assistant), with the product owner.

IMPORTANT — independence of the Antigravity audit

This document is the implementation team's own review. Antigravity will perform an independent technical, architectural, accessibility and product-quality review. Antigravity should not treat this document as the scope or the conclusion of its audit, and its findings are not approved automatically: each one goes through the normal product decision process (analysis → proposal → product-owner approval → implementation).

1. Method

- Screens/states: start screen, start-screen menu, How to play, About, Accessibility, Question, in-round menu, Feedback (wrong answer), Progress without unlock, Progress with unlock, Result.
- Matrix: 320, 375 and 1280 px × Standard, Large, Extra large text and High contrast (132 combinations).
- Per combination: axe-core (WCAG 2.0/2.1/2.2 A and AA + best practices), horizontal overflow, interactive targets smaller than 44 px, content length in screen heights, browser console errors, and a full-page screenshot.
- Tool: isolated headless Edge (Playwright), restricted to the localhost app.

2. Technical health

- axe-core: 0 violations in all 132 combinations.
- Horizontal overflow: none. Targets below 44 px: none. Console errors/warnings: none.
- Keyboard focus, Escape layering, focus return and speech behaviour: verified by automated browser tests in Phases 5b–5d.

3. Findings

A. Question flow is long and repetitive (→ D-FLOW-01 / D-FLOW-02)
- Three screens per question (Question → Feedback → Progress). At 375 px with Extra large text, Feedback is ~2 screen heights and Progress ~1.6.
- Progress after a wrong answer adds no information (0 %, all locked, encouragement).
- Duplicated information: an unlocked element appears twice on Progress (callout + kit card); on Feedback, "Here is what to remember." repeats the "Remember" card label.
- The Continue action sits after long content and requires scrolling on phones.
- Recommendation: resolve before expanding game modes, since every mode inherits this flow.

B. Replay value
- The content has 5 questions in a fixed order; "Play again" repeats the identical round.
- Implications: a larger validated question bank (partners) and random selection (src/core, selectSessionQuestions uses slice). Not part of the current UX work.

C. Two progress measures shown together
- "Adaptation Actions 20 %" (session-relative correct answers) and "1 of 3 collected" (Kit) appear side by side.
- Future modes need an explicit progress model per mode (Quiz: correct answers / %; Trivia/Challenge: Kit). The progress model in src/core is session-relative today.

D. Kit scalability
- All Kit elements are listed on Progress and Result. With four categories and several elements per area this will not scale; a grouped or compact Kit view will be needed, which also affects the future reward event (D-REWARD-01).

E. Small inconsistencies — fixed after approval (Q1–Q4, see D-NAV-09, D-NAV-10, D-A11Y-03)
- Q1: product name "JUSTSAFE Trivia" vs "JUSTSAFE Trivia Game".
- Q2: leaving labels ("Back to start", "Exit to Welcome", "Leave round"); "Welcome" is internal jargon.
- Q3: header used two rows at 320 px (~113 px).
- Q4: static browser-tab title.

F. Open items outside the UX work
- Browser-tab icon is the default Vite icon (part of the PWA technical task: manifest, icons, installability, offline behaviour).
- Question content is still marked "draft" (validation is a separate partner workstream).
- Interface text is written in components (future i18n: Slovak, Greek).

4. Questions suggested for the independent audit (non-binding)

- Progress model per game mode and where its variation points should live.
- Random question selection and scaling to ~600 validated questions.
- Resilience Kit with multiple areas/elements; the reward as a discrete event.
- Future persistence (guest → profile → account; Kit and statistics) without redesigning the engine.
- i18n strategy for interface text and content.
- PWA completeness and packaging readiness.
- State model of the question flow after D-FLOW-01 / D-FLOW-02.
- Anything the team may have missed.
