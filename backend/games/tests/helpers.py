import uuid

CATEGORIES = ['climate-science', 'extreme-weather', 'climate-justice', 'disinformation']


def categories(*counts):
    """counts: (answered, correct) per category, in CATEGORIES order."""
    return [{'category_id': c, 'answered': a, 'correct': k} for c, (a, k) in zip(CATEGORIES, counts)]


def trivia_game(*, play_mode='single', player_count=1, counts=None, parts_per_piece=2, **extra):
    """A finished Trivia game; by default a Single Player game with a complete Kit."""
    return {
        'client_game_id': str(uuid.uuid4()),
        'game_type': 'trivia',
        'play_mode': play_mode,
        'player_count': player_count,
        'difficulty': 'basic',
        'parts_per_piece': parts_per_piece,
        'categories': categories(*(counts or [(3, 2), (2, 2), (4, 2), (2, 2)])),
        **extra,
    }


def quiz_game(*, play_mode='single', player_count=1, counts=None, **extra):
    """A finished Quiz game: 5 questions in two categories by default."""
    return {
        'client_game_id': str(uuid.uuid4()),
        'game_type': 'quiz',
        'play_mode': play_mode,
        'player_count': player_count,
        'difficulty': 'both',
        'categories': categories(*(counts or [(3, 2), (2, 1)])),
        **extra,
    }
