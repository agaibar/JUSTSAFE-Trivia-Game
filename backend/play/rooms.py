"""
Room services (MULTIPLAYER_TECHNICAL_DESIGN.md §4, §5, §7, §14.2): the lobby's rules, and
(C2) the start of the Trivia game and what happens to it on its own (the question timer,
players away too long), enforced here whatever any interface shows. The players' own game
commands are in play/actions.py. No WebSocket formatting (play/events.py) and
no HTTP (play/views.py): every function takes the current time and returns what changed.

Every change runs in one transaction and bumps `Room.version` only if nobody else changed
the room meanwhile; a lost race is retried from a fresh read (C1-13).
"""

import hashlib
import random as system_random
import secrets
from dataclasses import dataclass, field
from datetime import datetime, timedelta

from django.db import IntegrityError, transaction
from django.db.models import F

from play import content
from play.models import (
    CODE_LENGTH,
    CloseReason,
    Connection,
    DeadlineKind,
    Outcome,
    Participant,
    Presence,
    Role,
    Room,
    RoomAnswer,
    RoomQuestion,
    RoomStatus,
)
from play.results import record_room_results
from play.rules import games, quiz_game, trivia_game
from play.rules.names import display_labels

# Uppercase letters and digits without look-alikes: B/8, I/1, O/0, S/5, Z/2 (C1-2).
CODE_ALPHABET = 'ACDEFGHJKLMNPQRTUVWXY234679'
CODE_ATTEMPTS = 10
# Who rolls first in a new game (as play/actions.py's die and draw). start_game may be
# given its own (tests).
_random = system_random.SystemRandom().random

# A dropped device keeps its seat this long in the lobby; during the game, a player away
# this long becomes INACTIVE and is skipped (§4).
RECONNECT_GRACE = timedelta(seconds=30)
# Lobby with the host alone this long → closed (C1-6).
LOBBY_ALONE_TIMEOUT = timedelta(minutes=10)
# A socket unseen this long is stale (heartbeat every 20 s).
CONNECTION_STALE_AFTER = timedelta(seconds=60)
# The learning state after an answer, then the game goes on by itself for everyone, as if
# the active player had pressed Continue (they may go on sooner, or HOLD it). The same
# starting value as one device (FEEDBACK_AUTO_ADVANCE_SECONDS in the frontend).
FEEDBACK_SECONDS = timedelta(seconds=15)
# That automatic continue is off for the MVP (2026-11-25), as on one device
# (FEEDBACK_AUTO_ADVANCE_ENABLED in the frontend): after an answer the active player always
# goes on with Next. A game never stalls on it: a player away past the 30 s is skipped.
FEEDBACK_AUTO_CONTINUE = False
# The draw of the order of play, shown on every device as the game starts (its countdown
# included): the game's own time begins after it, at the same moment for everyone
# (`starts_at` in the snapshot). The Quiz's first question timer starts then. The client's
# draw (GameStartIntro: shuffle 3.64 s, the order 1.3 s, then 3 → 2 → 1) is about 7.9 s;
# the rest is room for the snapshot to reach every device (2026-11-26).
START_INTRO = timedelta(seconds=8.5)

RETRIES = 3


class RoomError(Exception):
    """A refused request; `code` is what the client is told (never a stack trace)."""

    def __init__(self, code: str):
        super().__init__(code)
        self.code = code


class StaleVersion(Exception):
    pass


@dataclass
class Change:
    """The room after a change, and the events (name, payload) to tell every device."""

    room: Room
    events: list[tuple[str, dict]] = field(default_factory=list)


# --- Codes and tokens --------------------------------------------------------------------


def generate_code(choice=secrets.choice) -> str:
    return ''.join(choice(CODE_ALPHABET) for _ in range(CODE_LENGTH))


def normalise_code(text: str) -> str | None:
    """A typed or linked code: case, spaces and dashes do not matter. None if impossible."""
    code = ''.join(ch for ch in str(text).upper() if ch not in ' -')
    if len(code) != CODE_LENGTH or any(ch not in CODE_ALPHABET for ch in code):
        return None
    return code


def new_token() -> str:
    return secrets.token_urlsafe(32)


def hash_token(token: str) -> str:
    return hashlib.sha256(token.encode()).hexdigest()


# --- Reading -----------------------------------------------------------------------------


def players(room: Room):
    return room.participants.filter(role=Role.PLAYER)


