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
Status: Approved. Game menu implemented in Phase 5b (Question, Feedback and Progress screens) with Continue, Accessibility and Exit to Welcome. Phase 5d: the Menu button appears on Welcome (How to play, About, Close) and the game menu gains How to play (Continue, Accessibility, How to play, Exit to Welcome). About is not in the in-round menu. Both menus share one compact dialog shell.
Supersedes: "Menu only during an active round; no Menu on Welcome"; game menu without How to play.

D-NAV-04 — Opening the game menu is the pause
Decision: No separate "Pause" item. The menu is a compact centred modal dialog titled "Game paused" (with an explanatory description), built from plain buttons — not role="menu". Focus starts on Continue and is trapped; Escape closes only the topmost layer; focus returns to the element that opened the dialog. Any dialog over an active round (menu or Accessibility panel) pauses it. Menu open/closed state lives in App, so a future timer or the speech layer derives isPaused from it; the game engine stays unaware. Opening the menu or Accessibility stops speech. Closing dialogs only restarts automatic reading as defined in D-READ-02 (superseded here: "closing dialogs never restarts speech").
Status: Approved. Implemented in Phase 5b (speech part in 5c).

D-NAV-07 — Exit confirmation
Decision: "Exit to Welcome" switches the same dialog to a confirmation step: "Leave this round?" — "You will return to the Welcome screen. Your answers and the Resilience Kit elements unlocked in this round are not saved." Focus goes to Cancel (safe choice). Cancel or Escape return to the menu options; "Leave round" ends the round and shows Welcome with focus on its heading. Not styled as a red/danger action: separation, position and wording carry the meaning.
Basis: verified in code — exit() returns the app to idle and discards the session (answers, current question, unlocked kit elements); nothing is persisted, and the next Start creates a new session.
Status: Approved. Implemented in Phase 5b.

D-NAV-09 — Product name and navigation labels (quality review Q1–Q2)
Decision: One product name everywhere: "JUSTSAFE Trivia" (start-screen heading, browser tab, header, About). "Welcome" is an internal screen name and is never shown to players. Leaving labels: in-round menu item "Leave round", confirmation "Leave this round?" / "Leave round", confirmation text "You will return to the start screen…"; Result keeps "Back to start".
Status: Approved. Implemented after Phase 5d (quality review).
Supersedes: "JUSTSAFE Trivia Game"; menu label "Exit to Welcome" (D-NAV-03/07 wording).

D-NAV-10 — Contextual browser-tab title (quality review Q4)
Decision: The tab title follows the screen: "Question X of Y – JUSTSAFE Trivia", "Feedback · Question X of Y – …", "Your Resilience Progress – …", "Round complete – …"; "JUSTSAFE Trivia" elsewhere.
Status: Approved. Implemented after Phase 5d.

D-NAV-08 — Tapping outside the paused menu does not resume the game
Decision: Only Continue or Escape close the game menu; a pointer tap on the dimmed background does nothing.
Reason: An accidental tap (common for older users and on small phones) must not silently resume a paused round, which matters even more for future timed modes.
Status: Approved. Implemented in Phase 5b.

D-NAV-05 — About and How to play presentation
Decision: Page-like dialogs, not routes: full screen on phones (top bar with Back + title, scrolling content), a centred ~672px panel with dimmed background on larger screens. Opened from the game menu they stack over it: closing returns to the menu, the round stays paused.
Reason: Keeps session state without a router; same focus/Escape behaviour as the Accessibility panel.
Status: Approved. Shared dialog implemented in Phase 5a; pages in Phase 5d (stacked over either menu; Back + Done; focus returns to the menu item; any open panel counts as a dialog for pause and speech).

D-NAV-06 — "Accessibility options" link on Welcome
Decision: A discreet text link under Start opens the same Accessibility panel.
Reason: Discoverability right before playing, especially for older adults; must not compete with Start.
Status: Approved. Implemented in Phase 5a.
Superseded by D-NAV-12 (2026-10-27): the link was removed; the header's Accessibility button (icon + visible label, every screen) remains the entry point.
Supersedes: proposed "Read questions aloud to me" switch on Welcome.

