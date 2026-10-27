"""
What the rooms API accepts and what devices receive (MULTIPLAYER_TECHNICAL_DESIGN.md
§14.2). The snapshot is the one picture of a room every device renders from.
"""

from django.conf import settings
from rest_framework import serializers

from games.models import Difficulty, GameType
from play import rooms
from play.models import MAX_SEATS, MIN_SEATS, NAME_MAX_LENGTH, Room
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
    # Seconds per question, or null for no limit (enforced from C3).
    time_per_question = serializers.ChoiceField(choices=TIME_PER_QUESTION, allow_null=True, default=None)
    # Quiz only.
    questions_per_player = serializers.ChoiceField(choices=QUESTIONS_PER_PLAYER, required=False)
    category_ids = serializers.ListField(child=serializers.SlugField(max_length=40), required=False, max_length=20)
    # Trivia only.
    parts_per_piece = serializers.IntegerField(min_value=1, max_value=5, required=False)
    # Prepared (D7): not available until the Facilitator interface exists.
    facilitated = serializers.BooleanField(default=False)

    def validate_facilitated(self, value):
        if value:
            raise serializers.ValidationError('The facilitator mode is not available yet.')
        return value

    def validate(self, data):
        config = {
            'game_type': data['game_type'],
            'seats': data['seats'],
            'difficulty': data['difficulty'],
            'time_per_question': data['time_per_question'],
            # Manual in the MVP; 5 / 10 s countdowns are prepared only (D10).
            'next_question': 'manual',
            'facilitated': False,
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
    }
