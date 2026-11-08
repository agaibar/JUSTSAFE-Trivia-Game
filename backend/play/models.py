"""
Multiplayer rooms (MULTIPLAYER_TECHNICAL_DESIGN.md §3, §4, §14.2). The database is the
source of truth: every authoritative change bumps `Room.version`; open sockets and timers
hold nothing that cannot be rebuilt from these rows.

C1: Room, Participant, Connection — the lobby, joining and presence.
C2: the Trivia game state in `Room.state`, its one pending timer (`deadline_*`), and the
history of questions asked and answers given (RoomQuestion, RoomAnswer).
"""

from django.conf import settings
from django.db import models
from django.db.models import Q
from django.utils import timezone

MIN_SEATS = 2
MAX_SEATS = 4
NAME_MAX_LENGTH = 20
CODE_LENGTH = 6


class RoomStatus(models.TextChoices):
    LOBBY = 'lobby', 'Lobby'
    PLAYING = 'playing', 'Playing'
    FINISHED = 'finished', 'Finished'
    CLOSED = 'closed', 'Closed'


class CloseReason(models.TextChoices):
    HOST_LEFT = 'host_left', 'The host left'
    HOST_GONE = 'host_gone', 'The host lost the connection'
    EXPIRED = 'expired', 'Nobody joined'


class DeadlineKind(models.TextChoices):
    QUESTION = 'question', 'Time to answer'
    # After an answer's learning state the game goes on by itself (PO, 2026-11-08).
    FEEDBACK = 'feedback', 'Automatic continue'


class Room(models.Model):
    # Short and unambiguous (play/rooms.py); unique among all rooms, never reused.
    code = models.CharField(max_length=CODE_LENGTH, unique=True)
    # trivia | quiz (games.GameType values).
    game_type = models.CharField(max_length=10)
    # The validated set-up (play/serializers.py): seats, difficulty, time per question…
    config = models.JSONField()
    status = models.CharField(max_length=10, choices=RoomStatus.choices, default=RoomStatus.LOBBY)
    close_reason = models.CharField(max_length=10, choices=CloseReason.choices, blank=True)
    # The authoritative game session (C2, play/rules/trivia_game.py); empty in the lobby.
    state = models.JSONField(default=dict)
    # The room's one pending game timer (§6): what it is for, and when it runs out. Stored
    # once, never per tick; applied by play/rooms.py `expire`.
    deadline_kind = models.CharField(max_length=10, choices=DeadlineKind.choices, blank=True)
    deadline_at = models.DateTimeField(null=True, blank=True)
    # +1 on every authoritative change: event order for clients, optimistic concurrency.
    version = models.PositiveIntegerField(default=1)
    created_at = models.DateTimeField(default=timezone.now)
    # LOBBY: since when the host has been alone (null while someone else is in the room).
    alone_since = models.DateTimeField(null=True, blank=True)
    started_at = models.DateTimeField(null=True, blank=True)
    finished_at = models.DateTimeField(null=True, blank=True)
    closed_at = models.DateTimeField(null=True, blank=True)

    class Meta:
        constraints = [
            models.CheckConstraint(condition=Q(status__in=RoomStatus.values), name='room_status_valid'),
        ]

    def __str__(self):
        return f'{self.code} ({self.status})'

    @property
    def seats(self) -> int:
        return self.config['seats']


class Role(models.TextChoices):
    PLAYER = 'player', 'Player'
    # Prepared (D7): a non-playing device that controls the flow. No seat; not built yet.
    FACILITATOR = 'facilitator', 'Facilitator'


class Presence(models.TextChoices):
    CONNECTED = 'connected', 'Connected'
    DISCONNECTED = 'disconnected', 'Disconnected'
    # During PLAYING only: not back within 30 s (skipped in the turn order until back).
    INACTIVE = 'inactive', 'Inactive'
    # During PLAYING only: pressed Leave (kept for the history).
    LEFT = 'left', 'Left'