2. Accessibility settings (MVP scope)

D-A11Y-01 — Settings
Decision: Text size (Standard / Large / Extra large), High contrast (Off / On), Read questions automatically (Off / On), Speech rate (Slower / Normal), Reset accessibility settings. Defaults: Standard, Off, Off, Normal.
Status: Approved. Text size, contrast and reset implemented in Phase 5a; speech settings in Phase 5c.

D-A11Y-02 — Independent, persisted, applied immediately
Decision: Settings are independent from game/session state, saved locally (versioned) on the device, and applied immediately without a Save step. Reset exists because classroom and facilitator devices are shared.
Status: Approved. Implemented in Phase 5a.

D-A11Y-03 — Text size scales content, not app chrome
Decision: The text-size setting scales all text in the screen content and panels. The header bar and the dialog title bar keep a consistent (fixed) type size. 64px is the minimum header height at standard text, not a fixed height: the header wraps and grows (e.g. controls move to a second row at 320px) rather than shrinking labels or touch targets. Header labels are 16px at every width, with targets of at least 48px. Accessibility takes precedence over an exact header height.
Status: Approved with this clarification (Phase 5b review); verified at 320/375/desktop with standard and Extra large text.
Refinement (quality review Q3): on narrow screens the brand wraps first ("Trivia" under "JUSTSAFE") and the header's side padding is 12px below 360px, so the header stays one row at 320px (74px) without changing labels or touch targets; if a device's fonts still do not fit, the row wraps to two lines rather than overflowing.

D-A11Y-05 — Accessibility panel actions
Decision: "Back" in the top bar (navigation); "Reset accessibility settings" as a secondary action in its own block with a short explanation; "Done" as the primary action at the end of the panel, closing it and returning to the previous screen. No "Save" (changes already apply and persist immediately) and no "Exit" ("Exit" is reserved for leaving a round, in the Game Menu). Done stays in the normal content flow, not a fixed bottom bar, so it never takes space from Extra large text on small phones.
Status: Approved. Implemented after Phase 5a review.

D-A11Y-04 — Deferred
Decision: Volume, voice selection, language selection, speech keyboard shortcuts, dedicated reduced-motion setting (the OS preference is followed via CSS), dark mode. No brightness control: physical brightness belongs to the operating system.
Status: Approved (deferred).

3. Read aloud

D-READ-01 — Listen control on the question card
Decision: One toggle button (speaker icon + visible "Listen") in the reserved top-right of the question card and of the Feedback "Remember" card. "Listen" always starts from the beginning; while that content is being read (manually or automatically) it shows "Stop"; pressing Listen again restarts from the beginning. No separate "Restart" button. Not rendered when speech is unavailable. Not hidden in the Accessibility panel.
Status: Approved. Implemented in Phase 5c.