def is_ready(room: Room) -> bool:
    """LOBBY, every seat held and every player connected: the host may start (C1-3)."""
    if room.status != RoomStatus.LOBBY:
        return False
    held = list(players(room).values_list('presence', flat=True))
    return len(held) == room.seats and all(p == Presence.CONNECTED for p in held)


def _get_room(code: str) -> Room:
    normalised = normalise_code(code)
    room = Room.objects.filter(code=normalised).first() if normalised else None
    if room is None:
        raise RoomError('not_found')
    return room


def find_room(code: str, now: datetime) -> Change:
    """
    The room for a code with overdue deadlines applied, and the events of that (to
    broadcast like any other change). RoomError not_found. Callers run it before a
    change, in its own transaction, so a refused change never undoes an expiry.
    """
    return expire(_get_room(code), now)


def participant_for_token(room: Room, token: str | None) -> Participant | None:
    if not token or not isinstance(token, str):
        return None
    return room.participants.filter(token_hash=hash_token(token)).first()


# `identify` without an account to check (the service's own callers and tests).
NOT_CHECKED = object()


def token_fits(participant: Participant, user) -> bool:
    """
    A device token works only for the identity it was given to (2026-11-26): a participant
    of an account is never resumed by a device that is no longer signed in to it (signed
    out, or another account). A guest's token keeps working as before.
    """
    if participant.user_id is None:
        return True
    return user is not None and user.pk == participant.user_id


def next_deadline(room: Room) -> datetime | None:
    """When the room next needs `expire` (a wake-up is scheduled for it), or None."""
    if room.status == RoomStatus.CLOSED or room.status == RoomStatus.FINISHED:
        return None
    moments = []
    oldest_seen = Connection.objects.filter(participant__room=room).order_by('last_seen').first()
    if oldest_seen:
        moments.append(oldest_seen.last_seen + CONNECTION_STALE_AFTER)
    dropped = room.participants.filter(presence=Presence.DISCONNECTED).order_by('disconnected_at').first()
    if dropped and dropped.disconnected_at:
        moments.append(dropped.disconnected_at + RECONNECT_GRACE)
    if room.status == RoomStatus.LOBBY and room.alone_since:
        moments.append(room.alone_since + LOBBY_ALONE_TIMEOUT)
    if room.status == RoomStatus.PLAYING and room.deadline_at:
        moments.append(room.deadline_at)
    return min(moments) if moments else None


# --- Writing helpers ---------------------------------------------------------------------


def _bump(room: Room, **fields) -> None:
    """
    Commit this change only if the room is still at the version that was read. The change
    that finishes the game also records it in its players' accounts (play/results.py), in
    the same transaction: every way a game ends comes through here.
    """
    updated = Room.objects.filter(pk=room.pk, version=room.version).update(version=F('version') + 1, **fields)
    if not updated:
        raise StaleVersion()
    room.refresh_from_db()
    if fields.get('status') == RoomStatus.FINISHED:
        record_room_results(room)


def _retrying(operation):
    """
    Run a change in a transaction; on a lost race, again from a fresh read. A race is a
    changed version, or a unique row someone else just wrote (e.g. the same account
    joining from two devices at once: the retry resumes the participant).
    """

    def run(*args, **kwargs):
        for attempt in range(RETRIES):
            try:
                with transaction.atomic():
                    return operation(*args, **kwargs)
            except (StaleVersion, IntegrityError):
                if attempt == RETRIES - 1:
                    raise RoomError('busy')

    return run


def _close(room: Room, reason: str, now: datetime) -> tuple[str, dict]:
    _bump(room, status=RoomStatus.CLOSED, close_reason=reason, closed_at=now, alone_since=None)
    return ('ROOM_CLOSED', {'reason': reason})


def _alone_since(room: Room, now: datetime) -> datetime | None:
    """In the lobby, the host alone since now (if nobody else is left), else null."""
    others = room.participants.filter(is_host=False).exists()
    return None if others else (room.alone_since or now)


def _with_ready(room: Room, was_ready: bool, events: list) -> list:
    if not was_ready and is_ready(room):
        events.append(('ROOM_READY', {}))
    return events


# --- The game on its own (C2) -----------------------------------------------------------


def in_game(participant: Participant) -> bool:
    """Still in the turn order: not away past the 30 s, not left."""
    return participant.presence not in (Presence.INACTIVE, Presence.LEFT)


