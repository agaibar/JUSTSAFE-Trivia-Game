"""
What the rooms API accepts and what devices receive (MULTIPLAYER_TECHNICAL_DESIGN.md
§14.2). The snapshot is the one picture of a room every device renders from.
"""

from datetime import datetime, timezone

from django.conf import settings
from rest_framework import serializers

from games.models import Difficulty, GameType
from play import content, rooms
from play.models import MAX_SEATS, MIN_SEATS, NAME_MAX_LENGTH, DeadlineKind, Room
from play.rules import games, quiz_game, trivia_game
from play.rules.names import display_labels

TIME_PER_QUESTION = [30, 40, 50, 60]
QUESTIONS_PER_PLAYER = [5, 10, 15]
DEFAULT_PARTS_PER_PIECE = 2


def clean_name(value: str) -> str:
    return ' '.join(value.split())


class NameField(serializers.CharField):
    """A player's name as typed: spaces tidied, 1–20 characters, no control characters."""

    def __init__(self, **kwargs):
        super().__init__(max_length=NAME_MAX_LENGTH, **kwargs)

    def to_internal_value(self, data):
        value = clean_name(super().to_internal_value(data))
        if not value:
            raise serializers.ValidationError('Enter a name.')
        if any(ord(ch) < 32 for ch in value):
            raise serializers.ValidationError('Use letters, numbers and spaces.')
        return value


class RoomConfigSerializer(serializers.Serializer):
    """The set-up of a room (C1-12). Unknown keys are ignored; the result is complete."""

    game_type = serializers.ChoiceField(choices=GameType.values)
    seats = serializers.IntegerField(min_value=MIN_SEATS, max_value=MAX_SEATS)
    difficulty = serializers.ChoiceField(choices=Difficulty.values)
    # Seconds per question, or null for no limit (enforced for Trivia from C2).
    time_per_question = serializers.ChoiceField(choices=TIME_PER_QUESTION, allow_null=True, default=None)
    # Quiz only.
    questions_per_player = serializers.ChoiceField(choices=QUESTIONS_PER_PLAYER, required=False)
    category_ids = serializers.ListField(child=serializers.SlugField(max_length=40), required=False, max_length=20)
    # Trivia only.
    parts_per_piece = serializers.IntegerField(min_value=1, max_value=5, required=False)
    # Facilitator mode (B9): the creator runs the session and does not play (D7, §11).
    facilitated = serializers.BooleanField(default=False)

    def validate(self, data):
        config = {
            'game_type': data['game_type'],
            'seats': data['seats'],
            'difficulty': data['difficulty'],
            'time_per_question': data['time_per_question'],
            # Manual in the MVP; 5 / 10 s countdowns are prepared only (D10).
            'next_question': 'manual',
            'facilitated': data['facilitated'],
        }
        if data['game_type'] == GameType.QUIZ:
            categories = list(dict.fromkeys(data.get('category_ids') or []))
            if not categories:
                raise serializers.ValidationError({'category_ids': 'Choose at least one category.'})
            if 'questions_per_player' not in data:
                raise serializers.ValidationError({'questions_per_player': 'This field is required.'})
            config.update(questions_per_player=data['questions_per_player'], category_ids=categories)
        else:
            # Trivia always plays every category (filled from the content in C2).
            config['parts_per_piece'] = data.get('parts_per_piece', DEFAULT_PARTS_PER_PIECE)
        return config


class CreateRoomSerializer(serializers.Serializer):
    display_name = NameField()
    config = RoomConfigSerializer()


class JoinRoomSerializer(serializers.Serializer):
    display_name = NameField()
    # This device's token for the room, if it has one: resumes instead of joining again.
    token = serializers.CharField(required=False, allow_blank=True, max_length=100)


class TokenSerializer(serializers.Serializer):
    token = serializers.CharField(max_length=100)


class RemovePlayerSerializer(TokenSerializer):
    # The host's token, and the player to remove from the lobby (B9).
    participant_id = serializers.IntegerField(min_value=1)


def join_url(code: str) -> str:
    """The link the QR encodes (C1-1): the configured frontend address, never a fixed host."""
    return f'{settings.FRONTEND_URL.rstrip("/")}/#join/{code}'