class Participant(models.Model):
    room = models.ForeignKey(Room, on_delete=models.CASCADE, related_name='participants')
    role = models.CharField(max_length=12, choices=Role.choices, default=Role.PLAYER)
    is_host = models.BooleanField(default=False)
    # Turn order 1..N, fixed at the start; null in the lobby and for a facilitator.
    seat = models.PositiveSmallIntegerField(null=True, blank=True)
    # As typed (trimmed). The visible label is derived (play/rules/names.py).
    display_name = models.CharField(max_length=NAME_MAX_LENGTH)
    # Null = guest. An account deleted later leaves the participation without it.
    user = models.ForeignKey(
        settings.AUTH_USER_MODEL, null=True, blank=True, on_delete=models.SET_NULL, related_name='participations'
    )
    # The device credential (given once to the device), stored only as a SHA-256 hash.
    token_hash = models.CharField(max_length=64, unique=True)
    # Starts DISCONNECTED: connected once its socket identifies (§14.2, C1-5).
    presence = models.CharField(max_length=12, choices=Presence.choices, default=Presence.DISCONNECTED)
    disconnected_at = models.DateTimeField(null=True, blank=True)
    # The first time a socket identified as this participant (then connections are
    # reconnections).
    first_connected_at = models.DateTimeField(null=True, blank=True)
    # Back after being away too long during the game (INACTIVE: its turns were skipped),
    # until this player plays again. In every snapshot, so its device says so even if the
    # PLAYER_RECONNECTED event itself was lost (C3).
    back_from_away = models.BooleanField(default=False)
    joined_at = models.DateTimeField(default=timezone.now)

    class Meta:
        ordering = ['joined_at', 'id']
        constraints = [
            # One participant per account in a room: joining again resumes it.
            models.UniqueConstraint(
                fields=['room', 'user'], condition=Q(user__isnull=False), name='one_participant_per_account'
            ),
            models.UniqueConstraint(fields=['room', 'seat'], condition=Q(seat__isnull=False), name='seat_taken_once'),
            models.UniqueConstraint(fields=['room'], condition=Q(is_host=True), name='one_host_per_room'),
        ]

    def __str__(self):
        return f'{self.display_name} in {self.room.code}'


class Connection(models.Model):
    """One open socket of a participant (a participant may have several, e.g. two tabs)."""

    participant = models.ForeignKey(Participant, on_delete=models.CASCADE, related_name='connections')
    channel_name = models.CharField(max_length=200, unique=True)
    connected_at = models.DateTimeField(default=timezone.now)
    # Updated by the heartbeat; unseen for 60 s = stale (a crashed process or lost phone).
    last_seen = models.DateTimeField(default=timezone.now)

    def __str__(self):
        return f'{self.participant} via {self.channel_name}'


class Outcome(models.TextChoices):
    ANSWERED = 'answered', 'Answered'
    TIMED_OUT = 'timed_out', 'Ran out of time'
    # The player was away (or left) before answering: nothing was revealed.
    SKIPPED = 'skipped', 'Skipped'


class RoomQuestion(models.Model):
    """One question asked in a room's game (history; `Room.state` drives the game)."""

    room = models.ForeignKey(Room, on_delete=models.CASCADE, related_name='questions')
    # 1, 2, 3… in the order asked.
    position = models.PositiveIntegerField()
    # Content ids (the question bank is content, not database rows).
    question_id = models.CharField(max_length=60)
    category_id = models.CharField(max_length=40)
    # Trivia: the player whose turn it is. Null = asked to everyone (the future Quiz).
    asked_to = models.ForeignKey(
        Participant, null=True, blank=True, on_delete=models.SET_NULL, related_name='questions_asked'
    )
    started_at = models.DateTimeField()
    # Null = no time limit.
    deadline = models.DateTimeField(null=True, blank=True)
    completed_at = models.DateTimeField(null=True, blank=True)
    # Blank while the question is open.
    outcome = models.CharField(max_length=10, choices=Outcome.choices, blank=True)

    class Meta:
        ordering = ['position']
        constraints = [models.UniqueConstraint(fields=['room', 'position'], name='question_position_once')]

    def __str__(self):
        return f'{self.room.code} #{self.position}: {self.question_id}'


class RoomAnswer(models.Model):
    """A participant's answer to a room question, judged by the server."""

    room_question = models.ForeignKey(RoomQuestion, on_delete=models.CASCADE, related_name='answers')
    participant = models.ForeignKey(Participant, on_delete=models.CASCADE, related_name='answers')
    # Null = ran out of time.
    selected_option_id = models.CharField(max_length=20, null=True, blank=True)
    is_correct = models.BooleanField()
    answered_at = models.DateTimeField()

    class Meta:
        constraints = [
            models.UniqueConstraint(fields=['room_question', 'participant'], name='one_answer_per_question'),
        ]

    def __str__(self):
        return f'{self.participant} → {self.selected_option_id}'