def active_flags(room: Room, state: dict) -> list[bool]:
    """For each seat of the game, whether its player is still in the game."""
    by_id = {str(p.pk): p for p in room.participants.all()}
    return [p['id'] in by_id and in_game(by_id[p['id']]) for p in state['config']['players']]


def open_question(room: Room):
    return room.questions.filter(outcome='').order_by('-position').first()


def game_fields(state: dict, now: datetime, revealed: bool = False) -> dict:
    """
    The room fields for a new game state. `revealed`: the state has just entered the learning
    state (an answer, or the time out), which starts its automatic continue. Otherwise the
    learning state keeps its timer (or its HOLD) and every other phase but the question has
    none. Over once completed.
    """
    fields = {'state': state}
    if state['phase'] == 'feedback' and revealed:
        if FEEDBACK_AUTO_CONTINUE:
            fields.update(deadline_kind=DeadlineKind.FEEDBACK, deadline_at=now + FEEDBACK_SECONDS)
        else:
            fields.update(deadline_kind='', deadline_at=None)
    elif state['phase'] not in ('question', 'feedback'):
        fields.update(deadline_kind='', deadline_at=None)
    if state['phase'] == 'completed':
        fields.update(status=RoomStatus.FINISHED, finished_at=now)
    return fields


def continue_after_feedback(room: Room, state: dict) -> tuple[dict, tuple[str, dict]]:
    """
    The step after an answer's learning state, the same for Continue and for the automatic
    continue: the turn rule, then past any seat whose player is gone. Returns the new state
    and its TURN_CHANGED event (GAME_FINISHED once the Quiz's last turn is over).
    """
    last = state['answers'][-1]
    after = games.after_feedback(state, active_flags(room, state))
    if after['phase'] == 'completed':
        return after, ('GAME_FINISHED', {'winner_id': None})
    reason = 'timeout' if last.get('timedOut') else 'answer'
    return after, ('TURN_CHANGED', {'participant_id': int(games.current_player_id(after)), 'reason': reason})


def start_question(room: Room, state: dict, now: datetime, start: datetime | None = None) -> dict:
    """
    The turn's question is asked: its history row, and its timer (none for "No limit"),
    running from `start` (the game's first question: after the draw of the order). Returns
    the room fields to write.
    """
    seconds = room.config.get('time_per_question')
    deadline = (start or now) + timedelta(seconds=seconds) if seconds else None
    question_id = games.question_id(state)
    category_id = (state.get('turn') or {}).get('categoryId')
    if category_id is None:
        question = content.question(question_id)
        category_id = question['categoryId'] if question else ''
    RoomQuestion.objects.create(
        room=room,
        position=room.questions.count() + 1,
        question_id=question_id,
        category_id=category_id,
        asked_to_id=int(games.current_player_id(state)),
        started_at=now,
        deadline=deadline,
    )
    return {'state': state, 'deadline_kind': DeadlineKind.QUESTION if deadline else '', 'deadline_at': deadline}


def quiz_turn_fields(room: Room, state: dict, now: datetime, events: list) -> dict:
    """
    The Quiz has no die: a new turn is its question at once. Asks it (once) and says so
    (QUESTION_STARTED); nothing for Trivia or any other phase.
    """
    if not games.is_quiz(state) or state['phase'] != 'question' or open_question(room) is not None:
        return {}
    from play.serializers import iso

    fields = start_question(room, state, now)
    payload = {'participant_id': int(games.current_player_id(state)), 'deadline_at': iso(fields['deadline_at'])}
    events.append(('QUESTION_STARTED', payload))
    return fields


def _continue_if_due(room: Room, state: dict, now: datetime, events: list) -> dict:
    """The learning state's automatic continue, once its time is up (nobody pressed Continue)."""
    if (
        state.get('phase') != 'feedback'
        or room.deadline_kind != DeadlineKind.FEEDBACK
        or room.deadline_at is None
        or room.deadline_at > now
    ):
        return state
    state, event = continue_after_feedback(room, state)
    events.append(event)
    return state


