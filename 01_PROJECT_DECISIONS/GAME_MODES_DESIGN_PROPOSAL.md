# Game modes and Resilience Kit — consolidated design base

Date: 2026-10-08 (consolidated after the product-owner design sessions, the first Antigravity audit and the browser prototypes of the Selected tag and the text-size control).
Path: design → team review (Fran and the team) → architecture → incremental implementation (Quiz first).

Status labels:
- DECIDED — product-owner decision; the basis for implementation.
- PROPOSED — preferred direction; still to be confirmed (with the team where noted).
- OPEN — not decided; options recorded.
- FUTURE — explicitly out of the MVP; recorded so the architecture does not block it.

The current MVP (one category, 5 questions, three Extreme Weather elements unlocked at 20 / 50 / 100 %) stays as implemented until the Quiz phase replaces it. Nothing in this document changes code or already approved decisions by itself.

---

## 1. Product structure

### 1.1 Working model — DECIDED
- Main games: **Quiz** and **Trivia**. They define the rules.
- Trivia variants **Normal / Express** are set-up options, not separate games.
- **Facilitator**: placement OPEN (§1.2). It may become a mode, a role, a layer or a set-up / session option.
- Players (1–4) are a set-up option of each game. No separate Competitive mode, no separate "Complete the Kit" mode. Configuration options are never turned into "modes".

### 1.2 Where Facilitator belongs — analysis (superseded by §1.4: Facilitator is a role of Multiple Devices)

Context: today several people on one device means one person physically operates the browser, so a facilitator who operates the game while a group answers is useful. In the future (§1.3) a host may create a room that players join from their own devices.

| | A. Three modes: Quiz, Trivia, Facilitator | B. Two games; Facilitator as an option inside each | C. Two games + a separate "who controls the game" (control / session) configuration |
|---|---|---|---|
| What it says | Facilitator is a different game | Facilitator is a variation of a game | Facilitator is a role, independent of the rules |
| Pros | Visible entry point for teachers; easy to explain at a glance | Simple; no extra entry point; reuses each game's set-up | Cleanest model; maps directly to the future online host; no duplicated rules; one place to add future session types |
| Cons | Duplicates Quiz / Trivia set-up and rules behind a third door; "Facilitator + Quiz" vs "Quiz" confuses; becomes awkward when an online host appears | Mixes "who controls" with game options; must be repeated in each game's set-up; does not extend naturally to online rooms | Abstract if exposed as a technical choice; needs careful wording; risk of building the abstraction before there is a second option |
| Future online fit | Poor (host is not a "mode") | Medium | Good (host = control role; devices = session) |

