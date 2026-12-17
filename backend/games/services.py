"""
Game history and statistics. The frontend runs the game; these functions only check
that a reported result is coherent, store it, and derive figures from what is stored.

Statistics are always derived from the saved games (no counters to keep in sync), so they
are zero for a new account and can never be negative.
"""

from django.core.exceptions import ValidationError
from django.db import transaction
from django.db.models import Exists, OuterRef, Q, Sum
from django.db.models.functions import Coalesce

from games.models import MAX_PLAYERS, GameCategoryResult, GameRecord, GameType, PlayMode

MAX_CATEGORIES = 20
MAX_PARTS_PER_PIECE = 10
# A sanity limit for one category in one game (a long Trivia game stays far below it).
MAX_ANSWERS_PER_CATEGORY = 500


# --- Derived results of one game ---------------------------------------------------------


def questions_answered(game: GameRecord) -> int:
    return sum(c.answered for c in game.categories.all())


def correct_answers(game: GameRecord) -> int:
    return sum(c.correct for c in game.categories.all())


def kit_pieces_completed(game: GameRecord) -> int | None:
    """Trivia: categories with enough correct answers for their piece. Quiz: None."""
    if game.game_type != GameType.TRIVIA:
        return None
    return sum(1 for c in game.categories.all() if c.correct >= game.parts_per_piece)


def won(game: GameRecord) -> bool | None:
    """
    Trivia: the account holder answered their final question right (sent with the game).
    Games saved before the final question: won exactly when every piece of the Kit is
    complete, as they were played. Quiz: None (no winner).
    """
    if game.game_type != GameType.TRIVIA:
        return None
    if game.won is not None:
        return game.won
    return kit_pieces_completed(game) == len(game.categories.all())


# --- Saving a finished game ----------------------------------------------------------------


def validate_game(data: dict) -> None:
    """
    Coherence of a reported finished game (shapes and ranges are checked by the
    serializer). The categories are every category of the game, including those with no
    answers: a Trivia result needs all of them to tell whether the Kit is complete.
    """
    game_type, play_mode = data['game_type'], data['play_mode']
    player_count, parts = data['player_count'], data.get('parts_per_piece')
    categories = data['categories']

    if play_mode == PlayMode.SINGLE_PLAYER and player_count != 1:
        raise ValidationError('A Single Player game has one player.')
    if play_mode == PlayMode.ONE_DEVICE and not 2 <= player_count <= MAX_PLAYERS:
        raise ValidationError(f'A One Device game has 2 to {MAX_PLAYERS} players.')
    if play_mode == PlayMode.MULTI_DEVICE and not 2 <= player_count <= MAX_PLAYERS:
        raise ValidationError(f'A game on several devices has 2 to {MAX_PLAYERS} players.')

    if game_type == GameType.TRIVIA and parts is None:
        raise ValidationError('A Trivia game needs parts_per_piece.')
    if game_type == GameType.QUIZ and parts is not None:
        raise ValidationError('A Quiz game has no parts_per_piece.')

    if not 1 <= len(categories) <= MAX_CATEGORIES:
        raise ValidationError(f'A game has 1 to {MAX_CATEGORIES} categories.')
    ids = [c['category_id'] for c in categories]
    if len(set(ids)) != len(ids):
        raise ValidationError('Each category appears once.')
    for c in categories:
        if c['correct'] > c['answered']:
            raise ValidationError('A category cannot have more correct answers than answers.')
    if sum(c['answered'] for c in categories) == 0:
        raise ValidationError('A finished game has at least one answered question.')

    # A Single Player Trivia game only ends when the Kit is complete.
    if game_type == GameType.TRIVIA and play_mode == PlayMode.SINGLE_PLAYER:
        if any(c['correct'] < parts for c in categories):
            raise ValidationError('A finished Single Player Trivia game has a complete Kit.')

    # Won: Trivia only, and only with the four pieces (then the final question).
    won_value = data.get('won')
    if game_type == GameType.QUIZ and won_value is not None:
        raise ValidationError('A Quiz game has no winner.')
    if won_value and any(c['correct'] < parts for c in categories):
        raise ValidationError('A Trivia game is only won with every Kit piece complete.')