def record_answer(room: Room, after: dict, participant_id: int, now: datetime, events: list) -> dict:
    """
    An answer the server has just judged (`after`: the state with it): the open question is
    ANSWERED with its one RoomAnswer, then revealed. Trivia: the final question answered
    right (the Kit is complete) ends the game at once, for everyone. Shared by ANSWER and by
    the timer when it confirms the selected option (the room's one answer per question).
    """
    answer = after['answers'][-1]
    asked = open_question(room)
    if asked is not None:
        asked.outcome = Outcome.ANSWERED
        asked.completed_at = now
        asked.save(update_fields=['outcome', 'completed_at'])
        RoomAnswer.objects.create(
            room_question=asked,
            participant_id=participant_id,
            selected_option_id=answer['selectedOptionId'],
            is_correct=answer['isCorrect'],
            answered_at=now,
        )
    events.append(('ANSWER_SUBMITTED', {'participant_id': participant_id}))
    events.append(('ANSWER_REVEALED', {'participant_id': participant_id, 'is_correct': answer['isCorrect']}))
    if not games.is_quiz(after) and trivia_game.has_won(after, str(participant_id)):
        after = trivia_game.finish(after, str(participant_id))
        events.append(('GAME_FINISHED', {'winner_id': participant_id}))
    return after


def _time_out(room: Room, state: dict, now: datetime, events: list) -> dict:
    """
    The question's time ran out. The option the player had selected, if any, is confirmed
    as their answer (2026-12-15, replacing D9); with none, it counts as a wrong answer. Either
    way it is revealed.
    """
    if (
        state.get('phase') != 'question'
        or room.deadline_kind != DeadlineKind.QUESTION
        or room.deadline_at is None
        or room.deadline_at > now
    ):
        return state
    state = games.timeout(state, content.questions())
    player_id = int(games.current_player_id(state))
    if not state['answers'][-1].get('timedOut'):
        return record_answer(room, state, player_id, now, events)
    question = open_question(room)
    if question is not None:
        question.outcome = Outcome.TIMED_OUT
        question.completed_at = now
        question.save(update_fields=['outcome', 'completed_at'])
        RoomAnswer.objects.create(
            room_question=question, participant_id=player_id, selected_option_id=None, is_correct=False, answered_at=now
        )
    events.append(('QUESTION_TIMED_OUT', {'participant_id': player_id}))
    events.append(('ANSWER_REVEALED', {'participant_id': player_id, 'is_correct': False}))
    return state


def _skip_if_gone(room: Room, state: dict, now: datetime, events: list) -> dict:
    """
    The active player is away past the 30 s, or left: the turn passes at once (an open
    question is set aside, nothing revealed); with nobody left, the game is over.
    """
    if state.get('phase') == 'completed':
        return state
    active = active_flags(room, state)
    if active[games.current_index(state)]:
        return state
    question = open_question(room)
    if question is not None:
        question.outcome = Outcome.SKIPPED
        question.completed_at = now
        question.save(update_fields=['outcome', 'completed_at'])
    if not any(active):
        events.append(('GAME_FINISHED', {'winner_id': None}))
        return games.finish(state, None)
    state = games.skip(state, active)
    if state['phase'] == 'completed':
        # The Quiz: that was the last turn left.
        events.append(('GAME_FINISHED', {'winner_id': None}))
        return state
    events.append(('TURN_CHANGED', {'participant_id': int(games.current_player_id(state)), 'reason': 'inactive'}))
    return state


def settle_game(room: Room, now: datetime) -> tuple[dict, list]:
    """
    What the game does on its own, now: the learning state's automatic continue, the overdue
    question timer, then a turn whose player is gone. Returns the room fields to write
    (empty if nothing) and the events.
    """
    state = room.state
    if room.status != RoomStatus.PLAYING or not state:
        return {}, []
    events = []
    before = state['phase']
    state = _continue_if_due(room, state, now, events)
    state = _skip_if_gone(room, _time_out(room, state, now, events), now, events)
    # The time out has just revealed the answer: its learning state starts its own timer.
    revealed = before == 'question' and state['phase'] == 'feedback'
    if not events:
        return {}, events
    fields = game_fields(state, now, revealed)
    # The Quiz: a turn passed on (or continued by itself) asks its question.
    fields.update(quiz_turn_fields(room, state, now, events))
    return fields, events


# --- Changes -----------------------------------------------------------------------------


