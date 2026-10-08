# Game modes and Resilience Kit — design proposal

Status: PROPOSAL / OPEN. Not approved by the team, not implemented.
Date: 2026-10-08 (revised the same day after product-owner clarifications).
Path: design → team review (Fran and the team) → Antigravity audit → architecture → incremental implementation.

The current MVP (one category, 5 questions, three Extreme Weather elements unlocked at 20 / 50 / 100 %) stays as implemented until this proposal is approved. Nothing here changes the code, src/core, the Kit model, Accessibility or the D-FLOW flow.

---

## 1. Common concept

- 4 categories: Climate Science, Extreme Weather, Climate Justice, Disinformation.
- 4 Resilience Kit pieces, one per category. Questions do not create pieces; correct answers make progress towards the piece of their category.
- Piece names and texts are open; to be designed and validated with the partners concerned. The three current Extreme Weather elements are NOT the model for the final pieces.
- The Kit is the shared visual and motivational representation of learning.
- Progress rules are mode-specific and deliberately NOT unified into one formula (e.g. "every piece has a target N"). Each mode keeps the rule that serves its experience; the architecture must represent these differences cleanly (to be decided with Antigravity).
- Correct answers per category are the base data; percentages, when shown, are derived visuals.
- Only the pieces of the categories in play in a game are shown in that game.
- No separate "Complete the Kit" mode: a Quiz with the four categories already works with the four pieces, and Trivia Express already has a Kit-completion mechanic.

## 1b. Product structure (hypothesis — deliberate simplification)

Game modes:
1. Quiz — 1 player or multiplayer.
2. Trivia — Normal / Classic or Express / Elimination; 1 player or multiplayer.
3. Facilitator — Facilitator + Quiz, or Facilitator + Trivia.

- The number of players is a main set-up option of each mode, not a separate mode and not a secondary variant chosen afterwards. 1 player = individual game; 2 or more = players compete naturally within the same mode, each with their turn and their own progress and result under that mode's rules.
- No "Competitive" mode for now. It would only be reconsidered if specifically competitive rules appear that cannot be expressed as multiplayer within Quiz or Trivia.
- Facilitator is a distinct experience because it changes who controls the interaction: a facilitation layer over Quiz or Trivia that reuses their rules. Facilitator → players / groups, names, difficulty → choose game type (Quiz or Trivia) → that type's specific options. The facilitator selects and confirms the answer proposed by the player or group.
- This is a product proposal, not a technical architecture.

## 1c. Set-up screen per mode (UX principle, proposal)

- Each mode has one complete set-up screen, organised in sections, conceptually like the Accessibility panel — not a sequence of screens (mode → players → difficulty → questions → categories …).
- Quiz: number of players (1 / 2 / 3 / 4 …), player names / aliases, number of questions (5 / 10 / 15), categories, difficulty, future options.
- Trivia: number of players, names / aliases, difficulty, variant (Normal / Classic or Express / Elimination), future Trivia options.
- To be designed for 320 / 375 px, Extra large, screen readers, keyboard, touch targets, and scrolling where needed. Options must be navigable and read naturally; selecting an option never triggers an action that requires confirmation.

## 2. Quiz

- 5, 10 or 15 questions (provisional).
- One or more categories selected by the player or facilitator.
- One category: all questions belong to it; e.g. Extreme Weather 8 / 10.
- Several categories: as balanced as possible — 5 / 4 → 2, 1, 1, 1; 10 / 4 → 3, 3, 2, 2; 15 / 4 → 4, 4, 4, 3 (or equivalent). No artificial minimum of questions per category: 2 + 1 + 1 + 1 is acceptable.
- Remainder rule: open; it must be fair and never systematically favour the same category.
- Piece progress = correct answers ÷ questions assigned to that category.
- The result shows the player's performance and each piece's progress. A Quiz never requires completing a piece to be a satisfying result; progress is celebrated even when no piece is complete.
- Rewards: a correct answer adds discrete progress; no large overlay per correct answer.

## 3. Trivia (one mode, two variants)

### 3.1 Set-up
The Trivia set-up screen (§1c) includes the variant: Normal / Classic or Express / Elimination. Express is NOT a separate mode.

### 3.2 The die — OPEN, to discuss with Fran and the team
Before each question the player rolls a six-face die. Two candidate dice:

- A. 1 Choose a category + 4 categories + 1 Random category.
- B. 2 Choose a category + 4 categories (no Random).

