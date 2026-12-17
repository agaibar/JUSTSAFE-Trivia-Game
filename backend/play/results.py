"""
A room's finished game in its players' accounts (2026-12-15): the server is the authority
for a game on several devices, so it records each player's result itself, as a saved game
of the account (games.GameRecord, play mode multi_device) — the same history and statistics
as a game played on one device.

Who gets it: every seated player with an account who answered at least one question (a
question that ran out of time counts, as on one device). Never the facilitator (no seat, never
plays), never a guest (no account). Each player gets their own answers only.

Recorded once: the game's id comes from the room (the same for each of its players), and an
account keeps a game id once (games: game_saved_once), so a finish applied twice, or retried,
never counts twice.
"""

import logging
import uuid

from django.core.exceptions import ValidationError
from django.db import IntegrityError, transaction

from games import services as games
from games.models import GameType, PlayMode
from play.models import Role, Room, RoomAnswer

logger = logging.getLogger(__name__)

# The namespace of the saved games' ids derived from rooms (fixed: never change it, or a
# finish applied again would be counted twice).
ROOM_GAMES = uuid.UUID('5d0a3a52-8f5b-4c63-9d0e-4a2f8f6b1c11')


def room_game_id(room: Room) -> uuid.UUID:
    return uuid.uuid5(ROOM_GAMES, f'room:{room.pk}')


def player_results(room: Room) -> list[tuple]:
    """(participant, data for games.record_game) for each player who gets this game."""
    state = room.state or {}
    config = state.get('config') or {}
    category_ids = config.get('categoryIds') or []
    seated = [p for p in room.participants.all() if p.role == Role.PLAYER and p.seat is not None and p.user_id]
    if not seated or not category_ids:
        return []
    player_count = len([p for p in room.participants.all() if p.role == Role.PLAYER and p.seat is not None])
    trivia = room.game_type == GameType.TRIVIA
    winner = state.get('winnerId')
    results = []
    for participant in seated:
        answers = list(
            RoomAnswer.objects.filter(room_question__room=room, participant=participant).select_related('room_question')
        )
        if not answers:
            continue
        categories = []
        for category_id in category_ids:
            own = [a for a in answers if a.room_question.category_id == category_id]
            categories.append(
                {'category_id': category_id, 'answered': len(own), 'correct': sum(1 for a in own if a.is_correct)}
            )
        results.append(
            (
                participant,
                {
                    'client_game_id': room_game_id(room),
                    'game_type': GameType.TRIVIA if trivia else GameType.QUIZ,
                    'play_mode': PlayMode.MULTI_DEVICE,
                    'player_count': player_count,
                    'difficulty': room.config['difficulty'],
                    'parts_per_piece': config.get('partsPerPiece') if trivia else None,
                    'won': (winner is not None and winner == str(participant.pk)) if trivia else None,
                    'categories': categories,
                    'finished_at': room.finished_at,
                },
            )
        )
    return results


def record_room_results(room: Room) -> None:
    """
    The finished room's game in each of its players' accounts. Never stops the room's own
    change: a result that cannot be stored is logged and left out (each in its own
    savepoint, so the room's transaction goes on).
    """
    for participant, data in player_results(room):
        try:
            with transaction.atomic():
                games.record_game(participant.user, data)
        except (ValidationError, IntegrityError):
            logger.exception('Room %s: the result of participant %s was not recorded.', room.code, participant.pk)