def create_room(config: dict, display_name: str, user, now: datetime) -> tuple[Room, Participant, str]:
    """
    A room in LOBBY with its host as the first player, or (facilitator mode, B9) as its
    facilitator: an extra device with no seat that runs the session and never plays.
    Returns the room, the host and the host's device token.
    """
    token = new_token()
    for _ in range(CODE_ATTEMPTS):
        try:
            with transaction.atomic():
                room = Room.objects.create(
                    code=generate_code(),
                    game_type=config['game_type'],
                    config=config,
                    created_at=now,
                    alone_since=now,
                )
                host = Participant.objects.create(
                    room=room,
                    is_host=True,
                    role=Role.FACILITATOR if config.get('facilitated') else Role.PLAYER,
                    display_name=display_name,
                    user=user,
                    token_hash=hash_token(token),
                    disconnected_at=now,
                    joined_at=now,
                )
                return room, host, token
        except IntegrityError:
            # Another room already has this code: try a new one.
            continue
    raise RoomError('busy')


@_retrying
def join_room(code: str, display_name: str, user, token: str | None, now: datetime):
    """
    Join a room, or resume this device's participant (never a duplicate).
    Returns (Change, participant, token). Refused: not_found, closed, started, full,
    left, account_in_room.
    """
    room = _get_room(code)

    # The same device (its token): the same participant — if it is still who it was: a
    # token given to an account, on a device now signed out or in another account, is
    # not used (that device joins as who it is now).
    mine = participant_for_token(room, token)
    if mine is not None and not token_fits(mine, user):
        mine = None
    if mine is not None:
        if room.status == RoomStatus.CLOSED or room.status == RoomStatus.FINISHED:
            raise RoomError('closed')
        if mine.presence == Presence.LEFT:
            raise RoomError('left')
        return Change(room), mine, token

    # An account plays once in a room (2026-11-26): another device signed in to an
    # account already in it is refused — it may join with another account or as a guest.
    # (It used to take that participant over, leaving a seat that looked free.)
    if user is not None and room.participants.filter(user=user).exists():
        if room.status == RoomStatus.CLOSED or room.status == RoomStatus.FINISHED:
            raise RoomError('closed')
        raise RoomError('account_in_room')

    if room.status == RoomStatus.PLAYING:
        raise RoomError('started')
    if room.status != RoomStatus.LOBBY:
        raise RoomError('closed')
    if players(room).count() >= room.seats:
        raise RoomError('full')

    token = new_token()
    joined = Participant.objects.create(
        room=room,
        display_name=display_name,
        user=user,
        token_hash=hash_token(token),
        disconnected_at=now,
        joined_at=now,
    )
    _bump(room, alone_since=None)
    return Change(room, [('PLAYER_JOINED', {'participant_id': joined.pk})]), joined, token


@_retrying
def leave_room(code: str, token: str | None, now: datetime) -> Change:
    """
    LOBBY: a player is removed (the seat is free at once); the host closes the room.
    PLAYING: marked LEFT and kept. Already closed or finished: nothing to do.
    """
    room = _get_room(code)
    me = participant_for_token(room, token)
    if me is None:
        raise RoomError('not_participant')
    if room.status == RoomStatus.LOBBY:
        if me.is_host:
            return Change(room, [_close(room, CloseReason.HOST_LEFT, now)])
        left_id = me.pk
        me.delete()
        _bump(room, alone_since=_alone_since(room, now))
        return Change(room, [('PLAYER_LEFT', {'participant_id': left_id, 'reason': 'left'})])
    if room.status == RoomStatus.PLAYING and me.presence != Presence.LEFT:
        me.connections.all().delete()
        me.presence = Presence.LEFT
        me.save(update_fields=['presence'])
        # The active player leaving passes the turn at once.
        fields, events = settle_game(room, now)
        _bump(room, **fields)
        return Change(room, [('PLAYER_LEFT', {'participant_id': me.pk, 'reason': 'left'}), *events])
    return Change(room)


@_retrying
def remove_player(code: str, token: str | None, participant_id: int, now: datetime) -> Change:
    """
    The host removes a player from the lobby (B9): someone who joined by mistake. As when
    it leaves, the participant is deleted and its seat is free at once; its device is told
    (PLAYER_LEFT, reason removed) and may join again with the code (no block list).
    Refused: not_participant, not_host, started, closed, not_in_room (not one of this
    room's players, or the host itself).
    """
    room = _get_room(code)
    me = participant_for_token(room, token)
    if me is None:
        raise RoomError('not_participant')
    if not me.is_host:
        raise RoomError('not_host')
    if room.status == RoomStatus.PLAYING:
        raise RoomError('started')
    if room.status != RoomStatus.LOBBY:
        raise RoomError('closed')
    removed = players(room).filter(pk=participant_id).exclude(pk=me.pk).first()
    if removed is None:
        raise RoomError('not_in_room')
    removed.delete()
    _bump(room, alone_since=_alone_since(room, now))
    return Change(room, [('PLAYER_LEFT', {'participant_id': participant_id, 'reason': 'removed'})])