Probabilities: A — each category 5/24 (≈ 21 %), Choose 1/6; chance of playing the category you want ≈ 37.5 %. B — each category 1/6, Choose 1/3; chance of playing the category you want 50 %. See the comparison in §6.1.

Preferred proposal for discussion: B — 50 % chance of the wanted category, 4 of 6 faces still a fixed category, simpler narration, no Random step (which does not change the distribution in Classic), at the cost of a player decision roughly one roll in three. NOT approved: the final decision will be taken with Fran and the team.

Random category is not discarded: to discuss whether its suspense, sense of chance and fun justify an extra phase, reading and interaction. It may be more useful in Express than in Classic because of elimination.

### 3.3 Choose a category
Follows the D-FLOW-02 pattern: select a category → selection is marked and can be changed → Confirm → the question follows. Never immediate on selection.

### 3.4 Classic / Normal
- Completed categories are NOT removed. If a completed category comes up, its question is played normally; the player keeps learning and can keep accumulating correct answers.
- The game never manipulates chance to guarantee Kit progress: it must feel like a real Trivia.
- Rule for completing a piece and end condition: open (not necessarily the same denominator as Quiz).
- Completing a piece can be a significant visual reward; completing the Kit, a special final reward.

### 3.5 Express / Elimination
- 4 pieces of 2 parts each: 2 correct answers in a category complete its piece.
- A completed category is removed from the die and can no longer come up through a random selection.
- The game ends when the 4 pieces are complete.
- Only one category left: no false choice between Choose / that category / Random. The die may still show a brief roll (about one second, exact duration open) that necessarily lands on the pending category. Text and voice stay honest and never suggest there was chance when there was none (e.g. "Last category: Climate Justice"). With reduced motion the animation is removed.
- Completing a piece is a reward and part of the elimination mechanic.

## 4. Rewards

- Correct answer: discrete progress (all modes).
- Piece completed: significant visual reward (Trivia; in Express also an elimination event).
- Kit completed: special final reward.
- A piece moving into the Kit is a design idea, not planned implementation.

## 5. Accessibility, How to play and read-aloud — part of every mode

Project rule (D-PROCESS-01): every new mode or variant, and every substantial flow change, includes in the same implementation:
1. How to play updated;
2. automatic reading and Listen updated, with natural narration of every new state;
3. important information never only visual;
4. no screen or state outside the automatic-reading system;
5. responsive and accessibility checks (320 / 375 / 1280; Standard / Large / Extra large; high contrast; keyboard; screen reader; touch targets).

Die and Trivia requirements:
- the die never communicates only through colour; the result always appears as text and is read automatically;
- removed categories are identified with text and semantic state, not only greyed out;
- Choose a category uses Select → Confirm;
- the die animation respects reduced motion; nothing depends on animation to understand what happened.

To study specifically later: colour blindness, contrast, icons / shapes besides colour, screen readers, text sizes, keyboard navigation, touch targets.

To narrate in Trivia: die result, category obtained, category chosen by the player, question, answer, result, piece progress, piece completed, Kit status, player's turn, end of game. In Express also: categories available, categories removed, piece completed, last pending category.

---

## 6. Critical review

### 6.1 Die A vs B
| | A: 1 Choose + 4 + Random | B: 2 Choose + 4 |
|---|---|---|
| Fun / suspense | Random adds a second reveal | One reveal; the suspense is "will I get to choose?" |
| Sense of chance | Slightly higher | Still clearly random (4 of 6 faces) |
| Player agency | Choose 1/6 | Choose 1/3 — noticeably more agency |
| Duration | Fewer choice steps (1 in 6 turns) | More choice steps (1 in 3 turns: select + confirm + reading); but reaching a needed category is faster, so Classic games end sooner |
| Simplicity | Six different outcomes, one of them two-step | Five outcomes, all one-step; easier to explain |
| Accessibility / read-aloud | Random needs two-step narration (narrate only the final category) | Simpler narration; more choice screens to narrate |
| Real value of Random | In Classic none for the odds (same 5/24 per category); in Express it does change odds (random among pending) | — |
| Implementation | Slightly more (extra outcome and narration) | Slightly less |

Assessment: in Classic, Random is purely theatrical — it costs a step and a reading every sixth turn for a suspense effect that the die roll itself already provides. B is simpler and gives more agency. My recommendation to bring to the team: B, unless the team values the second reveal as part of the "real trivia" feel.

