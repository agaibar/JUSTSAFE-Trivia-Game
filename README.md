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
- `backend/` — Django REST Framework API: accounts (with email verification and password reset), profile, saved games and statistics (SQLite for development; development data only). Optional: the game works without it. See backend/README.md.

## MVP Objective

Create an accessible climate resilience trivia game with:

- Quiz Mode
- Personal Trivia Challenge Mode
- Facilitator Mode
- Resilience Kit progression
- PWA deployment