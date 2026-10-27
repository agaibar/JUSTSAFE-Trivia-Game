# Multiplayer (Multiple Devices) — Technical Design

Status (2026-10-27): **design agreed with the product owner. C0 (foundation) implemented
and validated, including on a real phone over the local network (§14.1); not committed.
C1–C6 not started.**

Inputs: the product owner's phase C brief and decisions (2026-10-27);
`ANTIGRAVITY_ARCHITECTURE_AUDIT.md` (Antigravity reviews and recommends only — it never
changes the repository; all implementation is done with Claude Code); MVP_DECISIONS.md §9;
ARCHITECTURE_REVIEW_PREP.md; GAME_MODES_DESIGN_PROPOSAL.md; the current code.

Phase C builds: several devices in one shared room, joining by code / link / QR, registered
and guest participants, server-authoritative state over WebSockets, host, lobby, turns,
presence and reconnection, question timers, persistence, Trivia and Quiz (by turns).
Prepared in the model but **not built**: simultaneous Quiz, the Facilitator interface,
next-question countdowns, bots.

---

## 0. Decisions (product owner, 2026-10-27)

| # | Decision |
|---|---|
| D1 | Multiplayer rules run in **Django/Python**, the authority. No Node service. Single Player and One Device keep the TypeScript engine and keep working without a backend. The two implementations stay separate; shared scenario fixtures check that they behave the same where they overlap. |
| D2 | Channel layer: **in-memory** for initial development; **Redis** (Memurai on Windows) when real multi-device / multi-process testing needs it; Redis in production. Nothing installed before it is needed. Correctness never depends on one process's memory (§5). |
| D3 | **Questions may repeat during phase C.** No special handling, no fallback, no question generation; the architecture is not shaped by the size of the current provisional bank. The definitive rule — *a question already used in a game cannot appear again in that same game*, for Trivia and Quiz in Single Player, One Device and Multiplayer — is implemented when the complete bank (CSV) is supplied, together with a volume analysis. |
| D4 | Quiz multiplayer MVP: **by turns**; models and events ready for the simultaneous (Kahoot-like) mode (§10). |
| D5 | Seats: the configured number of players is the maximum and also the number required to start (§4). |
| D6 | Host: needed before the start; leaving the lobby closes the room (no host transfer). After the start the host is not needed: the server keeps the game going. |
| D7 | **Facilitator** prepared in the model, roles and events (extra non-playing device; no seat; controls the flow; never answers or rolls; not a player in statistics). Interface not built in phase C. |
| D8 | Trivia: everyone sees the shared state live; only the active player can act. This is a **server security rule**, not only a visual one: every command is validated on the server whatever the interface shows. |
| D9 | Time per question: **No limit · 30 · 40 · 50 · 60 seconds**, every mode and category; the server is the clock in multiplayer. At zero: (1) interaction locked, (2) "You ran out of time.", (3) correct answer shown, (4) the flow continues; Trivia: the turn ends; Quiz: recorded as not answered. |
| D10 | Next question: **Manual** in the MVP; **5 s / 10 s** countdowns prepared in the model only (most useful with the Facilitator). No "everyone must press Next" logic. |
| D11 | Disconnections before and during the game are handled differently (§4); 30 s grace; INACTIVE after it; rejoin later from the next valid point; lost actions / turns never recovered; no bots. |
| D12 | The database is the source of truth (`Room.state` + `version`, optimistic concurrency); Redis only fans out events; no write per timer tick or UI-only change. |
| D13 | Server authority in multiplayer over who acts, turns, die, category, question, time, correctness, progression and end. Single Player / One Device keep correct answers in the frontend (accepted technical debt). |
| D14 | Free LAN testing (computer + phones on the same Wi-Fi), documented and scripted (§13). |
| D15 | Phases C0–C6 (§14); each ends with tests, build, lint, checks, a manual test, a summary and a stop for the product owner's review. |

---

## 1. Starting point

Helps: pure, serialisable TS rules with injected randomness; One Device turns and the
Trivia turn rule; accounts, sessions + CSRF, same-origin proxy; GameRecord and derived
statistics.

To add: server-side rules and content; a time model (start, deadline, timeout); skipping
an absent player; "who may act from which device"; multi-participant persistence;
realtime transport; LAN access. `GameRecord` stays the per-account record (§8).