### 6.2 Is B too controllable?
With B the player plays the category they want half of the time. In single-player Classic this is the player steering, not the game manipulating chance, so it respects §3.4; and 4 of 6 faces stay random. The real cost is pace: a choice screen in one turn out of three. In multiplayer it is a positive (tactical choice). Watch in testing whether players always choose their easiest category; in Classic that does not help, because all four pieces are needed.

### 6.3 Express — last category
Well resolved for sighted players. Points to settle: (a) the text and voice should be honest — e.g. "Last category: Climate Justice", not narrate a pretend roll; (b) with reduced motion the spin is skipped; (c) if the player keeps failing, the same one-second spin repeats every turn — consider showing it only the first time.

### 6.4 Express — 2 correct answers per piece
Reasonable: at least 8 correct answers; with ~70 % accuracy about 11–12 questions, plus choice steps — a session of roughly 15–20 minutes including learning, suitable for pilots. Two is the smallest value that still feels like building a piece (one would make the Kit a checklist). With several players, multiply the length by the number of players; this may need a lower value or a time limit in multiplayer Express — open.

### 6.5 Quiz minimum of 5 questions
Reasonable as a quick taste and for first contact in pilots. With one category, 5 questions give a meaningful 0–5 progress.

### 6.6 2 + 1 + 1 + 1 in a 5-question Quiz
Somewhat irregular (three pieces are binary, 0 / 1 or 1 / 1), but acceptable and honest if progress is shown as fractions ("1 of 1", "1 of 2") rather than as large bars that exaggerate a single answer. The fair remainder rule ensures the irregularity rotates between categories.

### 6.7 Are Classic and Express different enough?
Yes, as long as Classic's piece rule is defined: Express = short, guaranteed progress, elimination; Classic = longer, completed categories keep appearing, pure chance. If Classic also used "2 correct per piece", the only difference would be elimination — still a valid variant, but Classic's identity would then rely on length and repetition; decide Classic's rule with this in mind.

### 6.8 Natural narration without slowing the game
Feasible with a narration budget per mode:
- merge the roll result into the start of the question: "Climate Justice. Question 3: …";
- Random: only the final category; last category in Express: "Last category: …";
- Kit status only when it changes; in Express, available categories only after an elimination and on the choice screen;
- the choice screen reads the available categories once.
Automatic reading stays opt-in (D-READ decisions), so players who do not use it are not slowed down.

