# JUSTSAFE Trivia — Backend

Django + Django REST Framework API for JUSTSAFE Trivia. **Foundation only**: a health
endpoint, SQLite for development and tests, and the structure that accounts, saved games
and multi-device play will be added to in later phases.

The game does not need the backend: Trivia and Quiz run entirely in the browser
(`justsafe-trivia-app/`), with or without it.

## Architecture

```text
React/Vite PWA (justsafe-trivia-app/)   interface + game rules (src/core), runs on its own
        ↓  /api/…  (JSON over HTTP)
Django REST API (backend/)              API, persistence (later: accounts, games, progress)
        ↓
SQLite (development and tests)          PostgreSQL later, for any shared or deployed backend
```

- **Frontend**: the whole game — interface, game rules, content, accessibility settings
  (stored on the device). It will call the API only for features that need a server.
- **Backend**: the API and the data that must outlive a browser tab or be shared:
  later accounts (guest and email), players, saved games, progress, Resilience Kit,
  multi-device sessions.
- **SQLite now**: no installation or server, one local file, enough to build and test
  the API. It is **not** the shared or final database: no pilot or shared data goes in
  it. **PostgreSQL** is planned for any deployed environment (a later phase).
- **Not yet**: authentication, accounts, persistent games, deployment. See
  `01_PROJECT_DECISIONS/MVP_DECISIONS.md` §9.

## Structure

```text
backend/
├── manage.py
├── requirements.txt      pinned dependencies (Django, djangorestframework)
├── .env.example          environment variables the settings read (all optional locally)
├── config/               Django project: settings, root URLs, WSGI/ASGI entry points
└── api/                  HTTP API shared endpoints (health) and their tests
    ├── urls.py           /api/health/
    ├── views.py
    └── tests/
```

Later features become their own Django apps beside `api/` (for example `accounts/`,
`games/`), each with its models, migrations, serializers and tests, routed under `/api/`.

## Run it locally

Requires Python 3.12 (3.10+ works with Django 5.2). From the repository root:

```bash
cd backend
python -m venv .venv

# Activate the environment
.venv\Scripts\activate          # Windows (cmd / PowerShell)
source .venv/Scripts/activate   # Windows (Git Bash)
source .venv/bin/activate       # macOS / Linux

python -m pip install -r requirements.txt
python manage.py migrate        # creates backend/db.sqlite3 (not committed)
python manage.py runserver 8000
```

The API is then at http://localhost:8000/api/.

## Check that it is running

```bash
curl http://localhost:8000/api/health/
```

```json
{"status": "ok", "database": "ok"}
```

`503` with `{"status": "error", "database": "unavailable"}` means Django runs but cannot
reach its database.

With the frontend dev server also running (`npm run dev` in `justsafe-trivia-app/`), the
same endpoint is reachable through it at `/api/health/`: Vite forwards `/api` to the
backend (`BACKEND_URL`, default `http://localhost:8000`). The frontend's
`src/services/backendHealth.ts` uses it.

## Tests

```bash
python manage.py test
```

Covers the configuration checks (including the secret-key guard), migrations (none
missing) and the health endpoint.

## Configuration

Settings come from environment variables; none is needed locally (see `.env.example`):
`DJANGO_SECRET_KEY`, `DJANGO_DEBUG`, `DJANGO_ALLOWED_HOSTS`, `DJANGO_SQLITE_PATH`. The
built-in defaults are for local development only — any shared environment must set its
own secret key and turn debug off. With `DJANGO_DEBUG=false` and no `DJANGO_SECRET_KEY`,
Django refuses to start rather than run with the development key.