def room_preview(room: Room) -> dict:
    """What anyone with the code may see before joining: can this room be joined?"""
    held = rooms.players(room).count()
    if room.status == 'lobby':
        joinable = 'full' if held >= room.seats else 'open'
    else:
        joinable = 'started' if room.status == 'playing' else 'closed'
    return {
        'code': room.code,
        'status': room.status,
        'game_type': room.game_type,
        'seats': room.seats,
        'player_count': held,
        'joinable': joinable,
    }


def iso(moment: datetime | None) -> str | None:
    """A moment as devices read it: UTC, milliseconds, Z (like every event's server_time)."""
    if moment is None:
        return None
    return moment.astimezone(timezone.utc).isoformat(timespec='milliseconds').replace('+00:00', 'Z')


# What a device must not know while the question is open.
SECRET_KEYS = ('correctOptionId', 'feedback', 'source')


def _open(question: dict) -> dict:
    return {k: v for k, v in question.items() if k not in SECRET_KEYS}


def _next_player_id(room: Room, state: dict) -> int | None:
    """
    During the learning state, who plays after Continue: the same rule as CONTINUE in
    play/actions.py (the turn rule, then past any seat whose player is away too long or
    left). None when the answer wins, and outside the learning state. A preview for the
    "Next: X's turn" label only: the turn itself moves when Continue is pressed.
    """
    if state['phase'] != 'feedback':
        return None
    if games.is_quiz(state):
        # The Quiz: the next turn still to be played (none after the last one).
        after = games.after_feedback(state, rooms.active_flags(room, state))
        return None if after['phase'] != 'question' else int(games.current_player_id(after))
    # CONTINUE after an answer needs no content and no randomness.
    after = trivia_game.transition(state, {'type': 'CONTINUE'}, [], None)
    if after['phase'] != 'roll':
        return None
    index = trivia_game.next_active_index(after['playerIndex'], rooms.active_flags(room, after))
    return int(after['config']['players'][after['playerIndex'] if index is None else index]['id'])


def _answers(state: dict) -> list[dict]:
    return [
        {
            'player_id': int(a['playerId']),
            'question_id': a['questionId'],
            'category_id': a['categoryId'],
            'selected_option_id': a['selectedOptionId'],
            'is_correct': a['isCorrect'],
            'timed_out': bool(a.get('timedOut')),
            'final': bool(a.get('final')),
        }
        for a in state['answers']
    ]


def _start(room: Room) -> dict:
    """
    When the game started and when its own time begins, after the draw of the order (the
    same moment on every device: their countdown ends then), and that order.
    """
    started = room.started_at
    return {
        'started_at': iso(started),
        'starts_at': iso(started + rooms.START_INTRO) if started else None,
        'turn_order': [int(i) for i in games.turn_order(room.state)],
    }


def _quiz_snapshot(room: Room, state: dict) -> dict:
    """The Quiz by turns (C5) as every device sees it; the same rules as game_snapshot."""
    phase = state['phase']
    config = state['config']
    current_id = games.question_id(state) if phase in ('question', 'feedback') else None
    current = content.question(current_id)
    answered = dict.fromkeys(a['questionId'] for a in state['answers'])
    if phase == 'question':
        answered.pop(current_id, None)
    asked = [q for q in map(content.question, answered) if q is not None]
    # Every planned question's category (never its content): the Kit's pieces count them.
    planned = sorted({qid for ids in state['questionIdsByPlayer'].values() for qid in ids})
    categories = {qid: q['categoryId'] for qid in planned if (q := content.question(qid)) is not None}
    turn = state.get('turn') or {}
    return {
        'game_type': 'quiz',
        'phase': phase,
        'turn_index': state['turnIndex'],
        'players': [{'id': int(p['id']), 'name': p['name']} for p in config['players']],
        'active_player_id': int(games.current_player_id(state)),
        'first_player_index': config.get('firstPlayerIndex', 0),
        'questions_per_player': config['questionsPerPlayer'],
        'question_number': quiz_game.question_number(state),
        'last_turn': quiz_game.is_last_turn(state),
        'category_ids': config['categoryIds'],
        'difficulty': config['difficulty'],
        'time_per_question': room.config.get('time_per_question'),
        'question_ids_by_player': {int(k): v for k, v in state['questionIdsByPlayer'].items()},
        'plan_categories': categories,
        'deadline_at': iso(room.deadline_at) if phase == 'question' else None,
        'continue_at': iso(room.deadline_at)
        if phase == 'feedback' and room.deadline_kind == DeadlineKind.FEEDBACK
        else None,
        'selected_option_id': turn.get('selectedOptionId') if phase == 'question' else None,
        'winner_id': None,
        'next_player_id': _next_player_id(room, state),
        'answers': _answers(state),
        'question': None if current is None else _open(current) if phase == 'question' else current,
        'asked': asked,
        **_start(room),
    }