@_retrying
def identify(code: str, token: str | None, channel_name: str, now: datetime, user=NOT_CHECKED):
    """
    A socket says which participant it is (its device token). Returns (Change,
    participant). Refused: not_found, closed, not_participant, left. A FINISHED game is
    still identified (a reload shows the results), with no presence change.
    `user`: the socket's signed-in account (None: a guest); its token must fit it.
    """
    room = _get_room(code)
    if room.status == RoomStatus.CLOSED:
        raise RoomError('closed')
    me = participant_for_token(room, token)
    if me is None or (user is not NOT_CHECKED and not token_fits(me, user)):
        raise RoomError('not_participant')
    if me.presence == Presence.LEFT:
        raise RoomError('left')
    if room.status == RoomStatus.FINISHED:
        return Change(room), me
    was_ready = is_ready(room)
    Connection.objects.update_or_create(
        channel_name=channel_name, defaults={'participant': me, 'connected_at': now, 'last_seen': now}
    )
    if me.presence == Presence.CONNECTED:
        return Change(room), me
    first = me.first_connected_at is None
    # Back after the game went on without this player (away past the 30 s): its device
    # says so (PLAYER_RECONNECTED was_inactive).
    was_inactive = me.presence == Presence.INACTIVE
    me.presence = Presence.CONNECTED
    me.disconnected_at = None
    me.first_connected_at = me.first_connected_at or now
    me.back_from_away = me.back_from_away or was_inactive
    me.save(update_fields=['presence', 'disconnected_at', 'first_connected_at', 'back_from_away'])
    _bump(room)
    name = 'PLAYER_CONNECTED' if first else 'PLAYER_RECONNECTED'
    payload = {'participant_id': me.pk, **({'was_inactive': True} if was_inactive else {})}
    return Change(room, _with_ready(room, was_ready, [(name, payload)])), me


@_retrying
def disconnect(channel_name: str, now: datetime) -> Change | None:
    """A socket closed. The participant is DISCONNECTED once it has no open socket left."""
    connection = Connection.objects.select_related('participant__room').filter(channel_name=channel_name).first()
    if connection is None:
        return None
    me = connection.participant
    room = me.room
    connection.delete()
    if room.status == RoomStatus.CLOSED or room.status == RoomStatus.FINISHED:
        return Change(room)
    if me.connections.exists() or me.presence != Presence.CONNECTED:
        return Change(room)
    me.presence = Presence.DISCONNECTED
    me.disconnected_at = now
    me.save(update_fields=['presence', 'disconnected_at'])
    _bump(room)
    return Change(room, [('PLAYER_DISCONNECTED', {'participant_id': me.pk})])


def heartbeat(channel_name: str, now: datetime) -> Change | None:
    """The socket is alive; overdue lobby deadlines of its room are applied."""
    connection = Connection.objects.select_related('participant__room').filter(channel_name=channel_name).first()
    if connection is None:
        return None
    Connection.objects.filter(pk=connection.pk).update(last_seen=now)
    return expire(connection.participant.room, now)