D-READ-02 — Automatic reading
Decision: "Read questions automatically", Off by default, described as for people who benefit from spoken reading but do not use a screen reader. It accompanies the whole educational cycle of a question: the question and its options when it appears, then — after the player answers — the feedback (verdict; the correct answer — "The answer is …" when right, "The correct answer is …" when wrong, never a repetition of the player's choice; Remember; Why; Building resilience), then the Progress screen (progress per area; the newly unlocked Resilience Kit element by name and why it matters — or the encouragement line; "Your Resilience Kit: X of Y collected"), and at the end of the round the Result screen ("Round complete", "Your Resilience Kit", progress, "X of Y collected", the collected elements by name — or the encouragement line). Locked elements are never listed one by one. It narrates educational content only, never interface controls (Menu, Accessibility, Back, Continue…), which stay accessible through semantics, focus and screen readers. Each screen is read once when it appears; never on re-render or after closing the menu or Accessibility; switching it on mid-question takes effect from the next question. Answering, Continue, opening the menu or opening Accessibility stops speech. When the last dialog (Menu or Accessibility, including nested) closes over an educational screen, the automatic-reading setting at that moment decides: On = read the current screen again from the beginning, once, at the current speed; Off = silence. What was toggled while the dialog was open does not matter (ON→ON, ON→OFF→ON and OFF→ON reread; ON→OFF and OFF→OFF stay silent). Never on re-renders, never two readings at once. The player can always answer or continue without waiting for the reading. No screen-reader detection.
Revisions (Phase 5c reviews): extended from question-only to the full question → feedback → progress → result cycle; feedback narrates the correct answer instead of the player's choice; after closing dialogs, the setting at close decides whether the screen is read again from the beginning (supersedes both "closing a dialog never restarts speech" and the intermediate rule "only if a reading was interrupted"). The visible label stays "Read questions automatically"; its description now mentions the feedback.
Reason: Avoid a second voice for NVDA / VoiceOver / TalkBack users.
Status: Approved. Implemented in Phase 5c.

D-READ-03 — What is read
Decision: Question: "Question X of Y", the prompt, then "Option A … Option D". Remember card: "Remember: <key message>", then "Why: <explanation>". Manual and automatic reading use the same generated text, derived from existing question content and independent of game modes and the Resilience Kit. No audio fields in the content model.
Status: Approved. Implemented in Phase 5c.

D-READ-04 — Speech architecture
Decision: One shared speech controller (src/accessibility/speech.ts) with a replaceable provider — browser Speech Synthesis now, a native engine possible if the PWA is later packaged — outside the game engine; only one reading active at a time. Text is read in short chunks (some engines cut long utterances). Settings: Reading speed Slower (0.5) / Normal (1.0), applied to every reading (Listen, automatic reading, Try reading), plus a secondary "Try reading" sample. When speech is unavailable, the Accessibility panel keeps a "Reading aloud" section saying "Read-aloud is not available in this browser." The controller's speaking state is what a future timer will observe; no timer logic exists yet.
Status: Approved. Implemented in Phase 5c.
D-READ-06 — Narration principle for every screen and game state (reusable rule)
Decision: Automatic reading narrates the meaningful educational / game-state content of each screen in a natural, logical order — not every visible UI element. Every future screen or game state (including future game modes) must define its narration when it is designed.
Current narration:
- Question: "Question X of Y", the prompt, options A–D.
- Feedback: verdict ("Correct!" / "Not quite."), the correct answer ("The answer is …" / "The correct answer is …"; never "Your answer" nor the player's wrong choice), Remember, Why, Building resilience.
- Progress: title, progress per area, then either "You've unlocked <element> for your Resilience Kit. <why it matters>" or the encouragement line, then "Your Resilience Kit: X of Y collected." Locked elements are not listed.
- Result: "Round complete.", "Your Resilience Kit.", progress, "X of Y collected.", the collected elements by name (or the encouragement line).
Never narrated automatically: Menu, Accessibility, Back, Continue, Next question, Play again, Back to start or other controls — they remain available through semantic HTML, focus management and screen readers.
Status: Approved.

D-READ-07 — Information screens and read-aloud (reusable rule)
Decision: Information screens (How to play, and any future one) expose their relevant content to the shared speech layer through the existing Listen control, with read-aloud text generated from the same content the screen displays. They are dialogs, so they are not read automatically (opening a dialog pauses). No screen gets an isolated speech implementation. About has no Listen for now.
Status: Approved. Implemented in Phase 5d.

Deferred: a fully guided audio mode (see D-READ-05); voice, language and volume selection; speech keyboard shortcuts; timed-mode interaction (to be designed with the future game modes).

D-READ-05 — Guided / Audio mode (future option, not approved for implementation)
Current model kept: system screen readers handle navigation and controls; JUSTSAFE automatic reading narrates educational content. A dedicated self-voicing "Guided / Audio mode" (spoken navigation, states and available actions) is a possible future option, to be considered only if pilot evidence shows a group of players with little or no vision who do not use a screen reader, and designed and tested with those users.
Status: Analysed; deferred.

D-PILOT-01 — Read-aloud on pilot devices (coordination point, not a product decision)
Note: Speech quality and availability depend on the voices installed on each device and browser (notably iOS, and Slovak/Greek voices once translations exist). Testing read-aloud on the actual Demo 4 pilot devices is a deployment/pilot coordination point with the partners concerned (e.g. UNIZA, UAEGEAN), in line with the Project Officer's request to keep partners informed about the PWA development. Partner communication is decided and handled by the IBER project lead.
Status: Flagged to the project lead.

3b. Pending game-flow decisions (recorded, not implemented)

D-FLOW-01 — Merge Feedback and Progress into one "question completed" state (proposal)
Proposal: Question → (answer) → the same question screen turns into a Learning/Feedback state (verdict, correct answer, Remember, Why, Building resilience, compact progress / Kit update) → Next question; instead of separate Feedback and Progress screens. Goal: Answer → Learn → See progress → Continue, faster and less fragmented.
To analyse: length on small screens and with Extra large text, mobile height, how compact the progress / Kit update can be, and the narration order (question + options → result → correct answer → Remember → Why → Building resilience → progress / Kit update). The speech layer already narrates per screen state, so this change does not require speech redesign.
Status: Direction approved; to be designed and implemented together with D-FLOW-02 BEFORE the Antigravity audit (product-owner decision after the quality review, superseding "after the audit"). Detailed design pending approval.
Implemented (2026-10-08, pending product-owner review): one screen per question. After Confirm the question stays on top (smaller) and the answer choices are replaced by the learning state: verdict (Correct! / Not quite.) with Listen; the player's answer (green if correct, amber if not) plus the correct answer in green when different; Remember with Why in the same card; Building resilience followed by a compact Kit block ("New for your kit: <element>" with why it matters, only when something was unlocked, then "Your Resilience Kit · X of Y collected"); Next question / See results. The full Kit is shown only on Result. Engine: the 'progress' phase is removed (Question → Feedback → Question | Completed); category progress is still derived from answers and shown on Result. Focus moves to the verdict; the view keeps the question in view when the verdict and answers fit on screen, otherwise it scrolls the result to the top. Automatic reading: question + options; after Confirm, verdict, correct answer, Remember, Why, Building resilience, new Kit element, kit status. Separate Feedback and Progress screens removed.

D-FLOW-02 — Answer selection and confirmation
Decision: Default answer interaction is Select answer → (change it freely) → "Confirm answer" → evaluation. No second confirmation step. Used consistently across game modes by default; a future, explicitly fast/timed mode may use immediate answering only as a separate future decision.
Implementation: together with D-FLOW-01, so the confirmation does not slow the question flow. Target flow: Question → Select → Confirm → Learning/Feedback + progress in the same question flow → Next question. Timing revised after the quality review: implemented before the Antigravity audit, together with D-FLOW-01.
Reasons: prevents accidental submission (older users, tremor, small touch screens); players can listen or think before committing; native radio-group semantics for keyboard and screen readers; essential for pass-and-play fairness and for Facilitator mode (recording a group's answer).
Strongest counter-argument (kept on record): the extra "select" concept can feel slower or confusing — a tap that does not visibly "do" anything — unless the selected state and the Confirm action are extremely clear (selected state with border + icon + "Selected" label; Confirm right below the options, explaining "Choose an answer first" instead of being silently disabled; scroll to Confirm at Extra large text). To be validated with older users in the pilots.
Status: Approved; implementation with D-FLOW-01, before the Antigravity audit.
Implemented (2026-10-08, pending product-owner review): native radio group ("Choose one answer") of answer tiles; selected = thicker primary outline, filled letter, check icon and visible "Selected" text; selecting never submits and can be changed freely (keyboard: arrow keys / Space). "Confirm answer" sits right below the options; pressed without a choice it announces "Choose an answer first" (role=alert, amber text + icon), never silently disabled. Only Confirm sends the ANSWER action to the engine, so the selection stays interface state (future Facilitator: group's proposal; Competitive: commitment of the active player). Known cost: at 320/375 px the player scrolls to reach Confirm (see the D-FLOW-02 counter-argument); to be validated with older users in the pilots.

D-REWARD-01 — Obtaining a Kit element is a discrete reward event (future principle)
Principle: In the future Trivia / Resilience Challenge mode, obtaining a new Kit element is a distinct reward event (e.g. RewardUnlocked → reward overlay showing the element, its explanation and the player's Kit with the new element highlighted → player confirms → KitUpdated → next turn), not just a silent counter change. Initially instantaneous; a later animation (element moving into its place in the Kit, grey → colour) can be added without changing game logic. Primarily for Trivia / Challenge, not necessarily short Quiz modes.
Status: Future principle; not approved for implementation.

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
Implemented (Phase 5d): intro, four steps (Answer, Learn, See your progress, Build your Resilience Kit), the four categories read from content with "Available now" for those that have questions, Resilience Kit, Listen and Accessibility, the menu. Describes only what the MVP supports; future modes are not documented yet. Content kept as data, shared by the page and its read-aloud text.
Status: Implemented in Phase 5d.

D-PAGE-02 — About
Decision: Short page: what JUSTSAFE is, what JUSTSAFE Trivia is, link to Task 5.1, basic project information, funding acknowledgement, official website https://www.justsafe-project.eu/, and a "Pilot" label (no semantic version number shown to players).
Implemented (Phase 5d): the game; the JUSTSAFE project (full name, Horizon Europe, focus from the GA keywords); how the game was made (Fundación Ibercivis, Task 5.1, AGORA Quiz from the AGORA project, questions designed with UNIZA and UAEGEAN); website link (new tab); funding block (Horizon Europe · Grant Agreement No. 101215174 and the Art. 17.3 disclaimer verbatim with CINEA); "Pilot version". Only from Welcome.
Status: Implemented in Phase 5d.

D-FUND-01 — EU funding visibility
Explicit Grant Agreement obligations (Art. 17.2, 17.3; Grant Agreement 101215174):
- Results funded by the grant must display the EU emblem and the funding statement; the emblem must not be modified and must be at least as prominent as other logos.
- Communication and dissemination activities must include the disclaimer naming the granting authority (CINEA).
Not specified by the Grant Agreement: where in the app these must appear, and whether the app itself counts as a communication/dissemination activity for Art. 17.3.
UX recommendation (not an obligation): emblem + funding statement in a small Welcome footer; full disclaimer in About; nothing on gameplay screens.
Status: Structure approved; exact placement and disclaimer interpretation pending confirmation by project coordination. Phase 5d: About shows the funding block and the disclaimer as text; the emblem slot is prepared but empty until the official asset is supplied (required: the official "Funded by the European Union" emblem, horizontal, English, colour for white backgrounds, SVG or PNG ≥ 600 px wide, to be placed at justsafe-trivia-app/src/assets/eu/funded-by-eu-en.svg). No Welcome footer is shown until coordination confirms it. The official emblem asset will be supplied by the project; it must never be redrawn, recoloured or altered (including in high-contrast mode).

6. Scoring

D-SCORE-01 — No competitive numerical score in the MVP
Decision: Restates MVP_DECISIONS.md §2 for the interface: progress is shown as Resilience Kit and learning progress only. No points, rankings, streaks or timers.
Status: Approved. docs/02_GAME_DESIGN.md §5.2 annotated accordingly.

7. Trivia game feel and app layout (2026-10-27)

D-VIS-03 — Category colours as design tokens
Decision: each of the four categories has a secondary colour, used in Trivia for the die faces, the question header, the Kit icons and the category choice: Climate Science #2456A6, Extreme Weather #0F6A94, Climate Justice #6E3FA0, Disinformation #A0335F, each with a light surface. They are tokens in src/index.css (--category-*), so they can be changed in one place if the JUSTSAFE visual identity requires it. Each reaches 4.5:1 on white and on its surface; none reuses a meaning of D-VIS-01 (green, amber, gold, teal). Never the only cue: the icon and the name are always shown.
Status: Working palette, approved provisionally; to confirm with the JUSTSAFE visual identity.

D-NAV-11 — The logo goes home
Decision: "JUSTSAFE Trivia" in the header is a button to Home. Outside a game it goes straight home (from set-up, results, information screens). During a game it asks first: "Leave this game? Your current game will be lost." with "Continue playing" (default, focused; Escape) and "Exit to home". Nothing is lost until the player confirms. The Menu stays the contextual navigation and the way to Accessibility.
Status: Implemented (pending review).

D-A11Y-06 — Text size and voice speed as sliders
Decision: Text size (Standard, Large, Extra large — the same three levels) and Voice speed are shown as sliders with discrete positions: a native range input (keyboard: arrows, Home, End; screen readers hear the value in words), the current value written beside the label, and pressable marks under the track. Voice speed offers 0.75×, 1× (Normal), 1.25× and 1.5×; it applies to every reading (automatic reading, Listen, the sample) and is a device preference, not game state. Supersedes the earlier two speeds (Slower 0.5×, Normal 1×); a stored "Slower" becomes 0.75×.
Status: Implemented (pending review).

D-LAYOUT-01 — Full-screen app layout
Decision: Welcome, Multiplayer, set-up and Trivia use the width of large screens and projectors (up to 1536 px), with layouts per screen size: Welcome as an app launcher centred in the screen height (fits 1366 × 768 with standard text, no scroll); set-up with the options and a sticky "Your game" summary side by side on desktop; Trivia with the turn tracker, the Kit column and the game column. The Quiz question and result screens keep their reading column. Phones keep one compact column.
Status: Implemented (pending review).

D-FLOW-03 — Trivia: the end of the game is celebrated at once
Decision: the correct answer that completes a Resilience Kit opens a celebration dialog over its learning state, as soon as the last part has landed in the Kit (at once with reduced motion): "Game complete" · "Resilience Kit complete!" · One device: "Ana completed the Resilience Kit first!" and "Congratulations, Ana! All 4 pieces are complete." (one player: "Congratulations! All 4 pieces are complete."). Two choices: "See results" (primary) goes to the result; "OK" closes it and leaves the last explanation on screen, which keeps its own "See results" — nothing educational is lost. Escape = OK (the safe choice); a tap outside does nothing. Focus starts on the dialog title (so a player still pressing Enter from the answer does not skip it), Tab reaches the choices, OK returns focus to the verdict. Automatic reading reads it (game over, who completed the Kit, what to do next); after OK the explanation may be read again, as after any dialog. The picture (the four pieces gathering into the Kit, one gold light) is decorative and still with reduced motion.
Status: Implemented (pending review).

D-PAGE-03 — Trivia results: Player → 4 categories → questions
Decision: on the results each player's four categories are the Kit pieces and, at the same time, the accordions with that category's questions (answer, correct answer, key message, All / Incorrect only filter). The separate "Review [name]'s questions" button, which repeated the four categories, is removed. One category is open at a time on the whole screen; all start closed. The Single Player result already had this structure.
Status: Implemented (pending review).

D-VIS-04 — Turn tracker without the overall figure
Decision: the turn tracker no longer shows "3/8" next to each player; the four pieces already show the progress. The figure stays for screen readers ("3 of 8 Kit parts") as part of each player's entry.
Status: Implemented (pending review).

D-FLOW-04 — Trivia is the main game mode in the set-up
Decision: in the set-up, Trivia comes first in a large card (icon, name, description) and is selected by default; the Quiz is the alternative in a compact card below. Both remain native radios in one "Game mode" group, with their description as part of the label. Coming back from a Quiz with "Change settings" keeps the Quiz selected.
Status: Implemented (pending review).

D-NAV-12 — Welcome shows only the state of the session (no duplicated header actions)
Decision: the header holds the actions — Accessibility, Sign in / Profile, Menu. Under the two ways to play, Welcome shows only the state of the session: "Playing as a guest · Sign in or create an account" (the link stays: it helps discover saving games), "Signed in as Adrián · Email not verified" while the email is not verified, "Signed in as Adrián" once it is. No Profile or Accessibility link there. Welcome is not a user panel; the Profile keeps the full "Your email is not verified yet" notice with "Send the verification email again".
Reason: product owner review — the same actions twice on one screen.
Trade-off: the "Accessibility options" link was added for discoverability before playing, especially for older adults (D-NAV-06); the header button, labelled and on every screen, now carries that role alone.
Status: Implemented (pending review). Supersedes D-NAV-06.

D-NAV-13 — Signing out is confirmed
Decision: "Sign out" (Profile) asks first: "Sign out?" — "You will be signed out, but your account and saved game data will not be deleted." — Cancel (first, focused; Escape) and Sign out. After signing out the app returns to Welcome as a guest. Same accessible dialog as "Leave this game?".
Reason: a small safety step against signing out by accident, and to make clear that nothing is deleted.
Status: Implemented (pending review).

D-A11Y-10 — Game sounds and automatic continue in Accessibility (2026-11-08)
Decision: the Accessibility panel gains a "Sounds and pace" section with two On/Off settings, both on by default: "Game sounds" (short cues for the die, answers, rewards and the end; never the only cue) and "Continue automatically after answers" (the learning state goes on by itself after 15 s, after reading aloud has finished; "Stay on this screen" on each answer stops it once). Stored with the other settings (same version: older saved settings get the defaults). Games on several devices follow the room (MULTIPLAYER_TECHNICAL_DESIGN §14.7).
Reason: PO request (gameplay block); WCAG 2.2.1 — an automatic time limit the player can stop or turn off.
Status: Implemented (pending review).

D-READ-07 — The question's time runs while it is read aloud; the learning state is read most important first (2026-11-08)
Decision: the time per question starts when the question appears, on every device and in every mode, also during the automatic reading (supersedes the C3 pause for reading). After an answer the reading says the verdict, then the game progress (Kit reward), then what to learn.
Reason: one shared timing for every player (several devices); game-critical information first, since the game may go on before the end of a long explanation (still in Questions and answers).
Status: Implemented (pending review).

D-NAV-14 — Home shows the player's game at a glance (2026-11-17, revised 2026-11-18)
Decision: Home is one composition around the JUSTSAFE world, set in the page itself (no cards). Large screens, three columns: on the left what to do — title, line about the game, the three steps (where the height allows, from 1280px wide), Single Player / Multiplayer (one above the other under 1280px), "Last game" (only the last one, it opens that game's questions and answers in the Profile) and, with more than one game kept, "View last 10 games" (the Profile's list); in the centre the world, the main visual, as large as its column and the height allow; on the right who is playing (avatar and name with a small arrow — one link-like button to the Profile; "Email not verified" / "Accounts are not available right now" only when they apply; without an account, "Sign in or create an account") and under it "Your statistics", which opens the Profile: Trivia — played, won; Quiz — played (it has no winner); then correct answers by category (Trivia and Quiz together), one category per line with its colour, icon, name and count. All from the Profile's own statistics (an account's from the backend, otherwise the device's). The side columns take the width their content needs, capped by a share of the window; the block is centred as a whole. Tablets: the world on top, who is playing, then the text beside the statistics; phones: one column. Opened straight from Home, the Profile shows the game or the list with only the panel's Back (back to Home); opened inside the Profile, the levels keep "Back to Profile" / "Back to last 10 games". Privacy opens as a panel from Home's footer, the Menu and the first-access Welcome; /privacy is the same text on a page with a sticky Back.
Reason: PO request — Home as a real entry screen, the state of the game understood at a glance, without a dashboard on top of the game.
Status: Implemented (pending review). Refines D-NAV-12 (the header still holds Accessibility, Profile and Menu).

D-A11Y-11 — Controls for values: sliders or buttons (2026-11-17)
Decision: the Accessibility panel gains "Controls for values" — Sliders (default) / Buttons. With Buttons, every StepSlider (text size, voice speed, time per question, and any future one) shows one native radio button per existing value instead of the slider: the short mark shown ("30 s"), the full words said ("30 seconds"), Tab to the group and arrow keys between values, a visible focus ring, the chosen one filled. Same values, no new options. Stored with the other settings (same version: older saved settings get Sliders).
Reason: pilot observation — pressing the values directly is easier than dragging a slider.
Status: Implemented (pending review).

