# JUSTSAFE Trivia Game

Serious climate resilience game developed as a Progressive Web Application (PWA).

## Documentation

All project specifications are available in the docs folder:

- Product Requirements
- Game Design
- Software Design Specification
- Technical Design
- Development Plan

## Development

- `justsafe-trivia-app/` — the game: React + TypeScript + Vite PWA. `npm install`, `npm run dev -- --port 5199` (the port the account email links use). Works on its own.
- `backend/` — Django REST Framework API: accounts (with email verification and password reset), profile, saved games and statistics (SQLite for development; development data only); realtime WebSockets (Django Channels) for the coming multiplayer. Optional: the single-device game works without it. See backend/README.md.
- `shared/rule-scenarios/` — game-rule cases both rule implementations (TypeScript and the server's Python) must pass.
- `scripts/lan-dev.ps1` — local-network testing with phones on the same Wi-Fi (backend/README.md, "Local network").

## MVP Objective

Create an accessible climate resilience trivia game with:

- Quiz Mode
- Personal Trivia Challenge Mode
- Facilitator Mode
- Resilience Kit progression
- PWA deployment
## Licence

The source code is licensed under the **European Union Public Licence v. 1.2** (EUPL-1.2), the licence of the earlier AGORA Quiz; full text in [LICENSE](LICENSE).

The question bank and other game content (texts in `docs/`, the bank's spreadsheet and the questions built from it) are written by the project partners: their licence is not decided yet and is not covered by this one.