@_retrying
def start_game(code: str, participant_id: int, now: datetime, random=None) -> Change:
    """
    The host starts a full lobby (C1-3): seats are fixed in join order, host first. Trivia
    (C2): the game begins with every category that has questions for the difficulty, in
    Kit order, and a player drawn at random rolls first (the seats stay as they are). Refused: not_host, started, closed, not_ready, no_questions.
    """
    room = _get_room(code)
    me = room.participants.filter(pk=participant_id).first()
    if me is None:
        raise RoomError('not_participant')
    if not me.is_host:
        raise RoomError('not_host')
    if room.status == RoomStatus.PLAYING:
        raise RoomError('started')
    if room.status != RoomStatus.LOBBY:
        raise RoomError('closed')
    if not is_ready(room):
        raise RoomError('not_ready')
    seated = list(players(room).order_by('-is_host', 'joined_at', 'id'))
    random = random or _random
    # The labels everyone sees (equal names get (A), (B)…), as in the snapshot.
    people = list(room.participants.order_by('joined_at', 'id'))
    labels = dict(zip((p.pk for p in people), display_labels([p.display_name for p in people])))
    seats = [{'id': str(p.pk), 'name': labels[p.pk]} for p in seated]
    # The one draw of who plays first, for every device (the start's animation only shows
    # it): Trivia and the Quiz alike. The seats stay as they are; the turns go round the
    # table from that player.
    first = trivia_game.draw_first_player(len(seated), random)
    if room.game_type == 'trivia':
        category_ids = content.playable_category_ids(room.config['difficulty'])
        if not category_ids:
            raise RoomError('no_questions')
        state = trivia_game.new_session(
            seats, category_ids, room.config['difficulty'], room.config.get('parts_per_piece', 2), first
        )
        # Server-only: the seat drawn to start, for the order of play (games.turn_order).
        state['firstPlayerIndex'] = first
    else:
        questions = content.questions()
        config = {
            'players': seats,
            'questionsPerPlayer': room.config['questions_per_player'],
            'categoryIds': room.config['category_ids'],
            'difficulty': room.config['difficulty'],
            'timePerQuestion': room.config.get('time_per_question'),
            'firstPlayerIndex': first,
        }
        if not quiz_game.available(questions, config['categoryIds'], config['difficulty']):
            raise RoomError('no_questions')
        state = quiz_game.new_session(config, questions, random)
    for seat, player in enumerate(seated, start=1):
        player.seat = seat
        player.save(update_fields=['seat'])
    _bump(room, status=RoomStatus.PLAYING, started_at=now, alone_since=None, state=state)
    if games.is_quiz(state):
        # The first question at once; its time runs from the end of the draw (START_INTRO).
        _bump(room, **start_question(room, state, now, start=now + START_INTRO))
    return Change(room, [('GAME_STARTED', {})])


@_retrying
def expire(room: Room, now: datetime) -> Change:
    """
    Apply whatever is overdue (idempotent: safe from any process, any number of times):
    stale sockets → DISCONNECTED; in the lobby, a player away > 30 s is removed, the host
    away > 30 s or alone > 10 min closes the room (C1-5, C1-6). During the game (C2): a
    player away > 30 s becomes INACTIVE, the question timer runs out, and a turn whose
    player is gone passes on (settle_game).
    """
    room.refresh_from_db()
    if room.status == RoomStatus.CLOSED or room.status == RoomStatus.FINISHED:
        return Change(room)
    events = []
    changed = False

    stale = Connection.objects.filter(participant__room=room, last_seen__lt=now - CONNECTION_STALE_AFTER)
    stale_ids = set(stale.values_list('participant_id', flat=True))
    if stale_ids:
        stale.delete()
        for me in room.participants.filter(pk__in=stale_ids, presence=Presence.CONNECTED):
            if not me.connections.exists():
                me.presence = Presence.DISCONNECTED
                me.disconnected_at = now
                me.save(update_fields=['presence', 'disconnected_at'])
                events.append(('PLAYER_DISCONNECTED', {'participant_id': me.pk}))
                changed = True

    if room.status == RoomStatus.LOBBY:
        gone = room.participants.filter(presence=Presence.DISCONNECTED, disconnected_at__lte=now - RECONNECT_GRACE)
        if gone.filter(is_host=True).exists():
            if changed:
                _bump(room)
            return Change(room, events + [_close(room, CloseReason.HOST_GONE, now)])
        for me in list(gone):
            events.append(('PLAYER_LEFT', {'participant_id': me.pk, 'reason': 'timeout'}))
            me.delete()
            changed = True
        alone_since = _alone_since(room, now)
        if alone_since and alone_since <= now - LOBBY_ALONE_TIMEOUT:
            if changed:
                _bump(room)
            return Change(room, events + [_close(room, CloseReason.EXPIRED, now)])
        if changed or alone_since != room.alone_since:
            _bump(room, alone_since=alone_since)
            return Change(room, events)

    if room.status == RoomStatus.PLAYING:
        gone = room.participants.filter(presence=Presence.DISCONNECTED, disconnected_at__lte=now - RECONNECT_GRACE)
        for me in list(gone):
            me.presence = Presence.INACTIVE
            me.save(update_fields=['presence'])
            events.append(('PLAYER_INACTIVE', {'participant_id': me.pk}))
            changed = True
        fields, game_events = settle_game(room, now)
        if changed or fields:
            _bump(room, **fields)
        return Change(room, events + game_events)
    if changed:
        _bump(room)
    return Change(room, events)
