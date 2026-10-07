JUSTSAFE Trivia Game
UX_NAVIGATION_ACCESSIBILITY_DECISIONS.md

Location: 01_PROJECT_DECISIONS/
Document purpose: Record product/UX decisions for navigation, accessibility, read-aloud and supporting pages (development Phase 5), with their rationale, status and what they supersede.

Version: 1.0
Date: 2026-10-07
Status: Approved by the product owner unless marked otherwise

Related documents: MVP_DECISIONS.md (baseline), docs/02_GAME_DESIGN.md §7 (accessibility principles), docs/01_PRD_MVP.md (high contrast requirement).

1. Navigation model

D-NAV-01 — Two navigation concepts only
Decision: "Accessibility" = how the player perceives and uses the app. "Menu" = what the player can do / where they can go. No third "Settings" concept in the MVP.
Reason: Avoids overlapping Settings / Accessibility / Menu entries; simpler for older adults.
Status: Approved.
Supersedes: earlier proposal of separate "Settings" and "Accessibility" menu items.

D-NAV-02 — Permanent Accessibility entry point
Decision: An "Accessibility" button (icon + visible label) sits in the header on every screen: Welcome, Question, Feedback, Progress, Result. Every entry point opens the same single panel.
Reason: The people who most need accessibility must find it in one step, including before starting a round.
Status: Approved. Implemented in Phase 5a.

D-NAV-03 — Contextual Menu
Decision: A "Menu" button next to Accessibility, with contents depending on context.
- Welcome: How to play, About. Future: Profile/Account, Language, Privacy, Help — only when they exist.
- Active round: Continue, Accessibility, How to play, Exit to Welcome (with confirmation).
- Result: no Menu; "Play again" and "Back to start" cover navigation.
Reason: One stable control whose content follows the situation (main menu vs pause menu), with no empty features.
Status: Approved. Planned for Phase 5b.
Supersedes: "Menu only during an active round; no Menu on Welcome"; game menu without How to play.

D-NAV-04 — Opening the game menu is the pause
Decision: No separate "Pause" item. The menu is a modal dialog (focus trap, Escape = Continue, focus returns to the Menu button). Opening it stops speech; Continue never restarts speech. Menu open/closed state lives in the application layer so a future timed mode can pause its timer.
Status: Approved. Planned for Phase 5b.

D-NAV-05 — About and How to play presentation
Decision: Page-like dialogs, not routes: full screen on phones (top bar with Back + title, scrolling content), a centred ~672px panel with dimmed background on larger screens. Opened from the game menu they stack over it: closing returns to the menu, the round stays paused.
Reason: Keeps session state without a router; same focus/Escape behaviour as the Accessibility panel.
Status: Approved. Shared dialog implemented in Phase 5a; pages in Phase 5d.

D-NAV-06 — "Accessibility options" link on Welcome
Decision: A discreet text link under Start opens the same Accessibility panel.
Reason: Discoverability right before playing, especially for older adults; must not compete with Start.
Status: Approved. Implemented in Phase 5a.
Supersedes: proposed "Read questions aloud to me" switch on Welcome.

2. Accessibility settings (MVP scope)

D-A11Y-01 — Settings
Decision: Text size (Standard / Large / Extra large), High contrast (Off / On), Read questions automatically (Off / On), Speech rate (Slower / Normal), Reset accessibility settings. Defaults: Standard, Off, Off, Normal.
Status: Approved. Text size, contrast and reset implemented in Phase 5a; speech settings in Phase 5c.

D-A11Y-02 — Independent, persisted, applied immediately
Decision: Settings are independent from game/session state, saved locally (versioned) on the device, and applied immediately without a Save step. Reset exists because classroom and facilitator devices are shared.
Status: Approved. Implemented in Phase 5a.

D-A11Y-03 — Text size scales content, not app chrome
Decision: The text-size setting scales all text in the screen content and panels. The header bar and the dialog title bar keep a fixed type size so they always fit at 320px.
Reason: At 320px with Extra large text the header overflowed; header controls are already large touch targets with visible labels.
Status: Implemented in Phase 5a — pending product-owner confirmation.

D-A11Y-05 — Accessibility panel actions
Decision: "Back" in the top bar (navigation); "Reset accessibility settings" as a secondary action in its own block with a short explanation; "Done" as the primary action at the end of the panel, closing it and returning to the previous screen. No "Save" (changes already apply and persist immediately) and no "Exit" ("Exit" is reserved for leaving a round, in the Game Menu). Done stays in the normal content flow, not a fixed bottom bar, so it never takes space from Extra large text on small phones.
Status: Approved. Implemented after Phase 5a review.