## 2. Layers (kept separate)

```text
transport   backend/play/consumers.py        WebSocket: identify, parse commands, send events
            backend/play/views.py            REST: create / join / leave a room, snapshot
services    backend/play/rooms.py            lifecycle, seats, presence, start, finish
            backend/play/actions.py          a command: may this participant act? → rules → store → events
            backend/play/clock.py            deadlines and expiry (injectable "now")
rules       backend/play/rules/              pure transitions (no Django, no I/O); randomness passed in
content     backend/play/content.py          reads the frontend's question JSON (one source) — C1/C2
storage     backend/play/models.py           Room, Participant, Connection, RoomQuestion, RoomAnswer
history     games (existing)                 GameRecord per registered participant at the end — C4
shared      shared/rule-scenarios/*.json     scenarios both rule implementations must pass
```

Rules never import Django; services never format WebSocket messages; the consumer holds no
game logic.

## 3. Data model (app `play`)

```text
Room 1──N Participant (user → accounts.User, nullable for guests)
Participant 1──N Connection (one per open WebSocket)
Room 1──N RoomQuestion 1──N RoomAnswer (participant)
Room 1──N GameRecord (games app, one per registered participant, at the end)
```

**Room**
- `code` — unique, short, unambiguous; used in the link and the QR.
- `game_type` — trivia | quiz.
- `config` (JSON) — difficulty; categories; parts per piece (Trivia); questions per player
  (Quiz); `seats`; `time_per_question` (null | 30 | 40 | 50 | 60); `next_question`
  (`manual` in the MVP; `5` | `10` prepared); `facilitated` (false; future).