@transaction.atomic
def record_game(user, data: dict) -> tuple[GameRecord, bool]:
    """
    Stores a finished game for its account holder. Returns (game, created): a game sent
    again with the same client_game_id (a retried save) is returned, not duplicated.
    `finished_at` (optional): when it ended (a room's game: the room's own time).
    """
    existing = GameRecord.objects.filter(user=user, client_game_id=data['client_game_id']).first()
    if existing:
        return existing, False
    validate_game(data)
    game = GameRecord.objects.create(
        user=user,
        client_game_id=data['client_game_id'],
        game_type=data['game_type'],
        play_mode=data['play_mode'],
        player_count=data['player_count'],
        difficulty=data['difficulty'],
        parts_per_piece=data.get('parts_per_piece'),
        won=data.get('won'),
        **({'finished_at': data['finished_at']} if data.get('finished_at') else {}),
    )
    GameCategoryResult.objects.bulk_create(
        GameCategoryResult(game=game, category_id=c['category_id'], answered=c['answered'], correct=c['correct'])
        for c in data['categories']
    )
    return game, True


def recent_games(user, limit: int):
    return GameRecord.objects.filter(user=user).prefetch_related('categories')[:limit]


# --- Statistics (derived from the saved games) -------------------------------------------------


def _answers(user, game_type) -> dict:
    totals = GameCategoryResult.objects.filter(game__user=user, game__game_type=game_type).aggregate(
        answered=Coalesce(Sum('answered'), 0), correct=Coalesce(Sum('correct'), 0)
    )
    return {'questions_answered': totals['answered'], 'correct_answers': totals['correct']}


def _breakdown(user, game_type, games) -> dict:
    """
    The same totals, broken down (counts only): games played per play mode (games on
    several devices are recorded by the server when their room ends), and questions
    answered / answered right per category.
    """
    rows = (
        GameCategoryResult.objects.filter(game__user=user, game__game_type=game_type)
        .values('category_id')
        .annotate(answered=Sum('answered'), correct=Sum('correct'))
        .order_by('category_id')
    )
    return {
        'games_by_mode': {
            'single': games.filter(play_mode=PlayMode.SINGLE_PLAYER).count(),
            'one_device': games.filter(play_mode=PlayMode.ONE_DEVICE).count(),
            'multi_device': games.filter(play_mode=PlayMode.MULTI_DEVICE).count(),
        },
        'answered_by_category': {r['category_id']: r['answered'] for r in rows if r['answered']},
        'correct_by_category': {r['category_id']: r['correct'] for r in rows if r['correct']},
    }


def statistics(user) -> dict:
    """Concrete counts only (no percentages): Trivia and Quiz separately, with breakdowns."""
    trivia = GameRecord.objects.filter(user=user, game_type=GameType.TRIVIA)
    incomplete_piece = GameCategoryResult.objects.filter(game=OuterRef('pk'), correct__lt=OuterRef('parts_per_piece'))
    # Won: as sent (the final question); saved before it, the four pieces (see won()).
    won_games = trivia.filter(Q(won=True) | (Q(won__isnull=True) & ~Exists(incomplete_piece)))
    quiz = GameRecord.objects.filter(user=user, game_type=GameType.QUIZ)
    return {
        'trivia': {
            'games_played': trivia.count(),
            'games_won': won_games.count(),
            **_answers(user, GameType.TRIVIA),
            **_breakdown(user, GameType.TRIVIA, trivia),
        },
        'quiz': {
            'games_played': quiz.count(),
            **_answers(user, GameType.QUIZ),
            **_breakdown(user, GameType.QUIZ, quiz),
        },
    }