### 6.9 Set-up structure and multiplayer
1. Quiz / Trivia + number of players is cleaner than a Competitive mode: fewer modes to explain and narrate, one set of rules per mode. But multiplayer is not free: it adds turn hand-over ("Pass the device to Ana"), per-player results and Kits, and fairness rules. In Quiz each player must get the same category distribution (and ideally comparable questions); in Trivia, whether a correct answer keeps the turn (a classic competitive rule) must be decided. These are multiplayer rules inside each mode, not a reason for a separate mode.
2. Multiplayer implies a winner or a comparison. That is in tension with D-SCORE-01 (no rankings) and with the MVP exclusions (multiplayer, rankings): it needs an explicit product decision on how results are compared (e.g. each player's Kit side by side, without a ranking table).
3. Facilitator as a layer over Quiz / Trivia is coherent. To avoid a third set-up screen: Facilitator → choose Quiz or Trivia → the same set-up screen of that mode, with the facilitator's fields (groups instead of players). What actually differs: one shared or projected screen, the facilitator confirms, reading aloud for a room, and possibly facilitator controls (pause for discussion, reveal). The set-up wording must clearly distinguish pass-and-play players from facilitated groups.
4. A single set-up screen can get long: Quiz has about six sections; with four player names, at 320 px and Extra large it is several screens of scroll (the Accessibility panel is a precedent).
5. Organisation so it does not overwhelm:
   - sensible defaults for everything (e.g. 1 player, 10 questions, all categories, Basic, Classic), so Start works immediately;
   - order by impact: players → game-defining options (questions and categories, or variant) → difficulty → future options;
   - default names ("Player 1", "Player 2") so typing is optional — typing on a phone is a barrier for many older users;
   - a short summary next to Start ("2 players · 10 questions · 4 categories"), which Listen can also read.
6. Dynamic options: only where they follow directly from another choice (name fields appear with the number of players; Express-specific options only with Express). Changes never reorder or remove content above the focused control, never move focus, and are announced politely. No hidden "advanced" panels for now.
7. Extra large and screen readers: each section a fieldset with a legend; native radio groups and checkboxes (as in Accessibility); labelled name fields ("Player 2 name"); categories as checkboxes with at least one required, with a clear message instead of a silently disabled Start; Start at the end of the form. Automatic reading should not read the whole form; Listen reads the configuration summary.
8. Maximum number of players: open (pass-and-play beyond 4 gets slow; larger groups belong to Facilitator).

### 6.10 Die B vs A, revisited
B remains the better default. In multiplayer, Choose one roll in three adds a tactical decision, which is positive. Using the same die in Classic and Express keeps one thing to explain; with B, Express needs no Random face — as categories are removed, the die keeps Choose and the pending categories. If the team wants Random's suspense, A could be kept for Express only, at the cost of two different dice to explain and narrate.

### 6.11 Other points
- Removal of faces is easier to show with a wheel / spinner (segments disappear) than with a die (faces cannot vanish). The visual metaphor is open.
- The Trivia engine must draw the next question during play (not all at the start), with an injectable random source for tests, and new phases (roll, choose category) — main architecture topic for Antigravity.
- Contradictions to resolve before implementation: D-SCORE-01 (no numerical score) vs "8 / 10" per category; D-REWARD-01 ("element" → "piece"); docs/02_GAME_DESIGN.md §4 (several elements per area, 20 / 50 / 100 % thresholds, single-category Challenge); MVP_DECISIONS.md and the How to play / Welcome / About texts ("unlocking elements"); a mode named "Trivia" inside "JUSTSAFE Trivia"; avoid "Trivial" in names (trademark association); verify consistency with the Grant Agreement's description of the game (Task 5.1) and flag to the project lead if significant.

### 6.12 To discuss with Fran and the team before implementing
1. Die A or B (B preferred for discussion); keep Random or not, and whether only in Express.
2. Classic: rule to complete a piece; end condition; safety limit.
3. Express: 2 correct answers per piece; value with several players; last-category presentation.
4. Quiz remainder rule; behaviour when a category runs short of questions; difficulty filter.
5. D-SCORE-01 update for "X / Y" per category.
6. The 4 piece names and texts (partners).
7. Die or wheel as the visual metaphor.
8. Mode names ("Quiz", "Trivia", "Classic / Express").
9. Target game durations for pilots (older adults, schools).
10. Narration budget per mode.
11. Product structure: Quiz and Trivia with players as set-up, Facilitator as a layer, no Competitive mode.
12. Multiplayer rules: turn hand-over, keeping the turn on a correct answer (Trivia), equal distribution per player (Quiz), maximum players, comparing results without rankings (D-SCORE-01).
13. Set-up screen: sections, defaults, and the difference between pass-and-play players and facilitated groups.

---

## 7. Proposed register entries (status: proposed / open)

D-KIT-02 — 4 categories → 4 Kit pieces; names and texts to be validated with partners (proposed / open).
D-PROG-01 — Correct answers per category as base data; percentages only derived visuals; progress rules are mode-specific, not unified (proposed / open).
D-MODE-01 — Quiz: 5 / 10 / 15 questions, balanced distribution with a fair remainder rule, progress per assigned questions, results celebrate progress (proposed / open).
D-MODE-02 — Trivia: one mode with variants Classic / Normal and Express / Elimination chosen in the set-up screen; Classic does not remove completed categories nor manipulate chance (proposed / open).
D-MODE-03 — Trivia Express: 2 correct answers per piece; completed categories removed from the die and from random selection; last-category guaranteed roll (proposed / open).
D-DIE-01 — Die A (1 Choose + 4 + Random) or B (2 Choose + 4); B preferred for discussion, not approved (open; final decision with Fran and the team).
D-MODE-04 — No separate "Complete the Kit" mode (proposed / open).
D-MODE-05 — Product structure: Quiz and Trivia with number of players as a main set-up option (1 = individual, 2+ = multiplayer); no separate Competitive mode; Facilitator as a layer over Quiz or Trivia (proposed / open).
D-SETUP-01 — One complete, sectioned set-up screen per mode, with defaults that allow starting immediately (proposed / open).
D-REWARD-02 — Reward hierarchy per mode (proposed / open; would revise D-REWARD-01).
D-PROCESS-01 — Every new mode, variant or substantial flow change includes from its initial design: accessibility, responsive, automatic reading, Listen, keyboard, screen readers, high contrast, reduced motion and text-size support; How to play is updated when the rules are implemented (product-owner working rule).
