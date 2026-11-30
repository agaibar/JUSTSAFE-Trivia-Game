# JUSTSAFE Trivia — the app

The game: React + TypeScript + Vite, an installable Progressive Web App (PWA). It works on
its own (Single Player and One device need no backend); accounts, saved games and
Multiple devices use the Django backend in `../backend` (see the repository README).

## Commands

| Command | What it does |
|---|---|
| `npm install` | Install the dependencies. |
| `npm run dev` | Development server on http://localhost:5199 (the port the account email links use). Forwards `/api` and `/ws` to the backend (`BACKEND_URL`, default http://localhost:8000). |
| `npm run dev:lan` | The same, also on the local network (phones on the same Wi-Fi; see `../scripts/lan-dev.ps1`). |
| `npm test` | The tests (Vitest). |
| `npm run lint` | Oxlint. |
| `npm run build` | Type-check and production build in `dist/`, with the service worker and the web app manifest. |
| `npm run preview` | Serves the production build (same proxy as `dev`): the way to test the PWA locally. |
| `npm run pwa-assets` | Regenerates the app icons in `public/` from `pwa-assets/icon-source.png`. |
| `npm run reading-report` | How long the automatic reading of each question lasts, per reading speed, against the times per question (`-- --dev` for the development questions, `-- --dir <path>` for any folder of question JSON). |

Development-only pages, never in the production build: `/sound-lab` (game sound variants)
and `/connection-check` (local-network test).

## Structure

- `src/content/` — the question bank and categories (game content, as JSON): real
  questions only, also on the development server (the initial bank:
  `src/content/questions/README.md`).
- `src/core/` — the game rules (pure TypeScript, no React).
- `src/hooks/`, `src/app/` — state and the app's own wiring (dialogs, rooms, local time,
  finished games, tab titles); `App.tsx` decides which screen is shown.
- `src/components/` — the interface.
- Text, in three separate layers (see `src/i18n/locale.ts`): interface wording in the
  `*Text.ts` modules; game content in `src/content/`; legal texts in `src/legal/`.
- `src/pwa/` — the service worker's registration and the "new version" notice.

## The PWA

- The service worker exists only in builds (`build`, `preview`), never with `npm run dev`.
- It keeps the app's own files on the device (JavaScript, styles, fonts, images, the
  question bank): Single Player and One device open and play without a connection.
- `/api` and `/ws` always go to the network and are never cached: accounts, saving games
  to an account, profile photos and Multiple devices need a connection.
- A new version is downloaded in the background and offered on Home only ("A new version
  is available · Update"); a game is never reloaded. Unless updated, it starts the next time
  the app is opened after every tab or window of it was closed.
- Service workers need a secure page: `localhost` or HTTPS. On the plain-HTTP local
  network (`dev:lan`) the app runs as an ordinary web page, without offline use.
- Deployment: serve `sw.js` and `manifest.webmanifest` without long caching
  (`Cache-Control: no-cache`); the hashed files in `assets/` can be cached for long.

The icons are **provisional** (derived from the JUSTSAFE logo) until the design partners
supply app icons. Limits and decisions:
`../01_PROJECT_DECISIONS/TECHNICAL_PREPARATION_2026-11.md`.
