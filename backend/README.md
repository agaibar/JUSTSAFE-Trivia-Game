# JUSTSAFE Trivia — Backend

Django + Django REST Framework API for JUSTSAFE Trivia: email accounts with a profile,
email verification and password reset, saved games and statistics derived from them.
SQLite for development and tests.

**Development and testing only, with fictitious data.** Accounts and personal data must
not be used in a real pilot before the personal-data review with the project lead (see
[Personal data](#personal-data-before-a-real-pilot)).

The game does not need the backend: Trivia and Quiz run entirely in the browser
(`justsafe-trivia-app/`), for guests and with Django stopped.

## Architecture

```text
React/Vite PWA (justsafe-trivia-app/)   interface + game rules (src/core), runs on its own
        ↓  /api/…  (JSON over HTTP, same origin, session cookie)
Django REST API (backend/)              identity, saved games, statistics
        ↓
SQLite (development and tests)          PostgreSQL later, for any shared or deployed backend
```

- **Frontend**: the whole game — interface, rules, content, players, accessibility
  settings (on the device). It remains the source of the game mechanics.
- **Backend**: identity (accounts, profile), persistence (finished games) and statistics.
  It is not a second game engine: it stores results, it does not replay games.
- **SQLite now**: one local file, enough to build and test the API; not the shared or
  final database. **PostgreSQL** is planned for any deployed environment (later phase).

## Structure

```text
backend/
├── manage.py
├── requirements.txt      Django, djangorestframework, Pillow (pinned)
├── .env.example          environment variables the settings read (all optional locally)
├── config/               settings, root URLs, WSGI/ASGI
├── api/                  shared endpoints: health
├── play/                 Multiplayer foundation (phase C0): WebSocket health, shared rules
│   ├── consumers.py  routing.py   ws/health/
│   ├── rules/        pure Python rules (no Django), checked against shared/rule-scenarios/
│   └── tests/
├── accounts/             User (email login), Profile, photo handling, auth endpoints
│   ├── models.py  services.py  photos.py  serializers.py  views.py  signals.py
│   └── tests/
└── games/                GameRecord, GameCategoryResult, statistics
    ├── models.py  services.py  serializers.py  views.py
    └── tests/
```

Rules live in each app's `services.py` (and `photos.py`); views only translate HTTP.

## Data model

```text
User ──1:1── Profile
  └──1:N── GameRecord ──1:N── GameCategoryResult
```

| Model | Stored | Notes |
|---|---|---|
| `accounts.User` | `email` (unique, the login), `email_verified`, password hash, `is_active`, `is_staff`, `date_joined` | Django authentication. No username, no first/last name. |
| `accounts.Profile` | `display_name`, `photo`, `country` (ISO 3166-1 alpha-2), `birth_year` | All optional. Created with the account. Never a full date of birth. |
| `games.GameRecord` | `game_type` (trivia / quiz), `play_mode` (single / one_device), `player_count`, `difficulty`, `parts_per_piece` (Trivia), `finished_at`, `client_game_id` | One row per **finished** game of the account holder. |
| `games.GameCategoryResult` | `category_id`, `answered`, `correct` | Every category of the game, including those with 0 answers. |

**Derived, never stored:** questions answered and correct answers of a game (sums of its
categories); Trivia Kit pieces completed (categories with `correct >= parts_per_piece`);
whether a Trivia game was won (the holder's Kit is complete — the game ends when the first
player completes it); all statistics.

**Deliberately not stored:** question texts, individual answers, interface events,
abandoned games, and the names of the other players of a One Device game (people without
an account — only how many played).

**Constraints in the database**, not only in Python: `answered >= 0`, `correct >= 0`,
`correct <= answered`; a category once per game; Single Player = 1 player, One Device =
2–4; `parts_per_piece` only (and always) for Trivia; valid choices; a game saved once per
`client_game_id` (a retried save is not duplicated); valid country codes and birth year
≥ 1900 (≤ the current year, checked by the API).

## Authentication

Django **session authentication + CSRF**, no JWT. The frontend and the API share one
origin (the Vite proxy in development, a reverse proxy when deployed), so:

- the session cookie is **HttpOnly** (scripts cannot read it), `SameSite=Lax`, and
  `Secure` whenever debug is off;
- `GET /api/auth/session/` tells the frontend whether someone is signed in and sets the
  CSRF cookie. The token comes back to the frontend in an `X-CSRFToken` **response header**
  (session check, register, sign-in — which renews it — and sign-out); the frontend keeps
  it in memory and sends it in `X-CSRFToken` with every change. It never reads the cookie.
  After a CSRF refusal it asks the session check for the current token and sends the
  change once more. CSRF is checked on every change, also registration and sign-in (login
  CSRF); a foreign origin is refused;
- the cookies have names of their own, `justsafe_sessionid` and `justsafe_csrftoken`
  (`DJANGO_SESSION_COOKIE_NAME`, `DJANGO_CSRF_COOKIE_NAME`): a shared host may run other
  Django applications whose default `sessionid`/`csrftoken` would otherwise collide
  (2026-12-09, development.ibercivis.es: `403 CSRF token … incorrect` when signed in);
- signing out happens only when the backend has ended the session: if it refuses, the
  app says so and stays signed in;
- passwords: Django's hashing and the four standard password rules;
- sign-in and registration: at most 10 attempts per minute per client; one message for an
  unknown email or a wrong password.

JWT would need the token stored where scripts can read it, plus refresh handling, with no
benefit for a same-origin web app.

## Email verification and password reset

**Verification.** A new account is created unverified and a verification email is sent
(after the registration commits). The link opens the frontend at
`#verify-email/<uid>/<token>`, which calls `POST /api/auth/verify-email/`; the screen then
says the email is verified. A signed-in, unverified person can ask for a new link
(`POST /api/auth/resend-verification/`) from the "Check your email" step or the Profile.

**Unverified accounts (MVP policy, product owner).** Nothing is blocked: an unverified
account can sign in, play, save games and edit its profile. The interface says the email is
not verified yet (Welcome line, Profile) and offers to send the link again. Guests are not
affected at all.

**Password reset.** "Forgot your password?" sends `POST /api/auth/password-reset/` with an
email; the answer is **always** "If an account exists for this email, we have sent you a
password reset link." The email's link opens `#reset-password/<uid>/<token>`; the new
password (Django's password rules) is sent to `POST /api/auth/password-reset/confirm/`. The
person then signs in with it. Every session of the account ends (Django ties sessions to the
password); the email counts as verified (the person has just received it).

**Security.**
- Tokens: Django's own mechanism (`PasswordResetTokenGenerator`; `accounts/tokens.py`).
  Reset uses `default_token_generator`; verification a subclass with its own salt and the
  address and verification state in the hash. Nothing is stored; links expire after
  `DJANGO_LINK_TIMEOUT_SECONDS` (default 24 h) and stop working once used (the password,
  or the verification state, changed).
- Links put the token in the URL **fragment** (`#…`): it is never sent to a server, never
  logged by one, and never leaks in a `Referer` header. The frontend removes it from the
  address bar as soon as it reads it.
- No account enumeration through password reset: the same answer and status whether or
  not the address has an account, and nearly the same response time (the email is sent
  off the request, so only a database lookup differs); deactivated accounts get nothing.
- Limits: requests that send an email, 5 per hour per client (signed-in user, or IP);
  links and sign-in, 10 per minute; one reset email per address per 10 minutes, whoever
  asks (no inbox flooding). CSRF on every change, also the public ones.
- Emails carry no personal data beyond the recipient address: no name, the address is not
  repeated, only the link.
- **Registration and existing emails — a conscious MVP decision** (product owner, for the
  architecture review): creating an account with an email that already has one answers
  "This email is already registered." with the code `email_registered`, and the form offers
  **Sign in** and **Forgot your password?** (keeping the typed email). This lets anyone
  check whether an address is registered; it is accepted for usability. Hiding it would
  need a different sign-up flow (no immediate sign-in), which conflicts with the "play
  while unverified" policy. Password reset, by contrast, never reveals it.

## Emails

Settings read from environment variables (`.env.example`); nothing is hard-coded.

| `DJANGO_EMAIL_BACKEND` | What happens to an email | Use |
|---|---|---|
| `console` (default) | Printed in full in the terminal running Django (copy the link from there) | Quick local work |
| `file` | Written to `backend/sent-emails/` (one `.log` file per email, MIME format; git-ignored) | Keeping emails to inspect |
| `smtp` | Sent to a real SMTP server: `DJANGO_EMAIL_HOST`, `DJANGO_EMAIL_PORT`, `DJANGO_EMAIL_HOST_USER`, `DJANGO_EMAIL_HOST_PASSWORD`, `DJANGO_EMAIL_USE_TLS` / `DJANGO_EMAIL_USE_SSL`, `DJANGO_DEFAULT_FROM_EMAIL` | A local mail catcher, or a real inbox |

`DJANGO_FRONTEND_URL` (default `http://localhost:5199`) is where the links lead.

### Local development inbox: Mailpit (recommended)

```text
Django ──SMTP 127.0.0.1:1025──► Mailpit ──► web inbox http://localhost:8025
```

Mailpit is a free, open-source local mail catcher (one program, **not** a project
dependency). Every email Django sends lands in its web inbox, with clickable links; nothing
leaves the computer, so any address works (real or invented).

1. **Install once** (Windows): `winget install --id axllent.mailpit --exact --scope user`
   (or download it from https://mailpit.axllent.org/). Open a new terminal afterwards so
   `mailpit` is on the PATH.
2. **Start Mailpit** (a terminal of its own), listening only on this computer:
   ```powershell
   mailpit --listen 127.0.0.1:8025 --smtp 127.0.0.1:1025
   ```
   SMTP: port **1025**. Inbox: **http://localhost:8025**.
3. **Start Django pointing at it** (another terminal, in `backend/`):
   ```powershell
   # PowerShell
   .venv\Scripts\activate
   $env:DJANGO_EMAIL_BACKEND='smtp'; $env:DJANGO_EMAIL_HOST='127.0.0.1'; $env:DJANGO_EMAIL_PORT='1025'
   python manage.py runserver 8000
   ```
   ```bash
   # Git Bash
   source .venv/Scripts/activate
   DJANGO_EMAIL_BACKEND=smtp DJANGO_EMAIL_HOST=127.0.0.1 DJANGO_EMAIL_PORT=1025 python manage.py runserver 8000
   ```
4. **Start the frontend** (a third terminal, in `justsafe-trivia-app/`): `npm run dev -- --port 5199`.
   Open **http://localhost:5199**.

Running servers while testing: Mailpit (1025, 8025), Django (8000), Vite (5199).

The variables only live in that terminal: a Django started without them uses the console
backend (emails printed in its terminal, not in Mailpit). Mailpit keeps its inbox while it
runs; "Delete all" in its interface empties it.

### Later: a real SMTP server

The application is not tied to Mailpit: it is only the development destination of the same
SMTP settings. For a real inbox (a test account of any SMTP provider) or, later, the
production provider, set in the environment — **never in a committed file**:

```text
DJANGO_EMAIL_BACKEND=smtp
DJANGO_EMAIL_HOST=smtp.example.org        DJANGO_EMAIL_PORT=587
DJANGO_EMAIL_HOST_USER=…                  DJANGO_EMAIL_HOST_PASSWORD=…
DJANGO_EMAIL_USE_TLS=true                 (or DJANGO_EMAIL_USE_SSL=true with port 465)
DJANGO_DEFAULT_FROM_EMAIL="JUSTSAFE Trivia <no-reply@your-domain>"
DJANGO_FRONTEND_URL=https://the-public-address-of-the-frontend
```

**Pending for production:** choosing the email provider; a sending domain with SPF, DKIM
and DMARC (so emails are not marked as spam); the public frontend address for the links;
sending from a task queue rather than a thread; secrets stored by the hosting platform.

**Languages.** Emails are English now. Their sentences live only in
`accounts/emails.py`, marked for translation (`gettext`); the frontend's account texts live
only in `src/account/accountText.ts`. Localising (English, Greek, Slovak at least) will
translate those two places and choose the person's language; no i18n is set up yet.

## Guests

A guest is simply someone not signed in. **No account, row or cookie identity is created
for guests** — not a fake user. They play exactly as before, entirely in the browser;
nothing is sent to the backend. The public endpoints are health and the auth endpoints;
everything else answers 403 to a guest. A future "Create an account to save your
progress" can send a finished game with the same `POST /api/games/` body.

## Endpoints

| Method and path | Who | What |
|---|---|---|
| `GET /api/health/` | public | `{"status": "ok", "database": "ok"}` (503 if the database is unreachable) |
| `GET /api/auth/session/` | public | `{"authenticated": bool, "account": {email, email_verified, profile} \| null}`; sets the CSRF cookie |
| `POST /api/auth/register/` | public | `{email, password, display_name?}` → 201, account created with its profile, signed in |
| `POST /api/auth/login/` | public | `{email, password}` → 200 account |
| `POST /api/auth/logout/` | public | 204 |
| `POST /api/auth/verify-email/` | public | `{uid, token}` from the verification link → 200; 400 if invalid, expired or used |
| `POST /api/auth/resend-verification/` | signed in | 204 (nothing sent if already verified) |
| `POST /api/auth/password-reset/` | public | `{email}` → 200, always the same answer |
| `POST /api/auth/password-reset/confirm/` | public | `{uid, token, new_password}` → 204; 400 if invalid link or weak password |
| `DELETE /api/account/` | signed in | `{password}` → 204: the account and all its data are deleted |
| `GET`, `PATCH /api/profile/` | signed in | `{display_name, country, birth_year, photo_url}`; PATCH any subset; `""` / `null` clears |
| `PUT`, `DELETE /api/profile/photo/` | signed in | multipart `photo` → the profile; DELETE removes it |
| `POST /api/games/` | signed in | a finished game (below) → 201, or 200 if already saved |
| `GET /api/games/?limit=5` | signed in | the holder's recent games, newest first (1–20), with derived figures |
| `GET /api/stats/` | signed in | absolute counts, never percentages (below) |

A signed-in user only ever reaches their own profile, games and statistics: every query
is filtered by the session's user, and no endpoint takes a user id.

`POST /api/games/` body:

```json
{
  "client_game_id": "a UUID chosen by the frontend for this game",
  "game_type": "trivia",
  "play_mode": "one_device",
  "player_count": 3,
  "difficulty": "basic",
  "parts_per_piece": 2,
  "categories": [
    {"category_id": "climate-science", "answered": 3, "correct": 2},
    {"category_id": "extreme-weather", "answered": 2, "correct": 2},
    {"category_id": "climate-justice", "answered": 1, "correct": 0},
    {"category_id": "disinformation", "answered": 0, "correct": 0}
  ]
}
```

`categories` are the account holder's results (One Device: Player 1, the account holder;
their name can still be changed in the set-up) for **every** category of the game. Quiz
games omit `parts_per_piece`. A Single Player Trivia game must have a complete Kit (it only
ends that way).

`GET /api/stats/`:

```json
{
  "trivia": {"games_played": 12, "games_won": 7, "questions_answered": 84, "correct_answers": 67},
  "quiz": {"games_played": 3, "questions_answered": 30, "correct_answers": 21}
}
```

## Profile photos

Optional. Accepted: JPEG, PNG or WebP, up to 5 MB and 40 megapixels. Stored re-encoded as
a WebP of at most 512 × 512 px under a random name: no metadata survives (EXIF, including
any GPS location). Replacing or removing a photo deletes the old file.

Files go through Django's storage API: in development the local `backend/media/` folder
(git-ignored), served by Django at `/api/media/…` only while debug is on. An external
object storage later replaces it in settings (`STORAGES`), without changing the models.
Photo URLs are unguessable but not access-controlled.

## Deleting an account

`DELETE /api/account/` (password required) or `accounts.services.delete_account(user)`:

- `User` → `Profile`: CASCADE; the photo file is deleted after the transaction commits
  (`accounts/signals.py`, so it also happens when a user is deleted any other way);
- `User` → `GameRecord` → `GameCategoryResult`: CASCADE.

Nothing personal is left behind: other tables hold no reference to the user. The frontend
screen for it comes in phase B; before a real pilot it must be available to users.

## Personal data (before a real pilot)

Collected: the email (needed for the account); optionally display name, photo, country,
birth year. Nothing without a clear purpose. JUSTSAFE may be used with students and
other vulnerable groups. **Before accounts are used in a real pilot**, review with the
project lead (MVP_DECISIONS.md §9):

- legal basis and consent where needed;
- information given to users (privacy notice);
- data retention;
- rights of access and erasure (deletion is already possible: above);
- **minors** (in Spain, under 14 needs parental consent) — the birth year is optional and
  is not yet used to check age;
- the procedure to delete an account and its data.

## Realtime (WebSockets) — multiplayer foundation (C0)

Django runs as an **ASGI** application (`config/asgi.py`) served by **Daphne**: `daphne` is
first in `INSTALLED_APPS`, so `python manage.py runserver` serves both HTTP and WebSockets.
**Django Channels** routes WebSockets under `/ws/`; the frontend's dev server forwards
`/ws` like `/api` (same origin).

- `ws/health/` (C0): on connect the server sends `{"type": "hello", "status": "ok",
  "server_time": …}`; each `{"type": "ping", "id": …}` gets `{"type": "pong", "id": …,
  "server_time": …}`; anything else gets `{"type": "error", "code": …}`. No rooms, no
  identity yet (MULTIPLAYER_TECHNICAL_DESIGN.md, C1 onwards).
- Only browsers from the allowed hosts can open a socket (Origin check), and the signed-in
  user is known from the session cookie, as in the REST API. The Origin check reads
  `DJANGO_ALLOWED_HOSTS` **when the server starts**: set the LAN address before starting.
- **Channel layer:** in memory by default (one process — development, LAN tests, automated
  tests). `REDIS_URL` switches to Redis (several processes, production; needs
  `pip install channels-redis` then). Redis only delivers events between processes; game
  state will live in the database. Nothing is installed for Redis now.
- `play/rules/` — the server's game rules, pure Python. They must answer the shared
  scenarios (`../shared/rule-scenarios/`) exactly like the frontend's TypeScript rules;
  C0 covers the die, the turn rule and the Kit.

### Rooms (C1)

Rooms for multiplayer on several devices (MULTIPLAYER_TECHNICAL_DESIGN.md §14.2). Guests
need no account; a signed-in player is linked to the account. After pulling C1, run
`python manage.py migrate` (it adds the `play` tables).

| Request | What it does |
|---|---|
| `POST /api/rooms/` `{display_name, config}` | Create a room (LOBBY); the creator is its host. Answers `{room, participant_id, token}`. |
| `GET /api/rooms/<code>/` | Can it be joined? `{joinable: open \| full \| started \| closed, …}` (404 if unknown). |
| `POST /api/rooms/<code>/join/` `{display_name, token?}` | Join; with this device's token (or the same account) the same participant is resumed. |
| `POST /api/rooms/<code>/leave/` `{token}` | Leave: in the lobby the seat is free at once; the host leaving closes the room. |

Refusals answer `{code, detail}` (`not_found`, `closed`, `started`, `full`, `left`,
`not_participant`). Creating and joining are throttled (`rooms`: 30 per minute).

The live lobby is `ws/rooms/<code>/`: the first command identifies the device
(`{"type": "command", "name": "IDENTIFY", "payload": {"token": …}}` — never in the URL), then
`HEARTBEAT` (every 20 s) and `START` (host only, all seats held and connected). Every
change reaches every device as `{"type": "event", "name", "version", "payload", "state"}`
with the full room snapshot. Lobby rules: a dropped device keeps its seat 30 s; the host
gone 30 s, or alone 10 minutes, closes the room. The join link in every snapshot
(`join_url`) is `DJANGO_FRONTEND_URL` + `/#join/<CODE>` — the QR encodes it, so on the LAN
`DJANGO_FRONTEND_URL` must be the LAN address (`scripts/lan-dev.ps1 -Start` sets it).

## Local network (phones on the same Wi-Fi)

Free: this computer serves, phones on the same Wi-Fi connect; no domain, hosting or HTTPS.
Every device opens **one** address — Vite on the computer's LAN IP, port 5199 — and Vite
forwards `/api` and `/ws` to Django on `127.0.0.1:8000`. Django, Mailpit and their ports
stay private to the computer.

1. **Find the address and check the setup** (from the repository root, PowerShell):
   ```powershell
   .\scripts\lan-dev.ps1
   ```
   It shows the current Wi-Fi address (it changes with the network and DHCP — check it
   each session; virtual adapters such as VirtualBox's `192.168.56.1` are ignored),
   whether the network is **Private**, and whether the firewall allows port 5199.
2. **Once:** the Wi-Fi network must be *Private* (Settings › Network & internet › Wi-Fi ›
   the network › Network profile type: Private), and the firewall needs an inbound rule
   for TCP 5199 — from an **administrator** PowerShell:
   ```powershell
   .\scripts\lan-dev.ps1 -AddFirewallRule
   ```
   (Private profile, local subnet only. Remove it any time from Windows Defender Firewall ›
   Inbound rules › "JUSTSAFE Trivia dev (TCP 5199)".)
3. **Start** Django and Vite configured for the LAN (two new windows), adding `-Mailpit`
   to send account emails to Mailpit:
   ```powershell
   .\scripts\lan-dev.ps1 -Start -Mailpit
   ```
   or by hand: Django with `DJANGO_ALLOWED_HOSTS=localhost,127.0.0.1,<LAN-IP>` and
   `DJANGO_FRONTEND_URL=http://<LAN-IP>:5199` (`runserver 127.0.0.1:8000`), and
   `npm run dev:lan` in `justsafe-trivia-app/` (plain `npm run dev` stays on this computer).
4. **On the phone:** `http://<LAN-IP>:5199/connection-check` (development only) shows
   whether the app, `/api` and the WebSocket answer; `http://<LAN-IP>:5199/` is the game.

Plain HTTP on the LAN: the phone does not treat it as a secure context (no installable
PWA or service worker there, no "Copy link" button, and no **screen wake lock**: the
screen may dim while playing); fine for testing. Game sounds, reading aloud, the timers,
the WebSocket and the local history work over HTTP.

**If a phone's browser does not open the address** (seen once with Chrome on Android while
Samsung Internet on the same Wi-Fi worked) — browser settings, not the app:
- Type the address with `http://` (or use the QR, which carries the full link). Chrome's
  *Always use secure connections* (Settings › Privacy and security) may try HTTPS first and
  show a warning: choose to continue to the site, or turn the option off for the test.
- The phone must be on the **same** Wi-Fi as the computer — not a guest network (guest
  networks often isolate devices), not on mobile data, with no VPN or *Private DNS* app
  rerouting traffic.
- `/connection-check` on that phone tells apart "page not reached" (network, firewall,
  browser) from "page reached, API or WebSocket failing" (Django not started with the LAN
  address in `DJANGO_ALLOWED_HOSTS`).

**Manual test of rooms (C1)** — this computer as host, one or two phones:
1. Computer: Multiplayer › Multiple devices › Create a room (e.g. 3 players) › Create room.
   The lobby shows the code, the QR and `Join a room at http://<LAN-IP>:5199/#join/<CODE>` (the same link as the QR).
2. Phone: scan the QR with the camera → Join a room with the code filled in → type a name
   → Join room. The computer shows the player at once; the phone shows "you".
3. Second phone (or a second browser): join with the **same name** → "María (A)",
   "María (B)". Start becomes available only when every seat is taken.
4. A phone presses Leave the room → the seat is free at once; join again.
5. Reload a phone → back in the lobby as the same player. Lock it for less than 30 s →
   back as the same player; turn Wi-Fi off for more than 30 s → its seat is freed.
6. Host presses Start game → every device moves to the game together (a Trivia room: the
   die; a Quiz room still shows "The game has started" until phase C5).
7. Another device opens the link → "This game has already started. New players cannot
   join."

**Manual test of Trivia on several devices (C2)** — run `python manage.py migrate` first;
create a Trivia room with a time limit (e.g. 30 seconds) for 2–4 players:
1. Only the player whose turn it is (the host first) can roll, choose and answer; every
   other device shows the same screen with "Waiting for Ana to roll…", the question
   without a Confirm button, and the time left.
2. A wrong answer: everyone sees the correct answer and the learning content ("Ana's
   answer" on the other devices); Next passes the turn. A correct answer: Roll again.
3. Let the time run out: "You ran out of time." on that phone, "Ana ran out of time."
   on the others; Continue passes the turn. An answer confirmed at zero is refused.
4. Reload a phone during its question → the same question and the time left; it can
   still answer.
5. Lock a phone (or turn its Wi-Fi off) for more than 30 s during its turn → the turn
   passes to the next player. Back → it plays again at its next turn.
6. Play until someone completes their Kit → every device shows the celebration at once;
   each goes to the results with its own See results. A reload then still shows the game.
The development server plays the practice questions (4 categories); without `DEBUG` the
server uses the real content (`DJANGO_PLAY_CONTENT_DIR` replaces both).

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

The API is then at http://localhost:8000/api/. With the frontend dev server running
(`npm run dev` in `justsafe-trivia-app/`), use it through the frontend's origin instead:
Vite forwards `/api` to the backend (`BACKEND_URL`, default `http://localhost:8000`),
keeping the browser's Host so cookies and CSRF work as in production.

## Check that it is running

```bash
curl http://localhost:8000/api/health/
```

```json
{"status": "ok", "database": "ok"}
```

`503` with `{"status": "error", "database": "unavailable"}` means Django runs but cannot
reach its database.

## Tests

```bash
python manage.py test
```

Rooms (C1): codes, creation, joining and resuming (guests and accounts, no duplicate
participants), capacity, leaving, the host leaving, start only when full, expiry (30 s
grace, 10 minutes alone), concurrency, duplicate-name labels, the join link from
`FRONTEND_URL`, the rooms API, and the room socket (events to every device, permission
checks, invalid commands, stale sockets). Configuration and migrations; health; WebSocket health (`ws/health/`: hello, ping/pong,
invalid messages, clean close, foreign origins refused); shared rule scenarios (Python side)
and pure rules; registration, duplicate emails, password rules,
CSRF, login, logout, throttling; verification emails, links (valid, used, expired, foreign),
resending, password reset (same answer for any address, one email per address, new
password rules, sessions ended); guests and protected endpoints; profile fields and
validation; photos (formats, size, re-encoding, metadata, file cleanup); saving games,
retries, coherence rules and database constraints; recent games; statistics (zero, derived,
absolute); separation between users; account deletion.

## Configuration

Settings come from environment variables; none is needed locally (see `.env.example`):
`DJANGO_SECRET_KEY`, `DJANGO_DEBUG`, `DJANGO_ALLOWED_HOSTS`, `DJANGO_CSRF_TRUSTED_ORIGINS`,
`DJANGO_SQLITE_PATH`, `DJANGO_MEDIA_ROOT`, `DJANGO_MEDIA_URL`, `DJANGO_SESSION_COOKIE_NAME`,
`DJANGO_CSRF_COOKIE_NAME`, the email settings above, and `REDIS_URL`
(realtime, optional). The built-in defaults are for local development
only — any shared environment must set its own secret key and turn debug off. With
`DJANGO_DEBUG=false` and no `DJANGO_SECRET_KEY`, Django refuses to start rather than run
with the development key.

## Deployment under a prefix (development.ibercivis.es)

The development server publishes the app at `https://development.ibercivis.es/justsafe/`
and the backend at `/justsafe-api/`, behind nginx, on a host shared with other
applications. Nothing in the code names that host: it is all configuration.

**Frontend build** (`justsafe-trivia-app/`, values at build time, e.g. in `.env.production.local`):

```text
BASE_PATH=/justsafe/
VITE_API_BASE_URL=/justsafe-api
VITE_WS_BASE_URL=/justsafe-api/ws
```

`npm ci && npm run build`, then serve `dist/` at `/justsafe/` (any unknown path under it
answers `index.html`, e.g. `/justsafe/privacy`). The manifest's id, start and scope and the
service worker follow `BASE_PATH`.

**Reverse proxy** (nginx): `/justsafe-api/ws/` → Django `/ws/` with the WebSocket upgrade
(`Upgrade`, `Connection` headers, HTTP/1.1); `/justsafe-api/` → Django `/api/`. Keep the
`Host` header and send `X-Forwarded-For` and `X-Forwarded-Proto`. Serve `DJANGO_MEDIA_ROOT`
at `/justsafe-api/media/` (Django serves media only in debug).

**Backend environment** (Daphne, one process; Redis only for several processes):

```text
DJANGO_DEBUG=false
DJANGO_SECRET_KEY=…                                   (never in a committed file)
DJANGO_ALLOWED_HOSTS=development.ibercivis.es
DJANGO_CSRF_TRUSTED_ORIGINS=https://development.ibercivis.es
DJANGO_FRONTEND_URL=https://development.ibercivis.es/justsafe
DJANGO_MEDIA_URL=/justsafe-api/media/
DJANGO_SQLITE_PATH=…   DJANGO_MEDIA_ROOT=…              (outside the code checkout)
```

plus the SMTP settings of "Later: a real SMTP server" — without them the default `console`
backend only writes the emails into the server's log, and nobody receives them. The cookie
names default to `justsafe_sessionid` and `justsafe_csrftoken`; nothing to set unless
another JUSTSAFE instance shares the host. After an update: `pip install -r
requirements.txt`, `python manage.py migrate`, restart Daphne. Changing the cookie names
signs everyone out once (the old `sessionid` is no longer read).

Try it locally the same way: Django as usual, then in `justsafe-trivia-app/` build with the
three values above and `npm run preview` (it forwards `/justsafe-api` to Django's `/api`
and `/justsafe-api/ws` to `/ws`); the app is at `http://localhost:4173/justsafe/`.

## Try the account flows by hand

With Mailpit, Django and the frontend started as in "Local development inbox: Mailpit"
(or `DJANGO_EMAIL_BACKEND=console` and the Django terminal open), at http://localhost:5199:

1. **Create an account**: header "Sign in" → "Create account" → email (any address, e.g.
   `maria@example.test`), password twice → Create account. The dialog says "Check your
   email"; Welcome shows "Email not verified."
2. **Check the email**: Mailpit inbox (http://localhost:8025), or the Django terminal:
   subject "Verify your email".
3. **Verify**: click "Verify email" (or open the link). The app opens on "Your email is
   verified."; "Email not verified." disappears. Opening the same link again says it is
   not valid any more.
4. **Sign out**: header "Profile" → Sign out.
5. **Sign in**: header "Sign in" → email and password.
6. **Ask for a password reset**: sign out → "Sign in" → "Forgot your password?" → your
   email → Send reset link. (Try an address without an account: the same sentence, and no
   email arrives.)
7. **Check the email**: subject "Reset your password".
8. **Change the password**: click "Choose a new password" → new password twice → Save new
   password → "Your password has been changed."
9. **Sign in with the new password**: the old one is refused, the new one works.

Also: "Send the verification email again" (Check your email step, or Profile while
unverified) sends a new link; creating an account with an email that is already registered
says so and offers Sign in and Forgot your password?. Limits while testing: at most 5
email-sending requests per hour per client and one reset email per address per 10 minutes
(restarting Django resets them).
