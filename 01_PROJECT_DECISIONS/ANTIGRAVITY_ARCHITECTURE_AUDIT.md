# Antigravity Architecture Audit — JUSTSAFE Trivia

## Purpose

This document records the conclusions of the architecture review performed with Antigravity before the multiplayer implementation phase.

**Important:** Antigravity is a review/advisory tool only. It must not modify the repository, write code, create migrations, change configuration, or make commits. All implementation changes are made through Claude Code and reviewed by the user.

## Executive assessment

| Dimension | Assessment |
|---|---|
| Current frontend architecture (Single Player / One Device) | 9/10 — excellent technical foundation; game logic is separated from UI and the app can operate offline and as a guest. |
| Accounts and persistence MVP | 8.5/10 — solid and disciplined; session authentication, CSRF protection, image validation and derived statistics are in place. |
| Preparation for major visual iteration | READY — UI can be redesigned without compromising the core game logic or backend. |
| Preparation for multi-device multiplayer | BLOCKED until the transport and shared-session model are redesigned for real-time multi-device play. |

## Current multiplayer gap

The current application is fundamentally a local/single-device game. The existing backend does not yet provide the concept of:

- live room;
- host;
- participants;
- joining by code or QR;
- shared real-time game state;
- synchronized turns;
- device presence;
- reconnection;
- server-authoritative multiplayer actions.

The current `GameRecord` model is centred on a single player and therefore is not sufficient as the persistence model for a multi-participant live game.

## Recommended multiplayer direction

Antigravity identified Django Channels/WebSockets as the most appropriate direction for real-time communication, with Redis as the scalable shared channel layer when required.

The implementation should nevertheless start with the simplest viable local-development setup:

- Django Channels;
- in-memory channel layer for initial development;
- Redis/Memurai only when needed for multi-process or more realistic LAN testing;
- Redis as the production-oriented shared channel layer.

## Security findings

### Local-memory throttling

Current throttling based on Django's local-memory cache is insufficient for multiple WSGI/ASGI processes.

For production multiplayer deployment, shared throttling/storage such as Redis will be required.

### Email enumeration

The current registration flow intentionally tells the user when an email is already registered. This is an accepted MVP UX decision and remains a documented security trade-off.

### Email delivery

Development emails are tested through Mailpit.

Production will require a real email provider/SMTP service, SPF, DKIM, DMARC, and preferably asynchronous email delivery.

### Client authority

For Single Player, trusting the client for the final result is acceptable for the current educational MVP.

For multiplayer, the server must be authoritative for game state, turn ownership, question selection, timing, answer correctness and progression.

## Agreed multiplayer direction

### Player devices

The normal multiplayer mode uses one device per player.

A future Facilitator option will allow an additional non-playing device to control/project the game. The facilitator does not occupy a player slot.

### Lobby

Before the game starts:

- players join using a QR code or link;
- the room has a configured maximum number of players;
- the game starts when the configured number of players is reached;
- if someone leaves before the game starts, their slot becomes available;
- once the game starts, the participant list is fixed.

### Trivia multiplayer

All players see the shared game state in real time.

Only the player whose turn it is can interact with controls such as rolling the die, choosing a category and answering.

Other players see the live state but their controls are disabled until their turn.

### Quiz multiplayer

For the first multiplayer MVP, Quiz may operate by turns.

The architecture should remain compatible with a future simultaneous/Kahoot-style mode:

- all players receive the same question;
- everyone answers simultaneously;
- the question ends when everyone has answered OR the timer expires;
- answers are locked;
- the correct answer and each player's selected answer are revealed;
- the game proceeds to the next question.

### Question bank

The current development bank is intentionally small and should not dictate the final architecture.

For current multiplayer testing, questions may repeat if necessary to exercise the mechanics.

When the complete question bank is supplied, the definitive rule will be:

> A question already used in a game cannot be selected again during that same game.

This rule should apply to Trivia, Quiz, Single Player and One Device.

No additional question generation is required now. The definitive larger bank will be supplied later.

### Question timer

All game modes should support a per-question setting:

- No limit;
- 30 seconds;
- 40 seconds;
- 50 seconds;
- 60 seconds.

For multiplayer, the server is authoritative for the timer.

When time expires, the UI should clearly communicate that the player ran out of time, e.g. **“You ran out of time.”** The correct answer is then revealed and the game continues.

For future simultaneous Quiz:

> question ends when everyone has answered OR the timer expires.

### Disconnections

No bots are required for the MVP.

If a player disconnects:

- allow approximately 30 seconds for reconnection;
- preserve the participant identity;
- do not open the slot to a new player once the game has started;
- if the player reconnects, continue from the current state;
- missed actions/turns are not recovered;
- if they do not reconnect, mark them inactive/disconnected and continue.

## Architecture points to resolve

1. Room lifecycle and state machine.
2. Participant identity and guest/authenticated users.
3. Host role and host disconnect.
4. Future Facilitator role as an additional non-player device.
5. WebSocket events and authoritative server actions.
6. Real-time state versus persistent game records.
7. Server-authoritative timers.
8. Reconnection and presence.
9. Question selection and per-game used-question tracking.
10. Trivia turn synchronization.
11. Quiz turn-based MVP and future simultaneous mode.
12. QR/link-based LAN joining.
13. Local-network development without paid hosting or domains.
14. PostgreSQL readiness.
15. Redis readiness.
16. Tests for multiple participants and concurrent actions.
17. Accessibility of synchronized state and disabled/non-active controls.
18. Privacy/GDPR implications of participant and game data.

## Non-goals for the first multiplayer foundation

Do not implement unless explicitly agreed:

- production deployment;
- paid hosting or domain;
- production Redis infrastructure;
- full internationalisation;
- Facilitator implementation;
- simultaneous Quiz implementation;
- bots;
- large-scale question-bank generation;
- major visual redesign.

## Relationship with the major visual iteration

The major visual iteration should happen after:

1. accounts and persistence;
2. architecture review;
3. multiplayer foundation and core multiplayer behaviour;
4. real-device LAN testing;
5. stabilisation of the core interaction model.

The visual redesign should then be able to redesign the UI without changing the underlying game rules and data model.
