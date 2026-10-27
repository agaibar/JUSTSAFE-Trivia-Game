"""Test helpers for rooms: a fixed clock and room set-ups."""

from datetime import datetime, timedelta, timezone

from django.contrib.auth import get_user_model

from play import rooms
from play.models import Presence

T0 = datetime(2026, 10, 27, 12, 0, tzinfo=timezone.utc)


def at(seconds: float) -> datetime:
    return T0 + timedelta(seconds=seconds)


def trivia_config(seats=2, **extra):
    return {
        'game_type': 'trivia',
        'seats': seats,
        'difficulty': 'basic',
        'time_per_question': None,
        'next_question': 'manual',
        'facilitated': False,
        'parts_per_piece': 2,
        **extra,
    }


def quiz_config(seats=2, **extra):
    return {
        'game_type': 'quiz',
        'seats': seats,
        'difficulty': 'both',
        'time_per_question': 30,
        'next_question': 'manual',
        'facilitated': False,
        'questions_per_player': 5,
        'category_ids': ['climate-science'],
        **extra,
    }


def user(email='ana@example.org'):
    return get_user_model().objects.create_user(email=email, password='a-long-test-passphrase')


def connect(room, token, channel, now=T0):
    """The device's socket identifies (as the consumer does)."""
    change, me = rooms.identify(room.code, token, channel, now)
    return me


def lobby(seats=2, names=('Host', 'Ana'), connected=True, now=T0):
    """A room with these players joined (the first is the host), each socket connected."""
    room, host, token = rooms.create_room(trivia_config(seats), names[0], None, now)
    tokens = [token]
    if connected:
        connect(room, token, 'chan-0', now)
    for i, name in enumerate(names[1:], start=1):
        _, _, token = rooms.join_room(room.code, name, None, None, now)
        tokens.append(token)
        if connected:
            connect(room, token, f'chan-{i}', now)
    room.refresh_from_db()
    return room, tokens


def presence_of(room):
    return {p.display_name: p.presence for p in room.participants.all()}


__all__ = ['T0', 'at', 'trivia_config', 'quiz_config', 'user', 'connect', 'lobby', 'presence_of', 'Presence']
