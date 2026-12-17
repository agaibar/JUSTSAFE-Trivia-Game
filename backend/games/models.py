"""
Saved games: the meaningful result of a finished game, for its account holder.

The frontend runs the game (rules, content, players); the backend keeps what is needed
for history and statistics, nothing more:
- GameRecord: what was played (type, mode, how many players, difficulty) and when;
- GameCategoryResult: per category, how many questions the account holder answered and
  how many were correct.

Not stored, on purpose: question texts, individual answers, interface events, the names
of the other players on a One Device game (people without an account), and anything
derivable — totals, Kit pieces and whether a Trivia game was won are computed from the
category results (games/services.py). Only finished games are saved.

Deleting the user deletes their games and category results (CASCADE).
"""

import uuid

from django.conf import settings
from django.db import models
from django.db.models import F, Q
from django.utils import timezone

MAX_PLAYERS = 4


class GameType(models.TextChoices):
    TRIVIA = 'trivia', 'Trivia'
    QUIZ = 'quiz', 'Quiz'


class PlayMode(models.TextChoices):
    SINGLE_PLAYER = 'single', 'Single Player'
    ONE_DEVICE = 'one_device', 'One Device'
    # Several devices (a room): recorded by the server when the room's game ends, for each
    # player with an account who answered (play/results.py), never sent by a device.
    MULTI_DEVICE = 'multi_device', 'Multiple devices'


# The set-up's difficulty (frontend QuizDifficulty).
class Difficulty(models.TextChoices):
    BASIC = 'basic', 'Basic'
    CHALLENGE = 'challenge', 'Challenge'
    BOTH = 'both', 'Basic + Challenge'


class GameRecord(models.Model):
    user = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name='games')
    # Chosen by the frontend for each game, so a save that is retried after a network
    # failure is stored once.
    client_game_id = models.UUIDField(default=uuid.uuid4)
    game_type = models.CharField(max_length=10, choices=GameType.choices)
    play_mode = models.CharField(max_length=12, choices=PlayMode.choices)
    # Players at the table (One Device, several devices: 2–4). Only the account holder's
    # result is stored.
    player_count = models.PositiveSmallIntegerField()
    difficulty = models.CharField(max_length=10, choices=Difficulty.choices)
    # Trivia: correct answers that complete one Kit piece. Quiz: none.
    parts_per_piece = models.PositiveSmallIntegerField(null=True, blank=True)
    # Trivia since the final question (2026-11-08): the account holder answered their final
    # question right. Null: a Quiz, or a Trivia game saved before the final question (then
    # won with the four pieces: services.won).
    won = models.BooleanField(null=True, blank=True)
    finished_at = models.DateTimeField(default=timezone.now)

    class Meta:
        ordering = ['-finished_at', '-id']
        constraints = [
            models.UniqueConstraint(fields=['user', 'client_game_id'], name='game_saved_once'),
            models.CheckConstraint(
                condition=(Q(play_mode=PlayMode.SINGLE_PLAYER) & Q(player_count=1))
                | (
                    Q(play_mode__in=[PlayMode.ONE_DEVICE, PlayMode.MULTI_DEVICE])
                    & Q(player_count__gte=2)
                    & Q(player_count__lte=MAX_PLAYERS)
                ),
                name='game_player_count_matches_mode',
            ),
            models.CheckConstraint(
                # isnull=False: in SQL a NULL comparison is "unknown", which a CHECK accepts.
                condition=(Q(game_type=GameType.TRIVIA) & Q(parts_per_piece__isnull=False) & Q(parts_per_piece__gte=1))
                | (Q(game_type=GameType.QUIZ) & Q(parts_per_piece__isnull=True)),
                name='game_parts_per_piece_only_for_trivia',
            ),
            models.CheckConstraint(condition=Q(game_type__in=GameType.values), name='game_type_valid'),
            models.CheckConstraint(condition=Q(play_mode__in=PlayMode.values), name='game_play_mode_valid'),
            models.CheckConstraint(condition=Q(difficulty__in=Difficulty.values), name='game_difficulty_valid'),
        ]

    def __str__(self):
        return f'{self.get_game_type_display()} · {self.finished_at:%Y-%m-%d}'


class GameCategoryResult(models.Model):
    game = models.ForeignKey(GameRecord, on_delete=models.CASCADE, related_name='categories')
    # The content's category id (e.g. "climate-science"). Categories are defined by the
    # frontend content, not duplicated here.
    category_id = models.SlugField(max_length=40)
    # Never negative (positive integer columns) and never more correct than answered.
    answered = models.PositiveSmallIntegerField()
    correct = models.PositiveSmallIntegerField()

    class Meta:
        ordering = ['id']
        constraints = [
            models.UniqueConstraint(fields=['game', 'category_id'], name='category_once_per_game'),
            models.CheckConstraint(condition=Q(correct__lte=F('answered')), name='correct_not_above_answered'),
            models.CheckConstraint(condition=Q(answered__gte=0) & Q(correct__gte=0), name='counts_not_negative'),
        ]

    def __str__(self):
        return f'{self.category_id}: {self.correct}/{self.answered}'