- `status` — LOBBY | PLAYING | FINISHED | CLOSED (§4).
- `state` (JSON) — the authoritative game session (the Python rules' state).
- `version` — +1 on every authoritative change; ordering for clients and optimistic
  concurrency (§5).
- `deadline_kind`, `deadline_at` — the one pending timer of the room, or null (§6).
- `host` (FK Participant), `created_at`, `started_at`, `finished_at`, `content_fingerprint`.

**Participant**
- `room`; `role` — PLAYER | FACILITATOR (future; never a seat).
- `is_host` — the creator (a player in the MVP; the facilitator later).
- `seat` — 1..N, turn order, fixed at the start; null for a facilitator.
- `display_name`; `user` (nullable = guest; set to null if the account is deleted).
- `token_hash` — device credential for reconnection (random token given once to the device,
  stored only as a hash).
- `presence` — CONNECTED | DISCONNECTED | INACTIVE | LEFT (§4); `disconnected_at`, `joined_at`.
- Never deleted once the game started (history; bots or removal are future decisions).

**Connection** — `participant`, `channel_name`, `connected_at`, `last_seen` (heartbeat).
A participant is connected while it has a recent connection; shared by all processes.

**RoomQuestion** — the questions asked in the room, in order: `room`, `question_id`,
`category_id`, `asked_to` (Participant; **null = everyone**, for the simultaneous Quiz),
`position`, `started_at`, `deadline`, `completed_at`, `outcome` (answered | timed_out |
skipped). A history record; it does not restrict the draw in phase C (D3).

**RoomAnswer** — `room_question`, `participant`, `selected_option_id` (null = ran out of
time), `is_correct` (decided by the server), `answered_at`; unique (room_question,
participant).

**GameRecord** (existing) — new `play_mode` value `multi_device`; nullable FK `room`.

## 4. Seats, lobby and state machines

**Starting the game.** With `seats = 4`, the game cannot start with 1, 2 or 3 players: all 4
seats must be held by valid participants. Then — and only then — the host's Start is
enabled (and accepted by the server). If someone leaves before the start, the room is
back to 3 / 4, Start is disabled again, and the free seat can be taken by someone new.

**Before the start (LOBBY)**

| Event | Result |
|---|---|
| A player presses **Leave** | Leaves the room; the seat is freed **at once**; another person can join. |
| A player **loses the connection** (no Leave) | The seat is **kept for 30 s**. Back within 30 s → same Participant. Not back → the seat is freed for someone else. |
| The **host** presses Leave | The room is closed (CLOSED); everyone is told. |
| The host loses the connection | Same 30 s grace; not back → the room is closed. |

**After the start (PLAYING)**

| Event | Result |
|---|---|
| Someone tries to join | Refused: no new players; seats are no longer freed. |
| A player loses the connection | Stays in the game as DISCONNECTED; 30 s reconnection window. |
| Back within 30 s | Same Participant, current state; continues (their turn only if it is still theirs). |
| Not back within 30 s | INACTIVE: kept in the game and its history, skipped in the turn order; no bot. |
| Comes back later (game still alive) | Rejoins from the next valid point (e.g. their next turn); lost actions / turns are never recovered. |
| Presses Leave | LEFT: like INACTIVE for the turn order; kept in the history. |
| The host's device disappears | Nothing waits for it: the game continues. |
| No active player remains | The room finishes with the results so far. |

**Room**

```text
LOBBY ──host Start (all seats held)──► PLAYING ──rules completed, or no active player──► FINISHED
  └── host leaves / host gone > 30 s / lobby expires ──► CLOSED
```

No STARTING state (the start is atomic) and no room-level pause (absence is a participant
state; an absent active player is handled by the room deadline).

**Participant (during PLAYING)**: CONNECTED ⇄ DISCONNECTED (≤ 30 s) → INACTIVE; INACTIVE
→ CONNECTED on rejoin (from the next valid point); LEFT on explicit leave.

**Game (inside PLAYING)** — the existing engine phases: Trivia `roll → rolled → (choose →)
question → feedback → roll …`; Quiz (by turns) `question → feedback → question …`; both
end in `completed`. Added: **timeout** from `question` (D9) and **skip turn** for an absent
active player (D11).

## 5. Real-time state and persistence (D12, D2)

- **Source of truth:** the `Room` row (`state`, `version`, deadline), written **once per
  game action** (start, roll, choose, answer, continue, timeout, skip, join, leave) — a few
  writes per minute. Never written: timer ticks (only deadlines are stored), option
  highlighting before "Confirm", animations, UI-only changes (they never reach the server).
- **Concurrency:** optimistic — `UPDATE … SET state = …, version = v + 1 WHERE id = … AND
  version = v`; a command based on an old version is rejected and the sender gets the
  current snapshot. (SQLite ignores `SELECT … FOR UPDATE`; this works on SQLite and
  PostgreSQL alike.) SQLite gets a busy timeout.
- **No correctness in process memory:** per process there are only open sockets and
  optional timer wake-ups, both recoverable (§6). Presence is in `Connection` rows with a
  heartbeat (~20 s; unseen for 60 s = stale), so a crashed process leaves nobody
  "connected".
- **What depends on Redis:** only cross-process event delivery (`RedisChannelLayer` when
  `REDIS_URL` is set). Production will also move throttling counters there (audit).
- **History written as the game happens:** Participant, RoomQuestion, RoomAnswer;
  GameRecords at the end (§8).

## 6. Time (D9, D10, D11)

- One pending room deadline: question time · the absent active player's 30 s · a lobby seat
  held for a dropped connection · the absent host's 30 s in the lobby · (future) the
  next-question countdown.
- **Expiry is idempotent:** `expire(room, now)` applies the transition only if `now ≥
  deadline_at` and the version is unchanged; otherwise nothing. Safe from any process, any
  number of times.
- **Called by:** a wake-up scheduled where the deadline was set (~1 s precision), **and**
  lazily on every command, connection and heartbeat. If that process dies, the next
  heartbeat from any device (≤ 20 s) expires it. No timer owner is needed.
- **Clients:** events carry `server_time` and the deadline; a client shows `deadline −
  (local_now + offset)` with `offset = server_time − local_now`, so device clocks may be
  wrong. The countdown is text ("25 seconds left"), announced at a few thresholds, never
  colour alone.
- **At zero:** lock interaction → "You ran out of time." → correct answer → flow continues.
  Trivia: not correct; the turn ends. Quiz: RoomAnswer with no option (not answered).
- **Next question:** Manual — the player whose turn it is goes on (Trivia "Roll again" /
  "Next turn", Quiz "Next"), as on One Device. If that player is absent, the 30 s grace
  applies and the server goes on. 5 s / 10 s countdowns: `config.next_question` and a
  deadline kind are prepared; not built (not needed to test the question timer).
- **Single Player / One Device:** the same deadline fields and timeout action in the TS
  engine, local clock (the device is the only authority).

## 7. Identity and reconnection

- **Join** (REST): `POST /api/rooms/<code>/join/` with a display name → Participant + device
  token (returned once; kept by the device per room; stored hashed). A signed-in user is
  also linked by account (`user`), so they can come back from another device.
- **WebSocket identity:** the session cookie (registered) or the device token in the first
  message (never in the URL). A socket that is not a participant of the room is refused.
- Reconnection behaviour: §4.

## 8. Persistence and accounts

- At FINISHED: one `GameRecord` (+ category results) **per registered participant** with
  their own results, `play_mode = multi_device`, `player_count = seats`, `room` link —
  statistics and recent games keep working unchanged (Trivia win = own Kit complete).
- Guests: their participation stays in the room tables only; no account history.
- A facilitator never gets a GameRecord (not a player).
- Mixed rooms (registered + guests) are normal.
- Personal data: guest names and answers are stored → retention of finished rooms belongs
  to the pending personal-data review; deleting an account unlinks its participants.

## 9. Trivia multiplayer (C2)

- Same rules as One Device: die (4 categories + 2 Choose, uniform, Normal), choose,
  question, parts per piece; correct answer keeps the turn, wrong passes it; the game ends
  when the first player completes their Kit.
- **Security rule:** `can_act(participant) = room PLAYING ∧ participant is the active seat ∧
  CONNECTED`. ROLL, CONTINUE, CHOOSE_CATEGORY and ANSWER from anyone else are refused by
  the server (and logged), whatever the interface shows. The interface also disables those
  controls and says whose turn it is ("Lucía's turn").
- The server decides die, category, question, correctness and turn (randomness on the
  server).

## 10. Quiz multiplayer — MVP by turns (C5) and the simultaneous future

MVP: like One Device — each player answers their own questions in turn; the server draws,
judges, times and advances. Built on the question-centric model: each question is a
`RoomQuestion` with `asked_to = <participant>`; answers are `RoomAnswer` rows.

The same model supports the future simultaneous mode without rework:

| Simultaneous need | Already in the model |
|---|---|
| Same question for everyone | `RoomQuestion.asked_to = null` |
| One answer per participant | `RoomAnswer` unique (room_question, participant) |
| Answer locked once given | the unique row; later commands for it refused |
| Ends when everyone answered **or** time is up | `QUESTION_COMPLETED` when all active participants have a RoomAnswer, or at `deadline` |
| Reveal the correct answer | `ANSWER_REVEALED` |
| Show each player's answer | RoomAnswer rows of that question in the event |
| Next | `NEXT_QUESTION` by the controller (host / facilitator) or the countdown (`config.next_question`) |

Turn events are only added on top for Trivia; the Quiz never depends on them.

## 11. Facilitator (prepared, D7)

- `Participant.role = FACILITATOR`, `seat = null`, `is_host = true`; `config.facilitated`.
  Seats count players only: 4 players + facilitator = 5 devices, 4 participants with seats.
- Two separate permissions: `can_act` (a player's own game actions) and `can_control`
  (Start, Next, flow: host or facilitator). A facilitator never rolls, chooses or answers,
  and gets no GameRecord.
- The QR is always the players' entry; the facilitator is the creating device.
- Events name the actor and role, so a future facilitator view can show everything.

## 12. Messages

Client → server: `{type: "command", name, request_id, version, payload}`.
Server → clients: `{type: "event", name, version, server_time, actor, payload, state}` —
every event carries the full snapshot (clients render from it; events drive announcements
and animations). On (re)connect: `STATE_SNAPSHOT`. Errors: `{type: "error", request_id,
code}` (not_your_turn, stale_version, room_closed, …) — never a stack trace.

Events: ROOM_CREATED · PLAYER_JOINED · PLAYER_LEFT · PLAYER_DISCONNECTED ·
PLAYER_RECONNECTED · PLAYER_INACTIVE · GAME_STARTED · TURN_CHANGED (reason: answer /
timeout / inactive) · DICE_ROLLED · CATEGORY_SELECTED · QUESTION_STARTED ·
ANSWER_SUBMITTED · QUESTION_TIMED_OUT · QUESTION_COMPLETED · ANSWER_REVEALED ·
NEXT_QUESTION · GAME_FINISHED · ROOM_CLOSED · STATE_SNAPSHOT.

Commands: START · LEAVE · ROLL · CONTINUE · CHOOSE_CATEGORY · ANSWER · NEXT (prepared for
the simultaneous Quiz / facilitator) · HEARTBEAT. Create and join are REST.

## 13. Local network testing (D14)

- Free: the computer as server, phones on the same Wi-Fi; no domain, hosting, production
  HTTPS or cost.
- Every device opens **one origin**: Vite on the computer's LAN address, port 5199
  (`--host 0.0.0.0`). Vite forwards `/api` and `/ws` (WebSocket) to Django on
  `127.0.0.1:8000` (Daphne via `runserver`). Cookies, CSRF and WebSockets behave as on
  `localhost`; Django, Mailpit and Redis stay unexposed.
- The computer's Wi-Fi address changes with the network and DHCP (seen so far:
  `192.168.0.238`, and `192.168.1.134` in the C0 validation; `192.168.56.1` is a
  VirtualBox adapter, not reachable from phones). Never hard-code it: the script prints
  the current address and the commands; Django gets it in `DJANGO_ALLOWED_HOSTS` and
  `DJANGO_FRONTEND_URL`.
- Windows Firewall: one inbound rule for TCP 5199 on the **Private** profile (admin, once);
  the Wi-Fi must be marked as a private network.
- QR (C1): generated in the browser from the public address (`VITE_PUBLIC_ORIGIN`, set by
  the script) — right even if the host opened `localhost`; plus the code and the link
  `http://<LAN-IP>:5199/join/<CODE>`.
- Phones on plain HTTP are not a "secure context": no installable PWA or service worker
  there; `crypto.randomUUID` is absent (the app already falls back). Fine for testing.

## 14. Phases (D15)

| Phase | Scope | Manual check |
|---|---|---|
| **C0 Foundation** | See below | a phone on the Wi-Fi opens the app and gets a WebSocket answer |
| C1 Room + lobby | Room / Participant / Connection; create, join, leave; seats and start condition; code, link, QR; lobby over WebSocket; lobby disconnection rules; server content loader | two browsers + a phone in one lobby |
| C2 Trivia multiplayer | server-authoritative turns, die, choose, questions, answers; `can_act`; synchronised screens with disabled controls | a full Trivia game on 2–4 devices |
| C3 Timers + reconnection | time per question (all modes); timeout flow; presence, 30 s grace, INACTIVE, rejoin, skip turn | forced disconnections and timeouts |
| C4 Persistence | per-participant GameRecords; room history; statistics unchanged; guest / registered mix | statistics after a mixed game |
| C5 Quiz multiplayer | by turns, on the question-centric model | a full Quiz game |
| C6 Real-device testing | Redis / Memurai run; several people's phones; reconnections; docs | real LAN session |

**C0 scope, exactly:**
1. Django Channels with Daphne (`runserver` becomes ASGI); REST keeps working unchanged.
2. A basic WebSocket endpoint (`ws/health/`: connect → `{status: "ok", server_time}`;
   echo of a ping) — no rooms.
3. Channel layer in memory (Redis only by configuration: `REDIS_URL`, not installed).
4. Vite proxy for `/ws` (WebSocket) beside `/api`.
5. LAN development setup: Vite on `0.0.0.0`, allowed hosts and frontend URL from the LAN
   address; a script that prints the address and the commands; firewall documentation.
6. A health check covering HTTP and WebSocket (backend `/api/health/` unchanged + the WS
   endpoint; a frontend helper to check it).
7. The base for shared rules: `backend/play/rules/` (pure Python, no Django), the scenario
   fixture format in `shared/rule-scenarios/`, a runner in each test suite, and the first
   scenarios for the Trivia rules (TS engine and its Python counterpart).
8. Tests, build, lint; documentation of the above.

Not in C0: rooms, lobby, QR, the server content loader, Trivia or Quiz multiplayer,
timers, persistence, interface screens.

### 14.1 C0 validation (2026-10-27)

- Automated: frontend tests (Vitest, including the shared rule scenarios and the realtime
  URL helper), production build, lint; Django `check`, `makemigrations --check` (no
  pending migrations) and the test suite (WebSocket health consumer, Origin check, shared
  rule scenarios in Python).
- Manual, on a real phone on the same Wi-Fi as the computer (the product owner):
  `http://192.168.1.134:5199/connection-check` reported **App: OK**, **API `/api/health/`:
  OK** and **WebSocket `/ws/health/`: OK**; the game at `http://192.168.1.134:5199/`
  opened and worked. Django's log showed the API requests and the WebSocket connections
  from the LAN arriving through the Vite proxy.
- Result: **C0 validated**, its manual check (a phone on the Wi-Fi opens the app and gets
  a WebSocket answer) passed.

## 15. Testing

- Rules: unit tests + shared scenarios (`shared/rule-scenarios/*.json`: scripted dice and
  draws with a tiny inline bank, actions, expected states), run by Vitest and Django.
- Services (injected clock): create, join, seat limit, start only with all seats, leave vs
  disconnect in the lobby, host leaving / gone in the lobby, join after start refused, turns,
  out-of-turn commands, simultaneous commands (version conflict), die, category, question,
  server-judged answer, timeout, disconnect / 30 s / INACTIVE / rejoin, skipped turn, host
  gone after the start, finish, persistence (registered + guest), stale connections.
- WebSocket (`channels.testing.WebsocketCommunicator`): connect / identify, strangers refused,
  command → event to all, snapshot on reconnect, error messages.
- Frontend (pure): snapshot → screen session, clock offset and remaining time, `can_act`,
  token storage, join URL; existing tests untouched.
- Manual at the end of each phase; real phones in C1 and C6.

## 16. Risks

1. Python and TS rules drifting → shared scenarios in both suites; rules kept small.
2. SQLite under concurrent writes → optimistic version updates + busy timeout; PostgreSQL later.
3. Timers across processes → idempotent expiry + lazy checks; no single owner needed.
4. Mobile sockets dropping (screen lock, network change) → reconnection as a core, tested path.
5. LAN setup (wrong IP, firewall, public-network profile) → script + checklist.
6. Personal data of guests (names, answers) → retention in the personal-data review.
7. Scope → phases with review stops; functional interface only (no visual iteration).

## 17. Pending (not blocking C0)

1. QR library (frontend, one small dependency) — chosen in C1.
2. Room code format and unused-lobby lifetime (proposed: `XXX-XXX`; closed after 2 h) — C1.
3. Duplicate display names in a room (proposed: numbered) — C1.
4. Quiz multiplayer details (proposed: as One Device) — C5.
5. Retention of finished rooms — personal-data review.
6. Production: Redis provider, timer wake-ups across processes, shared throttling (audit).
7. The no-repetition rule and bank volume — when the complete CSV is supplied (D3).

## 18. Implemented now vs future

- **Implemented now (C0, validated on a real phone over the LAN — §14.1; not committed):** Django Channels on Daphne (ASGI;
  `runserver` serves HTTP and WebSockets); `ws/health/` (hello, ping/pong, errors, clean
  close; Origin check against the allowed hosts); in-memory channel layer, Redis by
  `REDIS_URL` only; Vite `/ws` proxy and `npm run dev:lan`; `scripts/lan-dev.ps1` (LAN
  address, network profile and firewall checks, start commands, opt-in firewall rule);
  development page `/connection-check`; `backend/play/rules/` (pure Python: die, turn rule,
  Kit) and `shared/rule-scenarios/trivia.json`, run by Vitest and by Django.
  (Implemented before phase C: Single Player and One Device Trivia and Quiz, accounts,
  profiles, saved games, statistics, email flows — MVP_DECISIONS.md §9.)
- **Not yet:** everything of C1–C6 (rooms, lobby, QR, Trivia and Quiz multiplayer, timers,
  reconnection, multiplayer persistence).
- **Future, not in phase C:** simultaneous Quiz; Facilitator interface; next-question
  countdowns; bots; the no-repetition rule and the bank volume analysis (complete CSV);
  PostgreSQL; production Redis and infrastructure; domain and HTTPS; definitive image
  storage; distributed rate limiting; full internationalisation; the major visual
  iteration.
