"""
The players' game commands (MULTIPLAYER_TECHNICAL_DESIGN.md §2, §9; C2 Trivia): ROLL,
CONTINUE, CHOOSE_CATEGORY and ANSWER, plus SELECT_CATEGORY and SELECT_OPTION (C3: the category
or option the active player has chosen but not confirmed yet, shown on the other devices),
and HOLD (the active player stays on an answer's learning state: no automatic continue). The server is the authority: it checks who may act,
rolls the die, draws the question, judges the answer and moves the turn on. Like
play/rooms.py: no WebSocket formatting, the current time passed in, one transaction per
command, and the events of what changed.

Each command carries the turn and phase the device was showing (`turn`, `phase`), checked
instead of the room version: another player connecting or dropping never refuses a valid
tap, while a double tap or an old screen is refused (`stale_turn`).
"""

import random as system_random
from datetime import datetime, timedelta

from play import content
from play.models import DeadlineKind, Outcome, Presence, Role, RoomAnswer, RoomQuestion, RoomStatus
from play.rooms import (
    Change,
    RoomError,
    _bump,
    _get_room,
    _retrying,
    continue_after_feedback,
    game_fields,
    quiz_turn_fields,
    start_question,
)
from play.rules import games, quiz_game, trivia_game
from play.serializers import iso

COMMANDS = {'ROLL', 'CONTINUE', 'CHOOSE_CATEGORY', 'ANSWER', 'SELECT_CATEGORY', 'SELECT_OPTION', 'HOLD'}
# The phase each command belongs to.
PHASES = {
    'ROLL': {'roll'},
    'CONTINUE': {'rolled', 'feedback'},
    'CHOOSE_CATEGORY': {'choose'},
    'SELECT_CATEGORY': {'choose'},
    'ANSWER': {'question'},
    'SELECT_OPTION': {'question'},
    'HOLD': {'feedback'},
}
# Trivia's own (the die and its categories): the Quiz (C5) refuses them.
TRIVIA_ONLY = {'ROLL', 'CHOOSE_CATEGORY', 'SELECT_CATEGORY'}

# The server's randomness (the die, the draw). A command may be given its own (tests).
_random = system_random.SystemRandom().random


def _check(room, participant_id: int, name: str, payload: dict) -> dict:
    """The game state, if this participant may send this command now (else RoomError)."""
    if room.status != RoomStatus.PLAYING or not room.state:
        raise RoomError('not_playing')
    state = room.state
    me = room.participants.filter(pk=participant_id).first()
    if me is None:
        raise RoomError('not_participant')
    # Only the active seat, on a connected device (D8); a facilitator never plays.
    if (
        me.role != Role.PLAYER
        or me.presence != Presence.CONNECTED
        or str(me.pk) != games.current_player_id(state)
    ):
        raise RoomError('not_your_turn')
    if games.is_quiz(state) and name in TRIVIA_ONLY:
        raise RoomError('unknown_command')
    if payload.get('turn') != state['turnIndex'] or payload.get('phase') != state['phase']:
        # An answer that arrives after the question timed out: the timeout stands.
        last = state['answers'][-1] if state['answers'] else None
        timed_out = last is not None and last.get('timedOut') and state['phase'] == 'feedback'
        if name == 'ANSWER' and payload.get('phase') == 'question' and timed_out and payload.get('turn') == state['turnIndex']:
            raise RoomError('time_up')
        raise RoomError('stale_turn')
    if state['phase'] not in PHASES[name]:
        raise RoomError('stale_turn')
    return state


def _start_question(room, state: dict, participant_id: int, now: datetime) -> dict:
    """The question is drawn: its history row, and its timer (none for "No limit")."""
    return start_question(room, state, now)


