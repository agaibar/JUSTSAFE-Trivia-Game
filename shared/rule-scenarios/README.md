# Shared rule scenarios

The game rules exist twice, on purpose:

- **TypeScript** (`justsafe-trivia-app/src/core/`) — the local authority for Single Player and
  One Device, which work with no backend.
- **Python** (`backend/play/rules/`) — the server's authority for Multiplayer.

The JSON files here are cases both implementations must answer **identically**. Each
suite runs them:

- `justsafe-trivia-app/src/core/trivia/sharedScenarios.test.ts` (Vitest, `npm test`)
- `backend/play/tests/test_shared_scenarios.py` (Django, `python manage.py test`)

A rule changed on one side only makes the other suite fail.

## Format

```json
{
  "format": 1,
  "game": "trivia",
  "cases": [
    { "name": "…", "rule": "next_player", "input": { … }, "expected": … }
  ]
}
```

- `rule` names a pure function each runner maps to its own implementation; a runner
  fails on a rule it does not know, so every rule is covered on both sides.
- Keys are camelCase (the frontend's naming); the Python runner converts them.
- Randomness is never left to chance: a case gives the random number(s) to use.
- Inputs carry their own data (no question bank): the cases test rules, not content.

## Rules covered (Trivia)

| Rule | What it checks |
|---|---|
| `die_faces` | one face per category, in order, then two Choose faces |
| `final_die_faces` | the final die (four Kit pieces): one face per category, no Choose |
| `roll_die` | the face for a random number in [0, 1): `floor(r × faces)` |
| `next_player` | a correct answer keeps the turn; a wrong one passes it, wrapping round |
| `kit` | each piece's parts and state from the answers, and whether the Kit is complete |
| `game` | a game from its start through scripted actions (roll, continue, choose, answer) with scripted random numbers and a tiny inline bank: the final session (C2) |

No question is asked twice in a game, to any player, until its category runs out (2026-12-15):
the Quiz `plan_questions` deals one deck per category to all the players, and the Trivia
`game` draws among the questions asked least in the whole game. Changing that rule changes
the expected plans and games here: regenerate them from one side and check the other.

Timeouts and skipped turns exist only on the server (the TypeScript engine has no timer in
C2): they are tested in Python only (`backend/play/tests/test_trivia_game.py`). Quiz cases
come with C5 (MULTIPLAYER_TECHNICAL_DESIGN.md §14).
