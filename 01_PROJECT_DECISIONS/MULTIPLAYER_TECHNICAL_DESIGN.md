# Multiplayer (Multiple Devices) — Technical Design

Status (2026-10-27): **design agreed with the product owner. C0 (foundation) implemented,
validated on a real phone over the local network (§14.1) and committed (`682dd07`).
C1 (rooms, lobby, QR, joining) implemented and validated — automated tests, headless
browser checks and a first real-device test (§14.3); a final real-device test comes before
the commit; not committed. Decisions in §14.2. C2–C6 not started.**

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
| D9 | Time per question: **No limit · 30 · 40 · 50 · 60 seconds**, every mode and category; the server is the clock in multiplayer. At zero: (1) interaction locked, (2) "You ran out of time.", (3) correct answer shown, (4) the flow continues; Trivia: the turn ends; Quiz: recorded as not answered. **Since 2026-12-15 an option selected but not confirmed is confirmed at zero (§14.6, IB-1).** |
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
- Never deleted once the game started (history; bots are a future decision). Before the
  start, the host may remove a player (B9-4, §14.6).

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
  Since 2026-12-15 (§14.6): an option the active player had selected (SELECT_OPTION) is
  confirmed as their answer instead, with the normal verdict.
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
  also linked by account (`user`). An account plays once in a room (2026-11-26): another
  device signed in to an account already in it is refused (`account_in_room`: "This
  account is already in this game. Use another account or join as a guest.").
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

**Implemented (2026-11-25, not committed yet):**
- Rules: `play/rules/quiz_game.py` mirrors `core/quiz/quizEngine.ts` and `questionPlan.ts` (same shuffle, same question plan). Parity is checked by `shared/rule-scenarios/quiz.json`, run by both suites.
- One way in for the room services: `play/rules/games.py` serves both games.
- Start:
  - `start_game` makes one server draw of who plays first for both games (`draw_first_player`); no device draws anything.
  - The snapshot carries `turn_order`, `started_at` and `starts_at` (`started_at` + `START_INTRO`, 6 s): every device shows the same draw and countdown.
  - The Quiz's first question timer runs from `starts_at`.
- During the game:
  - The Quiz goes by turns: QUESTION_STARTED → ANSWER / timeout → feedback → CONTINUE (always the active player's) → next turn, then GAME_FINISHED `{winner_id: null}` after the last turn.
  - A player away too long, or gone, has their turns skipped.
- The learning state's automatic continue is off for the MVP in both games (`FEEDBACK_AUTO_CONTINUE = False`, as on one device). The mechanism stays, and its tests turn it on.
- Client: `RoomQuiz` renders the One-device Quiz screens (`QuizTurnScreen`, `QuizResultView`) from the snapshot (`quizViewFrom`). The draw is a modal over the waiting room (`GameStartIntro`); the "Game started" holding screen is gone.
- Not yet: the server's `GameRecord` for games on several devices (see BACKLOG).

## 11. Facilitator (prepared, D7; Facilitator mode built in B9, §14.6)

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

Events: ROOM_CREATED · PLAYER_JOINED · PLAYER_LEFT · PLAYER_CONNECTED (first socket, C1) ·
ROOM_READY (C1) · PLAYER_DISCONNECTED ·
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
- QR (C1): encodes the join link, which the **server** builds from `DJANGO_FRONTEND_URL`
  (set to `http://<LAN-IP>:5199` by the script; the production domain later) — right even
  if the host opened `localhost`. Link: `http://<LAN-IP>:5199/#join/<CODE>` (§14.2).
- Phones on plain HTTP are not a "secure context": no installable PWA or service worker
  there; `crypto.randomUUID` is absent (the app already falls back). Fine for testing.

## 14. Phases (D15)

| Phase | Scope | Manual check |
|---|---|---|
| **C0 Foundation** | See below | a phone on the Wi-Fi opens the app and gets a WebSocket answer |
| C1 Room + lobby | Room / Participant / Connection; create, join, leave; seats and start condition; code, link, QR; lobby over WebSocket; lobby disconnection rules; server content loader | two browsers + a phone in one lobby |
| C2 Trivia multiplayer | server-authoritative turns, die, choose, questions, answers; `can_act`; synchronised screens with disabled controls; **the question timer and the 30 s absence rule for multiplayer Trivia (§14.4)** | a full Trivia game on 2–4 devices |
| C3 Timers + reconnection | time per question for Single Player and One Device; forced-disconnection testing and polish | forced disconnections and timeouts |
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

### 14.2 C1 decisions (2026-10-27)

The product owner's C1 brief, checked against §0–§13: no conflict. These refine the
design (they replace what §3, §6, §7, §13 and §17 said where they differ):

| # | Decision |
|---|---|
| C1-1 | **Join link** `<FRONTEND_URL>/#join/<CODE>` — a URL fragment, like the account email links (`#verify-email/…`): the app has no router and a fragment works on any static host without rewrite rules. The **server** builds it from `DJANGO_FRONTEND_URL` (the setting the email links already use; `lan-dev.ps1` sets it to the LAN address) and sends it in every snapshot (`join_url`); the QR encodes it. No IP or host is written in the code: production only changes the setting. (Replaces `VITE_PUBLIC_ORIGIN`.) |
| C1-2 | **Room code**: 6 characters from `ACDEFGHJKLMNPQRTUVWXY234679` — uppercase letters and digits without the look-alikes B/8, I/1, O/0, S/5, Z/2 (2 kept, Z dropped). Random (`secrets`); **unique among all rooms**, never reused, so an old link can never open someone else's new room (27⁶ ≈ 387 million codes). A collision (database unique constraint) is retried with a new code. Typed codes are read case-insensitively, ignoring spaces and dashes. |
| C1-3 | **Seats**: 2–4 players (as One Device). Start: only the host, only in LOBBY, only when every seat is held **and every player is connected** (a player inside the 30 s grace holds the seat but the host waits for them). Never automatic. Turn order (`seat`) is fixed at the start by join order, the host first. |
| C1-4 | **Leaving the lobby** deletes the participant (the seat is free at once; nothing to keep before the start); the host leaving closes the room (`host_left`). During PLAYING, Leave marks LEFT and keeps the row (§4). |
| C1-5 | **Lobby presence**: `Connection` rows + heartbeat (every 20 s; unseen for 60 s = stale). A participant is DISCONNECTED when its last connection closes or goes stale; after **30 s** it is removed (seat freed) — the host's absence closes the room (`host_gone`). A new participant starts DISCONNECTED until its socket identifies, so a join whose device never connects frees its seat after 30 s. During PLAYING, C1 only records DISCONNECTED / CONNECTED; the 30 s → INACTIVE rule and skipped turns are C3 (§4), not a second system. |
| C1-6 | **Empty lobby: 10 minutes.** "Empty" = the host is the only participant. `Room.alone_since` is set at creation and whenever the last other participant leaves, cleared when someone joins; 10 min with the host alone → CLOSED (`expired`). Not 5 min: scanning, typing a name and waking phones takes time, and a lobby the host abandoned already closes after 30 s (C1-5). |
| C1-7 | **Lobby deadlines** are derived from the rows (several 30 s holds can run at once), not from the single room deadline of §6, which arrives with the game timers (C3). `expire_lobby(room, now)` is idempotent and runs lazily on every request, identification, heartbeat and disconnection, and from a wake-up each open socket schedules for the room's next lobby deadline. |
| C1-8 | **Identity**: create / join return a **device token** once (random, 32 bytes; stored as a SHA-256 hash); the device keeps it per room code (local storage) and identifies its socket with it in the first message (never in the URL). Signed-in: the participant is linked to the account (`user`); its own device (its token) resumes it; another device of the same account is refused (`account_in_room`, 2026-11-26 — it used to take the participant over, leaving a seat that looked free): never a duplicate. A token given to an account works only while that device is signed in to it (join and socket): signed out, the device joins as a guest, and signing out forgets the device's room tickets. Guest: the token is the identity for the room's lifetime; the same device opening the link again resumes. No account is created; a later guest-to-account link would only set `user`. |
| C1-9 | **Duplicate names** are allowed. The name is kept as typed (1–20 characters); the visible label is derived, never stored: equal names (ignoring case and spaces) get **(A), (B), (C)…** by join order — "María (A)", "María (B)", "María (C)"; a unique name has no suffix. In the lobby a label can change when a namesake leaves ("María (B)" → "María"); after the start no row is removed, so labels stay fixed. Accounts and statistics never see labels. |
| C1-10 | **Transport split**: membership is REST — create, preview, join, leave (they must answer even with no live socket, and create / join return the token). The room's flow is WebSocket commands — IDENTIFY, START, HEARTBEAT (later ROLL, ANSWER…). Every event carries the full snapshot (§12). C1 events: STATE_SNAPSHOT, PLAYER_JOINED, PLAYER_LEFT (reason: left, timeout), PLAYER_CONNECTED (first socket of a participant), PLAYER_DISCONNECTED, PLAYER_RECONNECTED, ROOM_READY (all seats held and connected), GAME_STARTED, ROOM_CLOSED (reason: host_left, host_gone, expired). |
| C1-11 | **GAME_STARTED** in C1 moves the room to PLAYING and fixes the seats; the game state itself comes with C2, so devices show a holding screen ("The game has started"). |
| C1-12 | **Room config** (validated by the server): `game_type` trivia / quiz; `seats` 2–4; `difficulty`; `time_per_question` null / 30 / 40 / 50 / 60 (stored now, enforced in C3); `next_question` "manual"; Quiz: `questions_per_player` 5 / 10 / 15 and `category_ids`; Trivia: `parts_per_piece`; `facilitated` false (true is refused until the Facilitator exists). The server content loader moves to C2: C1 draws no question. |
| C1-13 | **Concurrency**: every membership change runs in one transaction and bumps `Room.version` conditionally (§5); a lost race is retried, so two phones taking the last seat at once cannot both get it. SQLite gets a busy timeout and IMMEDIATE transactions. `Room.host` is not a separate field: `Participant.is_host` is the one source. |
| C1-14 | **Abuse limits**: creating and joining rooms are throttled per client (`rooms` scope); every command is checked on the server whatever the interface shows. |
| C1-15 | **Unreliable mobile networks** (found in the browser tests, §14.3): (a) a socket that has not identified within 15 s is closed with its own code (4008), after which the device simply reconnects — only a real refusal (4003: wrong token, seat gone, room closed) or the room ending for the device (4000) stops it; (b) a socket the server gave up as stale but which is alive is identified again on its next heartbeat (back as connected, or closed if its seat is gone); (c) the device replaces a socket that stays silent for a whole heartbeat (each heartbeat is acknowledged), because a phone that lost its signal may never see it close. |
| C1-16 | **The address bar keeps `#join/<CODE>` while the device is in a room**: a reload returns to the room as the same player (its stored token), and the address can be shared as it is. A device whose place was freed after 30 s away is told so ("You are no longer in the room"), not that the room closed. |

### 14.3 C1 validation (2026-10-27)

**Automated (all passing):** 153 backend tests (79 before C1 + 74 for C1: rooms, codes,
identity, presence, expiry, concurrency, the rooms API with the join link from
`DJANGO_FRONTEND_URL`, and the room socket — events to every device, permission checks,
invalid commands, stale sockets); 282 frontend tests (257 before C1 + 25 for C1: codes and
join links, device tokens, lobby texts and announcements, the room state, the socket
manager — identify, heartbeat, silent sockets, reconnection, final closes); production
build; lint (only the earlier `button.tsx` warning); Django `check`; no pending migrations.

**Headless browser validation (automated, by Claude Code; 43 / 43 checks passed):** Edge
headless on this computer, one isolated browser per device (a desktop host, 375 px phones),
`localhost:5199` through the Vite proxy to the real Django — not real phones, not the LAN
address:
- guest leaving the lobby: everyone updated, seat free at once, the leaver back at the
  start with its token forgotten, a new player takes the seat;
- host closing the lobby: every guest sees "The host closed the room."; the room is closed
  on the server; the code and link no longer let anyone in;
- full room: refused on the join screen and by the server on a direct request;
- unknown code, closed room, started room: clear messages; incomplete or impossible codes
  are not accepted;
- same device / token again (second tab, repeated join): the same participant, never a
  second one; closing one of two tabs keeps the player connected;
- reconnection: 15 s offline → same participant, connected; more than 30 s → the seat is
  freed after the grace;
- reload and `#join/<CODE>`: reload in the lobby (guest and host) and after the start comes
  back as the same participant; direct navigation with the code returns the device to its
  room; the same address on another device opens the join screen, never someone else's
  identity;
- expiry (10 minutes with the host alone, 30 s grace, idempotent expiry): by the automated
  tests, not by waiting.

Not covered by automated tests: the reload / `#join/<CODE>` flow in `App.tsx` (only by the
headless browser scripts, which are not in the repository; link parsing and token storage
are unit-tested). One account on two devices: automated tests only.

**Manual real-device test (the product owner, 2026-10-27, two devices on the LAN):** passed
— room creation and the number of players; the room code; the QR (generated and working);
joining from another device, with the room found from the code and its game mode and
players shown before entering; real-time lobby updates; capacity (Start Game disabled until
the configured number of players); Start Game for the host only; the transition into the
game state on every device. A final real-device test comes before the commit.

**UX issues found in validation — fixed in C1 (2026-10-27):**
1. *Leave the room*, *Close the room* (host) and *Leave the game* now ask for explicit
   confirmation (the shared `MenuDialog` pattern, as "Leave this game?"): staying is the
   default choice and has the focus, Escape stays; the host's dialog says the room closes
   for everyone.
2. A device that comes back after its place was released (30 s away in the lobby) is told
   "Your place was released" — "Your previous place was released because this device was
   disconnected for too long. You can join again if there is space." — with *Join again*
   (the join screen with the code filled in), never "Room closed". The room model is
   unchanged: the server already refuses the old token as `not_participant` (not `closed`);
   the device now reads that refusal correctly (`endFor`, `src/multiplayer/roomState.ts`).

Checked: 155 backend tests, 284 frontend tests (texts and `endFor` unit-tested; the dialogs
themselves by headless browser, 20 / 20 checks — there is no component-test library), build,
lint, Django checks; the 43-check browser validation repeated (three captured runs 43 / 43;
one earlier uncaptured run 42 / 43, most likely the timing of the 15 s-offline check).

### 14.4 C2 decisions (2026-10-28)

The product owner's decisions for C2, and the implementation choices made with them. They
replace what §6, §9, §12 and the phase table said where they differ.

| # | Decision |
|---|---|
| C2-1 | **The question timer moves into C2, for multiplayer Trivia only** (No limit / 30 / 40 / 50 / 60 s, server-authoritative). Single Player and One Device keep their timers in C3; the TypeScript engine is unchanged. Only the `question` phase is timed. The server stores the deadline once (`Room.deadline_kind`, `Room.deadline_at`) and expires it from the same idempotent `expire` and per-socket wake-up as the lobby deadlines (C1-7). **Strict deadline**, no grace: an answer handled after it is refused with `time_up` and the timeout stands. Running out of time is a wrong answer with no option (`RoomAnswer.selected_option_id = null`): the correct answer and the learning content are revealed ("You ran out of time." / "Ana ran out of time."), and the active player's Continue passes the turn (`TURN_CHANGED reason=timeout`). Devices show the time left as text, from the server's clock (`server_time` offset, so a wrong device clock does not matter), and screen readers hear it at 30, 10 and 5 s only. |
| C2-2 | **The §4 absence rule moves into C2**: during PLAYING a player DISCONNECTED for more than 30 s becomes INACTIVE (`PLAYER_INACTIVE`) and is skipped in the turn order; if it was their turn, the turn passes at once whatever the phase (an open question gets `outcome = skipped`, nothing is revealed; `TURN_CHANGED reason=inactive`). Leave (LEFT) by the active player passes the turn the same way. Back within 30 s, the player keeps the turn (the question timer never pauses); back after, they play again the next time the turn reaches their seat. Lost turns are never replayed. If nobody is left in the game (all INACTIVE or LEFT), the room becomes FINISHED with no winner. A DISCONNECTED player inside the 30 s is not skipped. |
| C2-3 | **The game ends at the winning answer**: the room becomes FINISHED in the same write (`GAME_FINISHED {winner_id}`), so nobody can act any more. Every device shows that answer's learning state and the celebration, then moves to the results with its own local "See results": nobody waits for the winner. The results offer no "Play again" (a new room is created for a new game). |
| C2-4 | **Stale commands**: each game command carries the `turn` and `phase` the device was showing, checked instead of the room `version`: another player connecting or dropping never refuses a valid tap, while a double tap or an old screen is refused (`stale_turn`; the device already has the newer snapshot, so nothing is shown). Error codes: `not_your_turn`, `stale_turn`, `time_up`, `invalid_option`, `invalid_category`, `not_playing`, `no_questions`. |
| C2-5 | **A FINISHED room still identifies** its devices (no presence change), so a reload after the end shows the game and its results, not "Room closed". It refuses every game command. |
| C2-6 | **Server content**: `play/content.py` reads the frontend's own JSON (one source): `src/content-dev/questions` with `DEBUG`, `src/content/questions` without — as `contentService.ts`, mock and real content never mix — plus `src/content/categories.json`. `DJANGO_PLAY_CONTENT_DIR` replaces both (tests use a small fixture). At START, Trivia's categories are those with questions for the difficulty, in Kit order (`no_questions` if none). The draw mirrors `drawTriviaQuestion` (the player's least-asked questions, server randomness) and is one pure function, so the future no-repeat rule (D3) changes only it. |
| C2-7 | **Game state** in `Room.state`, in the same camelCase shape as the TypeScript `TriviaSession` (`play/rules/trivia_game.py` mirrors `triviaTransition`; the shared scenarios run game transitions on both sides). Server-only additions: an answer's `timedOut`, and `winnerId`. `RoomQuestion` / `RoomAnswer` are appended as history (`asked_to` = the active player; null is kept for the simultaneous Quiz). |
| C2-8 | **The snapshot's `game`** never contains the correct option, the learning content or the source of the open question (also when someone else answered it earlier); they arrive with the reveal. `asked` carries the questions already answered, for the Kit review on the results. |
| C2-9 | **Events** added: DICE_ROLLED, CATEGORY_CHOICE (the die said Choose), CATEGORY_SELECTED, QUESTION_STARTED {deadline_at}, ANSWER_SUBMITTED, QUESTION_TIMED_OUT, ANSWER_REVEALED {is_correct}, TURN_CHANGED {participant_id, reason}, PLAYER_INACTIVE, GAME_FINISHED {winner_id}. Commands: ROLL, CONTINUE, CHOOSE_CATEGORY {category_id}, ANSWER {option_id}. The Quiz room still starts into the C1 holding screen (C5). |
| C2-10 | **Interface**: the shared `TriviaGame` with one optional `remote` prop (this device's player, whether it may act, the time left, a timeout). On every other device each screen shows what it waits for ("Waiting for Ana to answer…") instead of its controls, and the answer as "Ana's answer". Single Player and One Device pass nothing and are unchanged. No visual redesign. |

### 14.5 C2 validation (2026-10-28)

- Automated: 201 backend tests (rules, services with a fixed clock, snapshot redaction,
  WebSocket games), Django `check` and `makemigrations --check`; 305 frontend tests
  (including the shared game scenarios), build, lint; a headless three-device browser run
  (24 / 24 checks, three runs): waiting devices, the time left, a reload mid-question, a
  real 30 s timeout, a player away > 30 s skipped and back, the end on every device.
- Manual, by the product owner, on **3 real devices over the LAN**: joining by QR, full
  link and code; all devices entered the game together; only the active player could act;
  turns, Continue, category choice, answers and learning feedback correct; two players
  disconnected and the game went on with the remaining active player; an inactive player
  reconnecting returned to the current (and to the finished) room state; the game ended
  correctly with the result on every device. No functional problem found.
- Result: **C2 validated.** One minor visual polish item deferred (§17).

### 14.6 B9 decisions: Facilitator mode and removing a player (2026-11-04)

The product owner's decisions for B9 (preparation for the Demo 4 pilots). They replace what
§3, §4 and §11 said where they differ. Quiz on several devices is still C5.

| # | Decision |
|---|---|
| B9-1 | **Facilitator mode is an option of Multiplayer → Multiple devices → Create a room** (a checkbox, off by default), never a game mode and never a separate flow (D-FAC-03). `config.facilitated` is accepted by the server (it was refused until B9). |
| B9-2 | **ON = Facilitator only.** The creator is the room's host with `role = FACILITATOR` and no seat: an extra device that runs the session and never rolls, chooses or answers (already refused by the server's turn check). Every seat is for a player: with 4 players there are 5 devices. *Facilitator + Player* is out of B9 (OFF already lets the host play and start). |
| B9-3 | **The facilitator's device during the game** shows the same screens as a player waiting for their turn, with no controls: the base for a projection / control screen. No facilitation controls yet (no Next, pause, skip, live statistics). In the lobby the facilitator is the host: Start, Close the room, and the lobby's rules (leaving or being away > 30 s closes the room). During the game, the facilitator leaving does not stop it. A facilitator never gets a GameRecord (C4). |
| B9-4 | **Remove a player: the host, in the lobby only**, with or without Facilitator mode: a player who joined by mistake. Asked first ("Remove Ana from the room?"; keeping the player is the default). As when leaving, the participant is deleted and the seat is free at once (`PLAYER_LEFT reason=removed`); the removed device is told ("You were removed from the room"), its socket is closed and it forgets the room. Never after the start (refused `started`), never the host itself (`not_in_room`). REST, like leaving (C1-10): `POST /api/rooms/<code>/remove/` with the host's token and the player's id. |
| B9-5 | **No block list.** A removed player may join again with the code; the host can remove them again. No extra identifiers are stored to prevent it (data protection is a later step). |
| B9-6 | **Interface**: only what makes this clear in the current design: the option and its explanation on the set-up ("Players: not counting you"), "With a facilitator" in the room's summary; the facilitator shown apart from the players ("Facilitator", with the name if one was typed — the name is optional in this mode — and "does not play"), never in the players' list or count ("0 / 2 players"); Remove on each other player's row for the host. Announced to screen readers; How to play explains both. No visual redesign of the multiplayer screens. |

**Update 2026-12-15 (Ibercivis internal session, PO-approved).** These apply to every room,
with or without a facilitator:

| # | Decision |
|---|---|
| IB-1 | **A selected option is confirmed at zero** (replaces D9's discard). When the question's deadline expires and `state.turn.selectedOptionId` names one of its options, `rooms._time_out` judges it as an ANSWER (`games.timeout` → `ANSWER` transition; `rooms.record_answer`, shared with the ANSWER command): `RoomQuestion` ANSWERED, one `RoomAnswer` with that option, `ANSWER_SUBMITTED` + `ANSWER_REVEALED`, `TURN_CHANGED reason=answer` on Continue, and the final Trivia question answered right wins (`GAME_FINISHED`). With no selection: the time out as before (`QUESTION_TIMED_OUT`). A Confirm handled afterwards is refused `stale_turn`; the unique `one_answer_per_question` keeps one answer. |
| IB-2 | **No question twice in a game.** Trivia: `trivia_game.asked_in_game` (every answer's question, plus `state.skippedIds`: questions shown to a player who was then skipped). Quiz: `plan_questions` deals one deck per category to all the players. Least used first once a category runs out. Shared scenarios regenerated (`shared/rule-scenarios/quiz.json`). |
| IB-3 | **Account statistics**: when the room's game ends (`_bump` writing `status = FINISHED`), `play/results.record_room_results` records one `GameRecord` (`play_mode = multi_device`, `client_game_id = uuid5(room)`, idempotent) per seated player with an account and at least one answer. Never the facilitator (B9-3) or a guest. No backfill. |
| IB-4 | **Turn state on the devices**: a seated player's device says "Your turn" or "Waiting for NAME…"; while waiting the game area is dimmed and has no controls (the server already refuses `not_your_turn`). The facilitator's screen is not dimmed. The approved layout (the active player with their Kit, the others in a compact strip) is unchanged. |

### 14.7 Automatic continue after an answer (2026-11-08)

| # | Decision |
|---|---|
| AC-1 | **The server owns it.** An answer, or the question's time out, starts a second kind of room deadline, `FEEDBACK` (`Room.deadline_kind`; `FEEDBACK_SECONDS = 15` in `play/rooms.py`). The same wake-up that runs out the question applies it: the step of CONTINUE (`rooms.continue_after_feedback`: the turn rule, past any player gone), event `TURN_CHANGED` with the answer's reason. Idempotent like every deadline; a manual CONTINUE first wins (the deadline is cleared) and a late one is refused. |
| AC-2 | **HOLD** (new command, phase `feedback`, the active connected player only — never another player or the facilitator): clears the FEEDBACK deadline; event `AUTO_CONTINUE_HELD`. Continue stays with the active player. |
| AC-3 | The snapshot carries `continue_at` in the learning state (null when held, after the winning answer, and in other phases). Devices show the countdown from the server's clock (`clockOffset`); **no device's local timer ever sends CONTINUE**. The per-device setting "Continue automatically" does not apply to rooms. |
| AC-4 | The winning answer has no automatic continue: the game is over at once (C2-10) and each device opens its results. |
| AC-5 | **Exception, after the die (2026-12-17, PO-approved).** When a roll shows a category, the active player's own device shows "Continues in 5 seconds" and, at zero, sends the same Continue the player would press (to the question); the server validates it as any Continue (`not_your_turn` for another device). Only that device counts down — never a waiting device, the facilitator, or "Choose a category" (no timer). It follows the device's setting "Continue automatically after the die" (on by default) and pauses while its Menu is open or the page is hidden. No server deadline and no change to the API. AC-3 still holds for the learning state. |

### 14.8 The final Kit question (2026-11-08)

| # | Decision |
|---|---|
| FQ-1 | **Four pieces are not the end.** A ROLL by a player whose Kit has its four pieces rolls the **final die** (`final_die_faces`: the categories only, no Choose); the turn carries `final: true` (`Room.state`, the snapshot's `game.final`, `DICE_ROLLED {..., final}`), and so does its answer (`answers[].final`), also when it times out. Same phases and commands as any turn. |
| FQ-2 | **Winning = the final question answered right** (`trivia_game.has_won`): the ANSWER ends the game at once as before (C2-3, `GAME_FINISHED {winner_id}`, no automatic continue, AC-4). The four pieces alone end nothing. |
| FQ-3 | **A missed final question** (wrong or timed out) keeps the pieces: its learning state, FEEDBACK deadline, HOLD and CONTINUE as for any answer; the turn rule passes the turn. Each later turn of that player rolls the final die again with a new question. The other players play normally; several players may be in their final phase; the first to answer theirs right wins. Absences: unchanged (C2-2). |
| FQ-4 | Shared rule scenarios: `final_die_faces`, and games through the four pieces, a missed / timed-out / right final question (`shared/rule-scenarios/trivia.json`). No migration in `play` (`Room.state` is JSON). |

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

## 17. Pending

1. ~~QR library~~ — C1: `qrcode-generator` (MIT, no dependencies), drawn as SVG.
2. ~~Room code format and unused-lobby lifetime~~ — C1-2, C1-6.
3. ~~Duplicate display names~~ — C1-9.
4. Quiz multiplayer details (proposed: as One Device) — C5.
5. Retention of finished rooms — personal-data review.
6. Production: Redis provider, timer wake-ups across processes, shared throttling (audit).
7. The no-repetition rule and bank volume — when the complete CSV is supplied (D3).
8. Visual polish (found in the C2 validation): if the page is scrolled while a Kit
   piece-reward animation flies to the Kit, its landing point is not aligned with the
   Kit's new position. For the visual iteration; not a functional problem.

## 18. Implemented now vs future

- **Implemented now (C1, validated — §14.2, §14.3; final real-device test pending; not
  committed):** rooms (`Room`,
  `Participant`, `Connection`; LOBBY → PLAYING, CLOSED); create / preview / join / leave
  (REST) for guests and accounts; the room socket `ws/rooms/<code>/` (IDENTIFY, HEARTBEAT,
  START; live lobby events); seats, start only when full and connected, host-only start;
  lobby presence with the 30 s grace, host leaving / gone closes the room, 10 min with the
  host alone closes it; room codes; duplicate-name labels; device tokens; the join link and
  QR from `DJANGO_FRONTEND_URL`; the screens Create a room, Join a room, the lobby, a
  holding screen once started, room closed; How to play section. The started game itself is
  C2.
- **Implemented (C0, validated on a real phone over the LAN — §14.1; committed `682dd07`):** Django Channels on Daphne (ASGI;
  `runserver` serves HTTP and WebSockets); `ws/health/` (hello, ping/pong, errors, clean
  close; Origin check against the allowed hosts); in-memory channel layer, Redis by
  `REDIS_URL` only; Vite `/ws` proxy and `npm run dev:lan`; `scripts/lan-dev.ps1` (LAN
  address, network profile and firewall checks, start commands, opt-in firewall rule);
  development page `/connection-check`; `backend/play/rules/` (pure Python: die, turn rule,
  Kit) and `shared/rule-scenarios/trivia.json`, run by Vitest and by Django.
  (Implemented before phase C: Single Player and One Device Trivia and Quiz, accounts,
  profiles, saved games, statistics, email flows — MVP_DECISIONS.md §9.)
- **Implemented (C2, validated on 3 real devices over the LAN — §14.4, §14.5):** Trivia on several
  devices, server-authoritative (die, draw, judgement, turns); the server content loader;
  the question timer and the 30 s absence rule (INACTIVE, skipped turns) for multiplayer
  Trivia; the game ending at the winning answer; `RoomQuestion` / `RoomAnswer` history;
  the shared `TriviaGame` screens on every device with the controls only on the active
  player's.
- **Implemented (B9 — §14.6):** Facilitator mode (Facilitator only) as an option of Create
  a room; the host removing a player from the lobby.
- **Not yet:** C3–C6 (timers for Single Player and One Device, Quiz multiplayer,
  multiplayer persistence, real-device testing).
- **Future, not in phase C:** simultaneous Quiz; facilitation controls and Facilitator +
  Player (beyond B9); next-question
  countdowns; bots; the no-repetition rule and the bank volume analysis (complete CSV);
  PostgreSQL; production Redis and infrastructure; domain and HTTPS; definitive image
  storage; distributed rate limiting; full internationalisation; the major visual
  iteration.