@_retrying
def act(code: str, participant_id: int, name: str, payload: dict, now: datetime, random=None) -> Change:
    """
    One game command. Refused: not_found, not_playing, not_participant, not_your_turn,
    stale_turn, time_up, invalid_category, invalid_option, unknown_command.
    """
    if name not in COMMANDS:
        raise RoomError('unknown_command')
    room = _get_room(code)
    state = _check(room, participant_id, name, payload)
    # Playing again: no longer "back from away" (its device stops saying so).
    room.participants.filter(pk=participant_id, back_from_away=True).update(back_from_away=False)
    questions = content.questions()
    random = random or _random

    if name == 'ROLL':
        after = trivia_game.transition(state, {'type': 'ROLL'}, questions, random)
        _bump(room, state=after)
        rolled = {'participant_id': participant_id, 'roll': after['turn']['roll'], 'final': bool(after['turn'].get('final'))}
        return Change(room, [('DICE_ROLLED', rolled)])

    if name == 'CHOOSE_CATEGORY':
        category_id = payload.get('category_id')
        if category_id not in state['config']['categoryIds']:
            raise RoomError('invalid_category')
        after = trivia_game.transition(state, {'type': 'CHOOSE_CATEGORY', 'categoryId': category_id}, questions, random)
        if after['phase'] != 'question':
            raise RoomError('no_questions')
        _bump(room, **_start_question(room, after, participant_id, now))
        return Change(
            room,
            [
                ('CATEGORY_SELECTED', {'participant_id': participant_id, 'category_id': category_id}),
                ('QUESTION_STARTED', _question_payload(room, participant_id)),
            ],
        )

    if name == 'SELECT_CATEGORY':
        # As SELECT_OPTION, after a "Choose" face: only shown to the others. CHOOSE_CATEGORY
        # alone chooses (with its own category).
        category_id = payload.get('category_id')
        if category_id not in state['config']['categoryIds']:
            raise RoomError('invalid_category')
        if state['turn'].get('selectedCategoryId') == category_id:
            return Change(room, [])
        _bump(room, state={**state, 'turn': {**state['turn'], 'selectedCategoryId': category_id}})
        return Change(room, [('CATEGORY_SELECTION_CHANGED', {'participant_id': participant_id})])

    if name == 'SELECT_OPTION':
        # Not an answer: only shown to the others. The question's timer and the rules are
        # untouched; ANSWER alone answers (with its own option), and the next turn drops it.
        option_id = payload.get('option_id')
        question = content.question(games.question_id(state))
        if question is None or option_id not in [o['id'] for o in question['options']]:
            raise RoomError('invalid_option')
        turn = state.get('turn') or {}
        if turn.get('selectedOptionId') == option_id:
            return Change(room, [])
        _bump(room, state={**state, 'turn': {**turn, 'selectedOptionId': option_id}})
        return Change(room, [('OPTION_SELECTED', {'participant_id': participant_id})])

    if name == 'ANSWER':
        option_id = payload.get('option_id')
        question = content.question(games.question_id(state))
        if question is None or option_id not in [o['id'] for o in question['options']]:
            raise RoomError('invalid_option')
        # Judged here, from the content: whatever else the device sent is ignored.
        if games.is_quiz(state):
            after = quiz_game.transition(state, {'type': 'ANSWER', 'optionId': option_id}, questions)
        else:
            after = trivia_game.transition(state, {'type': 'ANSWER', 'optionId': option_id}, questions, random)
        answer = after['answers'][-1]
        asked = room.questions.filter(outcome='').order_by('-position').first()
        if asked is not None:
            asked.outcome = Outcome.ANSWERED
            asked.completed_at = now
            asked.save(update_fields=['outcome', 'completed_at'])
            RoomAnswer.objects.create(
                room_question=asked,
                participant_id=participant_id,
                selected_option_id=option_id,
                is_correct=answer['isCorrect'],
                answered_at=now,
            )
        events = [
            ('ANSWER_SUBMITTED', {'participant_id': participant_id}),
            ('ANSWER_REVEALED', {'participant_id': participant_id, 'is_correct': answer['isCorrect']}),
        ]
        # The final question answered right (the Kit is complete) ends the game at once, for
        # everyone. Otherwise its learning state starts the automatic continue.
        if not games.is_quiz(after) and trivia_game.has_won(after, str(participant_id)):
            after = trivia_game.finish(after, str(participant_id))
            events.append(('GAME_FINISHED', {'winner_id': participant_id}))
        _bump(room, **game_fields(after, now, revealed=True))
        return Change(room, events)

    if name == 'HOLD':
        # "Stay on this screen": no automatic continue for this learning state; Continue
        # stays with the active player. Once is enough (a second HOLD changes nothing).
        if room.deadline_kind != DeadlineKind.FEEDBACK:
            return Change(room, [])
        _bump(room, deadline_kind='', deadline_at=None)
        return Change(room, [('AUTO_CONTINUE_HELD', {'participant_id': participant_id})])

    # CONTINUE
    if state['phase'] == 'rolled':
        after = trivia_game.transition(state, {'type': 'CONTINUE'}, questions, random)
        if after['phase'] == 'choose':
            _bump(room, state=after)
            return Change(room, [('CATEGORY_CHOICE', {'participant_id': participant_id})])
        if after['phase'] != 'question':
            raise RoomError('no_questions')
        _bump(room, **_start_question(room, after, participant_id, now))
        return Change(room, [('QUESTION_STARTED', _question_payload(room, participant_id))])

    # After the learning state: the turn rule, then past any seat whose player is gone (the
    # same step as the automatic continue).
    after, event = continue_after_feedback(room, state)
    events = [event]
    # The Quiz: the next turn is its question at once.
    fields = {**game_fields(after, now), **quiz_turn_fields(room, after, now, events)}
    _bump(room, **fields)
    return Change(room, events)


def _question_payload(room, participant_id: int) -> dict:
    return {'participant_id': participant_id, 'deadline_at': iso(room.deadline_at)}