D-A11Y-04 — Deferred
Decision: Volume, voice selection, language selection, speech keyboard shortcuts, dedicated reduced-motion setting (the OS preference is followed via CSS), dark mode. No brightness control: physical brightness belongs to the operating system.
Status: Approved (deferred).

3. Read aloud

D-READ-01 — Listen control on the question card
Decision: Visible "Listen" button (speaker icon + text) in the reserved top-right of the question card. Pressing again restarts from the beginning; shows "Stop" while reading. Not hidden in the Accessibility panel. Same control later on the Feedback "Remember" card.
Status: Approved. Planned for Phase 5c.

D-READ-02 — Automatic reading
Decision: "Read questions automatically", Off by default, described as for people who benefit from spoken reading but do not use a screen reader. Reads each newly displayed question once; not on re-render, not after closing the menu; answering or opening the menu stops speech. No screen-reader detection.
Reason: Avoid a second voice for NVDA / VoiceOver / TalkBack users.
Status: Approved. Planned for Phase 5c.

D-READ-03 — What is read
Decision: "Question X of Y", the prompt, then "Option A … Option D". Manual and automatic reading use the same generated text, derived from existing question content. No audio fields in the content model.
Status: Approved. Planned for Phase 5c.

D-READ-04 — Speech architecture
Decision: One shared speech controller around the browser Speech Synthesis API (replaceable provider), outside the game engine; only one reading active at a time.
Status: Approved. Planned for Phase 5c.
Deferred: automatic reading of Feedback; "Read this screen" on Progress and Result.

4. Visual language

D-VIS-01 — Semantic palette
Decision: teal = primary actions; green = correct; amber = learning / "Not quite"; sun/gold = earned Resilience Kit / reward; grey + dashed border = locked; blue = focus. Meaning is always also carried by text, icon and shape.
Status: Approved provisionally; to be reviewed visually.
Supersedes: Phase 4 kit treatment that reused the amber learning colour.
Refinement (approved): learning tokens moved to a darker amber-orange (hue ~28°), further from the reward gold (~50°) and still far from red (0–10°): --learning #7A4100 → #7A3800 (7.4:1 on its surface), --learning-surface #FFF3DC → #FFE8D0, --learning-border #C07A12 → #C8640A (3.4:1 on surface, 4.0:1 on white). Reward, correct and teal tokens unchanged.

D-VIS-02 — Progress track
Decision: Progress bars have a visible outlined track so they remain perceivable at 0% (non-text contrast).
Status: Approved. Implemented in Phase 5a.

5. About, How to play and funding

D-PAGE-01 — How to play
Decision: Very short onboarding: 1 Answer, 2 Learn, 3 Build your Resilience Kit, 4 Continue; plus: Accessibility is always available; questions can be read aloud; progress is learning / Resilience Kit progress, not a competitive score. Structured to add short sections per future mode (Basic, Challenge, Facilitator). The Welcome "How it works" card stays as the mini summary.
Status: Approved. Planned for Phase 5d.

D-PAGE-02 — About
Decision: Short page: what JUSTSAFE is, what JUSTSAFE Trivia is, link to Task 5.1, basic project information, funding acknowledgement, official website https://www.justsafe-project.eu/, and a "Pilot" label (no semantic version number shown to players).
Status: Approved. Planned for Phase 5d.

D-FUND-01 — EU funding visibility
Explicit Grant Agreement obligations (Art. 17.2, 17.3; Grant Agreement 101215174):
- Results funded by the grant must display the EU emblem and the funding statement; the emblem must not be modified and must be at least as prominent as other logos.
- Communication and dissemination activities must include the disclaimer naming the granting authority (CINEA).
Not specified by the Grant Agreement: where in the app these must appear, and whether the app itself counts as a communication/dissemination activity for Art. 17.3.
UX recommendation (not an obligation): emblem + funding statement in a small Welcome footer; full disclaimer in About; nothing on gameplay screens.
Status: Structure approved; exact placement and disclaimer interpretation pending confirmation by project coordination. The official emblem asset will be supplied by the project; it must never be redrawn, recoloured or altered (including in high-contrast mode).

6. Scoring

D-SCORE-01 — No competitive numerical score in the MVP
Decision: Restates MVP_DECISIONS.md §2 for the interface: progress is shown as Resilience Kit and learning progress only. No points, rankings, streaks or timers.
Status: Approved. docs/02_GAME_DESIGN.md §5.2 annotated accordingly.