Recommendation (PROPOSED, not decided): C as the conceptual and data model, with the interface showing nothing until a second option really exists. When it does, the set-up asks a concrete question, e.g. "How will you play?" — "On this device" · "With a facilitator (shared screen)" · later "Online room". Facilitator is then a role/session configuration, not a game mode. Its specific value (shared / projected screen, groups instead of players, the facilitator confirms the group's answer, discussion before confirming, manual advance, room voice behaviour) must still be defined with the team; if it reduces to "groups + Large text", it is an option of local play, not even a session type.

### 1.3 Future online / multi-device play — FUTURE (not MVP)
- A host creates a Quiz or Trivia game/room; players join via QR code, URL or game code, from mobile, tablet or desktop, in the browser (no native app); mainstream browsers (Chrome, Safari, Firefox, …).
- Online Quiz could be synchronous (all players get the same question at the same time and answer on their own device; the host controls progression). Online Trivia could have the host control the board / die while players take part from their devices.
- Requires a backend and realtime layer: room / session state, player identity, synchronisation, join / rejoin, disconnects, host controls; and personal data / GDPR considerations, especially with school users (flag to the project lead before any commitment; it is on the MVP exclusion list).
- Not implemented now. The Quiz state model must not make it unnecessarily difficult (§9).

### 1.4 Product structure: Single / Multiplayer and the Facilitator role — DECIDED direction, FUTURE implementation (2026-10-09)
Supersedes §1.1–§1.2 for the home screen and for Facilitator. Not implemented; recorded so the architecture does not contradict it.

```
HOME
├── Single Player
│   └── Game setup
│       ├── Game mode: Quiz / Trivia
│       └── game-specific configuration
└── Multiplayer
    ├── One Device
    │   └── Game setup
    └── Multiple Devices
        └── Game setup
            └── Facilitator: OFF / ON
```

- **Single Player**: choose the game mode (Quiz · Trivia; Express later). Unavailable modes may appear disabled ("Coming soon"). Each mode has its own configuration.
- **Multiplayer → One Device**: several players or teams share one screen and answer one after another (small groups, a class or residence looking at one projected screen). No facilitator role.
- **Multiplayer → Multiple Devices**: one person creates the game and shares a QR code / code / link; players or teams join from their own phones, tablets or computers in the browser. The game starts when the required players are ready.
- **Facilitator is not a game mode.** It is an option that only exists in Multiple Devices:
  - **OFF**: a normal multi-device game.
  - **ON**, with an extra setting for the facilitator's role:
    1. **Facilitator only** (default concept): the facilitator does not play (teacher, monitor, researcher…). With 4 teams there are 5 devices: 4 players + 1 facilitator. The facilitator screen can be the control / projection screen and can show the game state and, later, participation and progress.
    2. **Facilitator + Player**: the facilitator also plays; their device is both their player screen and the facilitation interface.
  - In both cases the facilitator has **no advantage** over the players.
- **Round results rule (all multi-device games, with or without facilitator)**: during a round each player / team answers on their own device; aggregated round results are not shown while anyone is still answering; when everyone has answered (or the timer ends, if there is one) the round result is revealed to everyone at the same time, including who answered what. The facilitator sees nothing earlier than the players. The exact presentation (projection, each team's answer, percentages…) is designed when Multiple Devices is implemented.
- **Classroom scenario**: the teacher creates a Multiple Devices game; the system generates a QR / code / link; students or teams join from their browsers; the teacher's facilitator device is connected to the projector and can show the question, participation status and, once everybody has answered, the round results.
- **Platform**: web / PWA; modern browsers including Chrome, Safari and Firefox; no native iOS / Android apps at this stage.
- **Order**: Single Player Quiz first, then Trivia; Multiplayer (One Device, Multiple Devices) and the Facilitator role are designed and implemented later.
- Current app (2026-10-09, end of day): Home with **Single Player** and **Multiplayer**. Single Player → set-up page with "Game mode": Quiz (available) and **Classic** (shown, "Coming soon") → Quiz → Result. Multiplayer → One device and Multiple devices, both shown as "Coming soon" with no behaviour. In Single Player, "Classic" is the name currently used for the future Trivia game (naming to confirm with the team).

Open questions for Multiple Devices (to settle when it is designed):
1. Minimum players to start; who decides that the game starts (creator / facilitator).
2. Without a timer, what happens if a player never answers (a "reveal now" control for the creator / facilitator? a fixed limit?).
3. Joining late, leaving and reconnecting during a game.
4. In Facilitator + Player, which facilitation controls remain available without breaking the no-advantage rule.
5. Players vs teams: names, team size, one device per team.
6. Identity and personal data (GDPR, schools): nicknames only, no accounts; flag to the project lead before any commitment (backend, rooms).
7. Whether Multiple Devices Quiz uses the same questions for everybody in a round (needed for the reveal rule) — see the architecture note §9.

---

## 2. Implementation order — DECIDED

Strictly sequential: Quiz → complete and test → Trivia → complete and test → Facilitator / future host functionality. No mode is implemented partially in parallel with another. Quiz is implemented in small phases, keeping the working tree clean between meaningful phases.

Each mode is complete before the next: set-up, logic, questions, players, progress, UI, Result, voice, accessibility, responsive, keyboard, screen readers, high contrast, tests, documentation, How to play.

During Quiz, the shared foundations (§9) are designed for Trivia and future multiplayer; Trivia and Facilitator features are not built.

---

## 3. Quiz — specification for implementation

### 3.1 Concept — DECIDED (revised 2026-10-09)
- Quiz is about learning progress, expressed as "X correct of Y questions" overall and per category.
- Resilience Kit in Quiz — DECIDED 2026-10-09 (product owner): FOUR CATEGORIES = FOUR KIT PIECES, never more. Each piece is its category's result: correct answers ÷ that category's questions in the round (0/2, 1/2, 2/2; 0/4 … 4/4; any number of questions). No separate elements, no unlock thresholds, no "X of 12 collected"; the previous 12-element / 20-50-100 % prototype mechanism is not used in Quiz.
  - Piece states: 0 correct = not started (grey, locked); some correct = in progress (gold); 100 % = complete. Shown with text, icon and border, never colour alone.
  - During the round: after a correct answer only, a short gold block below the learning content — "Nice! You've made progress on your <category> Kit piece." with "<n> correct of <m> — it builds your <resilience area>"; when the answer completes the category: "<category> Kit piece complete!" No reward after a wrong answer; no Kit inventory during the round.
  - Result: one section, "Your Resilience Kit", always with the FOUR pieces (one per JUSTSAFE category, random order), each with its result and one of four states: Not in this game (category not selected) · Not started (selected, 0 correct) · In progress · Complete. "You've mastered this category and completed its Kit piece." only on the Result, only at 100 % and only when the category had at least 3 questions (a complete 1/1 or 2/2 is simply "Complete"); during the round the completion reward says "<category> Kit piece complete!" without "mastered".
  - Single-player learning achievement, not a score or victory condition. Piece names pending validation with the partners: the category name and its resilience area are used for now.
  - Trivia may later have a richer reward mechanism (not built).
- No winners, rankings or competitive scoring in this MVP. Learning progress (shown), multiplayer comparison (per-player cards on Result, unsorted), competitive scoring (not designed, not built) are kept apart.
- Single player for now (§1.4): the set-up has no players section; the game keeps a players[] list with one player.

### 3.2 Set-up screen — DECIDED
One page, sections in this order, defaults allow pressing Start without configuring anything:

| Section | Options | Default |
|---|---|---|
| Players | 1 · 2 · 3 · 4 (row of large radio buttons) | 1 |
| Player names (only for 2+) | Text fields, prefilled "Player 1", "Player 2"…; max ~20 characters | Prefilled |
| Questions per player | 5 · 10 · 15 | 5 (PROPOSED; first sessions and 4-player games stay short — team to confirm) |
| Categories | 4 checkboxes with icon + name; at least one | All four |
| Difficulty | Basic · Challenge · Both | Basic (PROPOSED) |
| Time per question | No timer · 30 seconds · 60 seconds · 90 seconds | No timer |
| Live game summary | §3.3 | — |
| Start | Never silently disabled; explains what is missing | — |

- Sections are fieldsets with legends and native radios / checkboxes. Options that depend on another choice (name fields) appear below it, never above the focused control, never moving focus.
- Usable at 320 px and Extra large as vertical stacks or rows of 3–4 large buttons; at Extra large with 4 names the page is ~3–4 screens tall (comparable to Accessibility).
- PROPOSED: a direct start with defaults from Welcome, so a first-time player is not forced through the set-up (team to confirm).

### 3.3 Live game summary — DECIDED (core requirement)
- A live preview of the game being configured, not a final confirmation. It updates immediately on every change of players, questions per player, categories, difficulty or timer.
- Primary line: "4 players · 5 questions each · Basic + Challenge · No timer".
- Secondary line: "20 questions in total · About 15–25 minutes".
- "N questions each" is always the primary wording; the total is secondary. Questions per player must be impossible to confuse with total questions (section label "Questions per player", "each" in the summary, the total stated separately).
- The duration estimate is recalculated from the actual configuration: total questions × an estimated time per question (answering + learning), with the timer capping the answering part, plus extra time when automatic reading is on (device setting known at set-up); shown as a range rounded to 5 minutes. Starting values to calibrate in pilots: ~50–80 s per question without timer; +30–40 s with automatic reading.
- Validation messages (no category selected; not enough questions, §3.7) appear in the summary; Start explains the problem instead of starting.
- Accessibility: the summary is a polite live region (screen readers hear changes); Listen reads it; automatic reading does not read the whole form.

### 3.4 Players and turns — DECIDED
- Questions are per player. Example: 4 players × 5 = 20 questions in total.
- Round-robin: Player 1 Q1 → Player 2 Q1 → Player 3 Q1 → Player 4 Q1 → Player 1 Q2 …
- Each player gets their own questions (different questions, so later players do not see the learning content of their question in advance), with the same per-category distribution as every other player.
- Turn indication: a clear "Ana's turn" banner above the question, also spoken ("Ana's turn."). No hand-over screen (nothing is hidden in Quiz).
- Single player: no turn banner.

### 3.5 Progress — DECIDED
Learning progress, not Kit progress and not a score.

Wording: "4 correct of 6 questions" (not "answered": a timed-out question is not answered but still counts). Progression: 1 correct of 1 question → 2 correct of 2 questions → 2 correct of 3 questions → … → 7 correct of 10 questions.

Compared with the fixed-denominator model (1/10, 2/10, 2/10 …): the dynamic model shows actual performance on the questions so far and reads naturally; the fixed model mainly shows a future target. Dynamic is preferred. Its only risk — looking like a drop (2/2 = 100 % → 2/3 = 67 %) — is avoided by never showing it as a bar or percentage: text only.

Where it appears:
- Single player: a small, muted secondary line under "Question 6 of 10" ("4 correct of 5 questions"), hidden on question 1; after Confirm, the updated line under the verdict in the learning state (it replaces the current Kit block there).
- Multiplayer: see §3.6.
- Voice: progress is not read after each question (the verdict already says right or wrong); "Ana's turn." is read; totals are read on Result.

Note: showing a running count on the question screen is a conscious change from the earlier principle that the question path is "a position aid, not a score". It stays small and secondary.

### 3.6 Live multiplayer progress — DECIDED (product owner), with design constraints
- For 2–4 players: a small, unobtrusive live status of all players, e.g. "Ana · 4 correct of 6 questions", "Luis · 3 correct of 6 questions", …, updated immediately after every resolved question; plus a clear "Ana's turn" indication for the active player.
- Always in setup order, never sorted; no highlighting of the leader; it is progress information, not a leaderboard.
- Placement constraint: the top-right of the header is taken by Accessibility and Menu, and at 320 px there is no room beside them. PROPOSED: a compact block under the header, right-aligned on wide screens; on narrow screens a single collapsed line showing the active player ("Ana · 4 correct of 6 questions") with a "Show all players (4)" disclosure. Four permanent lines would add ~100 px (≈140 px at Extra large) to every question on a phone, undoing the mobile gains of D-FLOW.
- Voice: the status is not read on every change; it is available through the disclosure and on Result.

### 3.7 Question selection — DECIDED rules
- Pool: selected categories × selected difficulty ("Both" = Basic + Challenge).
- Per player: questions per player split across the selected categories as evenly as possible; the remainder goes to categories chosen at random once per game and identical for all players (fair, never systematically favouring one category).
- Different questions for each player; no repetition within a game; question order shuffled per player; answer options keep their authored order (PROPOSED — shuffling is OPEN, §11).
- Shortage — DECIDED: if the configuration needs more questions than available in a category / difficulty combination (demand = players × questions per category), the game does not start; a clear message in the live summary says what to change.
- Supports one category, several, all four, 5 / 10 / 15 per player, each difficulty.
- Repetition across games: FUTURE (needs persistence).

### 3.8 Answering, timer and resolution — DECIDED
One resolution model:
- Normal: Select → Confirm → evaluation → learning state.
- Timer: Select (optional) → time runs out → automatic resolution → learning state. No second submission mechanism; the player never presses Confirm after expiry.

Timer options: No timer · 30 seconds · 60 seconds · 90 seconds (no 10 seconds for now). Default: No timer. Guidance: 30 s suits students; 60 s general; 90 s older adults and Extra large (reading a question and four options takes an older adult ~25–40 s before deciding, plus scrolling at Extra large).

Expiry:
- A selected answer exists → it is resolved exactly as if Confirm had been pressed: correct → "Correct!", incorrect → "Not quite." with the correct answer revealed; the learning state adds "Time's up — your selected answer was used."
- No selection → resolved as not correct; "Time's up." and "No answer was selected"; the correct answer is shown; normal learning content follows.
- Focus moves to the verdict; any reading is cancelled; automatic reading starts with what happened ("Time's up." …) and continues with the learning content.

When the clock runs: only during the answering phase. It pauses while automatic reading is reading the question, while any dialog is open (Menu, Accessibility, How to play — the pause model already defined in App), and while the page is hidden (tab switch, screen locked); it resumes with the remaining time. OPEN: whether manual Listen also pauses it (proposal: yes, same rule).

Presentation and accessibility: a calm countdown beside Confirm ("0:42 left" with a clock icon); the instruction states the limit ("60 seconds per question"); final 10 seconds in amber text ("10 seconds left") with no red, flashing, motion or sound; reduced motion: numbers only; screen readers hear the limit at the start and once at 10 seconds (polite), never every second. A time limit that can be switched off before play satisfies WCAG 2.2.1.

Data: each answer records how it was resolved (confirmed / time-out) and the selected option (possibly none).

Contradiction to resolve: D-SCORE-01 currently forbids timers; it must be revised by the team before the timer ships.

### 3.9 Learning state — DECIDED
After Confirm or expiry, the existing D-FLOW-01 / D-FLOW-02 learning state: verdict, the player's answer, the correct answer when different, Remember, Why, Building resilience, plus the player's progress line. No Feedback or Progress screens; no Kit block or Kit completion in Quiz.

### 3.10 Result — DECIDED
- Organised by player, in setup order, never sorted. Single player: one card.
- Per player: total ("7 correct of 10 questions") and a category breakdown with category icon and name ("Extreme Weather — 3 correct of 4").
- A positive factual message may appear for a category at 100 % with at least 3 questions. PROPOSED wording: "All 4 correct in Extreme Weather — well done!" rather than "You mastered this category" (mastery overclaims after 3–4 questions); team to choose.
- Kit / category visual language as thematic context (one line such as "Each area is part of your Resilience Kit"), never implying that a piece had to be completed.
- Actions: Play again (same settings) · Change settings · Back to start.
- Voice: player totals first ("Ana: 7 correct of 10. Luis: 6 correct of 10 …"), then each player's categories in an understandable order; with 4 players the per-category detail is available through Listen per card to keep automatic reading short.

### 3.11 Selected / Confirm — DECIDED (tested in the browser)
- "Selected" stays visible and accessible, as a small tag sitting on the selected card's top border (option C).
- The card never grows when selected; Confirm never moves, including for the lower cards.
- Spacing adjustment from the test: +4 px gap between cards and +4 px top padding in every card (fixed cost ~28 px per question on mobile; no change on selection).
- Browser test (temporary CSS, no files changed) at 320 / 375 / 390 / 1280 px, Standard / Large / Extra large and high contrast: no height change, Confirm moved 0 px, tag 24–30 px tall, 3–6 px clearance, no overlap with the answer text.
- The tag uses a filled radio-dot icon, not the check (the check is reserved for "correct").

---

## 4. Accessibility settings — Quiz phase

### 4.1 Text size: Small / Standard / Large / Extra large — DECIDED levels, control PROPOSED
Four discrete levels; Small = 16 px (Standard is 18 px, larger than most apps). Layouts that switch to two columns only at Standard must also accept Small.

Browser prototype (temporary, injected into the running app's Accessibility panel inside 320 / 375 / 390 px frames; removed afterwards; no files changed). A native range slider with four steps and the labels "Small · Standard · Large · Extra large", next to four segmented buttons with growing "A" glyphs, both applying the size live:
- Keyboard: both work (arrows); the slider announces its value text ("Extra large").
- The slider jumped 67 px down when the text grew to Extra large (the content above it grows). While dragging, the thumb would escape from under the finger. Applying the size only on release would remove the live preview, the slider's main advantage.
- The slider's labels do not line up with its stops, and at Large / Extra large they crowd ("Small Standard Large" without spacing) and "Extra large" wraps to two lines, at all three widths.
- On iOS Safari (not testable here) tapping the track does not move the thumb: precise dragging is required — against the requirement for older users and reduced dexterity.
- The four buttons stayed stable, 61–66 px wide, at every width and size.

Recommendation: four buttons (a radio group), not a slider. If the "scale" look matters, the same radio group can be drawn as four tappable stops on a line with a label under each stop — slider appearance, radio behaviour, no dragging. Show the current value in words ("Text size: Large").

### 4.2 Speech speed — DECIDED
Slower (0.5×) · Normal (1×) · Faster (1.5×), an accessibility setting, not a game rule. Test 1.5× on iOS (it sounds faster there).

---

## 5. Trivia — later (summary of the design base)

- 4 categories → 4 Kit pieces; names and texts pending validation with the partners (the current three Extreme Weather elements are not the model).
- Kit completion is the Trivia objective. Initial rule: a piece has 2 parts (0/2 → 1/2 → 2/2 = complete), configurable.
- Representation never relying on colour: 0/2 grey / outline icon + "0/2"; 1/2 "1/2" with partial state; complete: icon in colour + ✓ + "Complete". A compact persistent row under the header (not the top-right corner). Multiplayer: the active player's name and Kit always visible.
- Normal: completed categories stay; a question from a completed category is played normally and framed positively ("Your Climate Justice piece is already complete — this question still helps you learn."). Multiplayer turn behaviour OPEN.
- Express: a completed category is removed from the die and from any random or choice outcome. Last category: no fake roll; a brief spin may remain, the result is necessarily that category, text and voice say so honestly ("Last category: Climate Justice"); reduced motion removes the spin; after the first time, skip it.
- *Update 2026-10-27 (product owner, after a simulation of game length):* **Normal stays as it is** — six equally likely faces (4 categories + 2 Choose); a completed category can still come up and its question still teaches; no weighting towards pending categories (it would shorten games only by about one turn while making a fair-looking die unfair). **Express (future, not implemented):** the die keeps six faces; the face of a completed category becomes a **Choose** face, and Choose offers only pending categories, so every roll can make progress (last category: every face leads to it). Requirement: on One Device, faces and choices always follow the **active player's** Kit, never the game as a whole. Supersedes "removed from the die" above for the die; the honest narration of the last category still applies.
- Die composition OPEN (team): A) 2 Choose + 4 categories (product-owner preference: 50 % chance of the wanted category, more agency, simpler narration, a choice screen one roll in three) vs B) 1 Choose + 1 Random + 4 (Random changes nothing in Normal; it fits Express by picking among pending categories; two-step narration). Die or wheel as visual metaphor OPEN (a wheel shows removed categories naturally).
- Choose a category: select → Confirm, never automatic. Die result always available as text; voice order: die result → category → question → options → instruction.
- Trivia keeps its own progress mathematics; it is not forced into the Quiz model.

---

## 6. Rewards

- Quiz: no in-round reward event; the learning state and Result carry the achievement.
- Trivia: a correct answer adds a part; completing a piece is a significant visual reward; completing the Kit, a special final reward. Reward overlay / piece animation: FUTURE (D-REWARD-01).

---

## 7. Accessibility, voice and documentation — DECIDED working rule (D-PROCESS-01)

Accessibility is part of each implementation, not later polish. For Quiz from the start: responsive behaviour, keyboard navigation, screen-reader semantics, automatic reading, Listen, high contrast, reduced motion, focus management, accessible timer announcements, accessible Selected state, accessible set-up controls. Whenever an interaction changes, its automatic reading and Listen text change with it.

Voice:
- Automatic reading always reflects the visual state; it stays opt-in and never blocks (Next, Menu and Accessibility interrupt it).
- Read what is new; do not repeat what has not changed (progress not after every question; the answering instruction once per game; Kit only when it changes in Trivia).
- "Ana's turn." is announced in multiplayer; timer expiry is explained ("Time's up — your selected answer was used.").
- Built from templates / structured strings, not hard-coded concatenated English, ready for i18n.

When Quiz is implemented, update How to play, Welcome / About where needed, Accessibility descriptions, automatic reading and Listen, and remove obsolete references to the 20 / 50 / 100 % Kit elements in Quiz, the old Feedback / Progress screens and the old Quiz reward mechanics.

---

## 8. Content

### 8.1 Development mock content — DECIDED requirement
- 4 categories × 2 difficulties × 5 questions = 40 artificial questions.
- Clearly marked DEVELOPMENT / MOCK; isolated from the real / final bank and from the current draft Extreme Weather questions; never included in pilot or production builds (excluded at build time, not only labelled; the data needs its own marker — the current ValidationStatus has only "draft" and "validated"). Mock texts should look obviously fake (e.g. "[MOCK] …").
- Same Question model as final content; correct answers spread across A / B / C / D; enough to test all categories, both difficulties, category selection, multiplayer, progress, the shortage rule, timer paths and accessibility / voice paths.
- Large scenarios the mock cannot fill are covered by generated fixtures in engine tests. With 5 questions per category and difficulty, most multiplayer single-category configurations will hit the shortage rule — useful for testing it.

### 8.2 Final bank — DECIDED principle
- About 600 validated questions, delivered later as CSV / Excel, replacing the mock without changing game logic (modes read content only through the content interface).
- Import as a build-time conversion to the app's content format with a validation report, not runtime CSV parsing.
- Columns to agree with the partners before they finish the spreadsheet: id, category, difficulty, prompt, options A–D, correct option, explanation, takeaway, resilience connection, source, validation status, language / translation.
- Risks to settle with the partners: takeaway ("Remember") and resilience connection ("Building resilience") are required by the learning state — if the spreadsheet only has an explanation, either they write two extra fields for ~600 questions (and per language) or the interface must handle missing fields; correct option as letter vs text; translations as rows or columns with a stable id; length guidelines (long texts lengthen the learning state and reading aloud); UTF-8 (Greek, Slovak), line breaks, quotes, Excel auto-formatting, consistent category and difficulty spelling, duplicates.

---

## 9. Shared foundations established during Quiz — DECIDED principle

Built for Quiz, designed so Trivia and future multiplayer / online play do not require rebuilding:
1. Pure, serialisable game state changed only through actions (the same logic could later run on a host / server).
2. Players from day one: players[] even for one player; answers recorded with player, question, category, selected option (or none), correctness and resolution (confirmed / time-out).
3. Turn order as a separate policy of local play, not built into answer logic (online Quiz would have several players answering the same question).
4. Question selection as a separate pure step with an injected random source (deterministic tests), able to work incrementally later (Trivia draws during play) — not implemented incrementally for Quiz.
5. Set-up configuration as typed data per game, with players and a session / control field kept separate (Facilitator and online stay possible); validated in one place; defaults in data.
6. Progress derived from answers, never stored: counts per player and per category; each game presents them its own way (no single generic progress formula).
7. Per-device view derived from the shared state, separate from game state.
8. Voice built from state through structured templates, with a reading budget per state.
9. One content interface for mock and final content, with the same validation; mock excluded from pilot builds by build configuration.
10. i18n structure from the beginning: interface and spoken strings in one place, templates rather than concatenation; English only for now.
11. Timer and other time-based behaviour outside the pure game logic (the logic receives the resolution action).

Not now: Trivia, die / wheel, Facilitator, online play (backend, rooms, QR, synchronisation), persistence / profiles, repetition avoidance across games, rankings / winners, translations.

### 9.1 Architecture check against Multiple Devices and the Facilitator role (2026-10-09)
Result: no blocker; no refactor now. Already compatible:
- players[] from day one; answers recorded per player with question, category, selected option and correctness — enough to reveal "who answered what" at the end of a round;
- progress, category results and the four Kit pieces derived per player from the answers;
- plain, serialisable state and injected randomness (the rules could later run on a host or server);
- question planning in its own pure step; set-up configuration as typed data without any facilitator or session field yet, so roles can be added without touching the game rules;
- the facilitator is not a player, so they are never in players[]; Facilitator + Player is a player with an extra role.

Two known, local changes for when Multiple Devices is implemented (both in src/core/quiz, with tests; not worth doing before then):
1. Answering model. Today the Quiz is turn-based: the ANSWER action has no player id (the player is the one whose turn it is) and one answer moves the question to its learning state. Multiple Devices needs simultaneous rounds: ANSWER carries the player id, a round collects one answer per player, and the round result is revealed when all have answered or the timer ends (§1.4). Single Player and One Device then become rounds with one active player.
2. Question planning policy. Today every player gets different questions (right for One Device, where later players would otherwise see the learning content in advance), and the shortage rule multiplies demand by the players. Multiple Devices needs the same question for everybody in a round. This becomes a planning option, with its own shortage rule.
Also later: the per-device view (§9.7) must hide round results until the reveal, for the facilitator too.

---

## 10. Audits — DECIDED working rule

The first general Antigravity audit is closed. Future audits are targeted to one concrete aspect and do not review the whole repository.

---

## 11. Contradictions and decisions for Fran and the team

Contradictions:
1. D-SCORE-01 forbids timers (and numerical scores); the optional timer and "X correct of Y" per category need its revision.
2. A live all-players status on the question screen vs the 320 px header and mobile scroll (§3.6 placement proposal).
3. "You mastered this category" overclaims after few questions (§3.10).
4. Running progress on the question screen vs the earlier "position aid, not a score" principle (accepted consciously, §3.5).
5. docs/02_GAME_DESIGN.md §4, MVP_DECISIONS.md and How to play / Welcome / About describe the old Kit elements and Quiz rewards; updated when Quiz is implemented.

To decide with the team:
1. D-SCORE-01 revision (timer; per-category counts).
2. Timer values (No timer / 30 / 60 / 90) and whether manual Listen pauses the timer.
3. Default questions per player (5 proposed) and whether 15 is offered with 3–4 players (duration).
4. Difficulty "Both" and default Basic.
5. Shuffle answer options or not (proposal: no).
6. Wording of the 100 % category message.
7. Direct start from Welcome with defaults.
8. Spreadsheet columns and length guidelines with the partners (§8.2).
9. Facilitator placement (§1.2) and its specific value.
10. Online play: priority and GDPR / backend implications (also for the project lead).
11. Trivia (before Trivia only): die A or B, die or wheel, parts per piece, turns, end of game, durations, piece names.

---

## 12. Register entries

D-MODE-01 — Main games Quiz and Trivia (Normal / Express as variants); players as set-up option; no Competitive or Complete-the-Kit modes (DECIDED).
D-FAC-02 — Facilitator placement: mode, option or control / session role; recommendation C (role / session configuration) (OPEN).
D-ONLINE-01 — Multi-device online play (host, room, QR / URL / code, browser only) (FUTURE; architecture must not block it).
D-PLAN-01 — Order Quiz → Trivia → Facilitator / host, strictly sequential, shared foundations during Quiz (DECIDED).
D-QUIZ-01 — Quiz set-up screen, options and defaults (§3.2) (DECIDED; defaults marked PROPOSED to confirm).
D-QUIZ-02 — Live game summary with "N questions each", total and live duration estimate (DECIDED).
D-QUIZ-03 — Questions per player, round-robin turns, different questions per player, equal distribution (DECIDED).
D-QUIZ-04 — Quiz progress as "X correct of Y questions", text only, learning progress not Kit (DECIDED).
D-QUIZ-09 — Quiz Resilience Kit: four pieces, one per category; piece progress = the category result; states not started / in progress / complete; short reward after a correct answer; four pieces on Result (DECIDED 2026-10-09, product owner; supersedes the 12-element model in Quiz).
D-ENTRY-01 — Home structure Single Player / Multiplayer (One Device / Multiple Devices) (DECIDED direction; FUTURE implementation).
D-FAC-03 — Facilitator is not a game mode: OFF / ON option of Multiple Devices only; ON = "Facilitator only" (does not play; control / projection screen) or "Facilitator + Player"; no advantage over players (DECIDED direction; FUTURE). **B9 (2026-11-04): "Facilitator only" implemented as the Create a room option, with no facilitation controls yet; "Facilitator + Player" out of B9 — MULTIPLAYER_TECHNICAL_DESIGN.md §14.6.**
D-MP-01 — Multiple Devices round rule: results revealed to everyone at the same time once all players have answered or the timer ends; nobody, including the facilitator, sees aggregated results earlier (DECIDED direction; FUTURE).
D-QUIZ-05 — Live multiplayer progress, unsorted, not a leaderboard (DECIDED; placement PROPOSED).
D-QUIZ-06 — Timer No timer / 30 / 60 / 90 with single resolution model and pauses (DECIDED; needs D-SCORE-01 revision).
D-QUIZ-07 — Shortage blocks Start with a message in the summary (DECIDED).
D-QUIZ-08 — Result per player with category breakdown, unsorted (DECIDED).
D-SEL-02 — "Selected" tag on the card's top border; stable card height; Confirm never moves (DECIDED, browser-tested).
D-TEXT-03 — Text size Small / Standard / Large / Extra large; control: four buttons (radio group), not a slider (levels DECIDED; control PROPOSED after prototype).
D-SPEECH-02 — Speech speed Slower 0.5× / Normal 1× / Faster 1.5× (DECIDED).
D-CONTENT-01 — Development mock content (40 questions), isolated, excluded from pilot / production builds; final bank via CSV / Excel build-time import (DECIDED).
D-KIT-02 — 4 categories → 4 Kit pieces; Kit completion only in Trivia (DECIDED model).
D-DIE-01 — Trivia die A (2 Choose + 4) vs B (1 Choose + 1 Random + 4); die or wheel (OPEN).
D-PROCESS-01 — Accessibility, voice, How to play and i18n part of every implementation (DECIDED working rule).
D-AUDIT-01 — Future audits targeted to one aspect (DECIDED working rule).