def game_snapshot(room: Room) -> dict | None:
    """
    The Trivia game as every device sees it (C2), from `Room.state` and the content. The
    correct option and the learning content of the current question are never included
    while it is open (phase `question`): they come with the reveal. Questions are in the
    content's own (camelCase) shape. None before the start, or for a game C2 cannot play.
    """
    state = room.state
    if not state or 'config' not in state:
        return None
    if games.is_quiz(state):
        return _quiz_snapshot(room, state)
    turn = state.get('turn') or {}
    phase = state['phase']
    current_id = turn.get('questionId')
    current = content.question(current_id)
    # Every question already answered, with its learning content (the Kit review); not the
    # open one, even if someone else answered it earlier.
    answered = dict.fromkeys(a['questionId'] for a in state['answers'])
    if phase == 'question':
        answered.pop(current_id, None)
    asked = [q for q in map(content.question, answered) if q is not None]
    return {
        'game_type': 'trivia',
        'phase': phase,
        'turn_index': state['turnIndex'],
        'player_index': state['playerIndex'],
        # Turn order: participant ids and labels.
        'players': [{'id': int(p['id']), 'name': p['name']} for p in state['config']['players']],
        'active_player_id': int(state['config']['players'][state['playerIndex']]['id']),
        'category_ids': state['config']['categoryIds'],
        'difficulty': state['config']['difficulty'],
        'parts_per_piece': state['config']['partsPerPiece'],
        'time_per_question': room.config.get('time_per_question'),
        'roll': turn.get('roll'),
        # The final die and its final question (the player has the four Kit pieces).
        'final': bool(turn.get('final')),
        'category_id': turn.get('categoryId'),
        'deadline_at': iso(room.deadline_at) if phase == 'question' else None,
        # Learning state only: when the game goes on by itself (null: held, or no timer).
        'continue_at': iso(room.deadline_at)
        if phase == 'feedback' and room.deadline_kind == DeadlineKind.FEEDBACK
        else None,
        # While the question is open: the option the active player has chosen but not
        # confirmed (SELECT_OPTION). Never an answer; null once answered or timed out.
        'selected_option_id': turn.get('selectedOptionId') if phase == 'question' else None,
        # The same for the category after a "Choose" face (SELECT_CATEGORY), until confirmed.
        'selected_category_id': turn.get('selectedCategoryId') if phase == 'choose' else None,
        'winner_id': int(state['winnerId']) if state.get('winnerId') else None,
        # Learning state only: who plays after Continue (see _next_player_id).
        'next_player_id': _next_player_id(room, state),
        'answers': _answers(state),
        'question': None if current is None else _open(current) if phase == 'question' else current,
        'asked': asked,
        **_start(room),
    }


def room_snapshot(room: Room) -> dict:
    """The full picture for the room's own devices (every event carries it, §12)."""
    people = list(room.participants.order_by('joined_at', 'id'))
    labels = display_labels([p.display_name for p in people])
    player_list = [
        {
            'id': p.pk,
            'name': p.display_name,
            'label': label,
            'is_host': p.is_host,
            'role': p.role,
            'presence': p.presence,
            'seat': p.seat,
            'has_account': p.user_id is not None,
            # Back after being away too long; its turns were skipped (until it plays again).
            'back_from_away': p.back_from_away,
        }
        for p, label in zip(people, labels)
    ]
    return {
        'code': room.code,
        'status': room.status,
        'close_reason': room.close_reason or None,
        'version': room.version,
        'game_type': room.game_type,
        'config': room.config,
        'seats': room.seats,
        'player_count': sum(1 for p in people if p.role == 'player'),
        'ready': rooms.is_ready(room),
        'join_url': join_url(room.code),
        'players': player_list,
        'game': game_snapshot(room),
    }
