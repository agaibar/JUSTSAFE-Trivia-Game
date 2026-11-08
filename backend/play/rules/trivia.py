"""
Trivia rules shared with the TypeScript engine (src/core/trivia): the die, the turn rule
and the Resilience Kit. Pure functions; the caller supplies the random number.
"""

from dataclasses import dataclass
from math import floor

CHOOSE_FACES = 2


def die_faces(category_ids: list[str]) -> list[dict]:
    """One face per category, in order, then two "choose" faces (TS: dieFaces)."""
    return [{'kind': 'category', 'categoryId': c} for c in category_ids] + [
        {'kind': 'choose'} for _ in range(CHOOSE_FACES)
    ]


def final_die_faces(category_ids: list[str]) -> list[dict]:
    """The final die, rolled with the four Kit pieces: one face per category, no "choose" (TS: finalDieFaces)."""
    return [{'kind': 'category', 'categoryId': c} for c in category_ids]


def roll_die(faces: list[dict], random: float) -> dict:
    """The face for a random number in [0, 1): every face equally likely (TS: rollDie)."""
    if not 0 <= random < 1:
        raise ValueError('random must be in [0, 1)')
    return faces[floor(random * len(faces))]


def next_player_index(current: int, player_count: int, last_answer_correct: bool) -> int:
    """A correct answer keeps the turn; a wrong one passes it on (TS: nextPlayerIndex)."""
    return current if last_answer_correct else (current + 1) % player_count


@dataclass(frozen=True)
class Answer:
    player_id: str
    category_id: str
    is_correct: bool


def kit(category_ids: list[str], parts_per_piece: int, answers: list[Answer], player_id: str) -> list[dict]:
    """
    One piece per category (in order): correct answers of this player add parts up to
    `parts_per_piece`; wrong answers never remove any (TS: triviaKit).
    """
    pieces = []
    for category_id in category_ids:
        correct = sum(1 for a in answers if a.player_id == player_id and a.category_id == category_id and a.is_correct)
        parts = min(correct, parts_per_piece)
        state = 'locked' if parts == 0 else 'complete' if parts >= parts_per_piece else 'in-progress'
        pieces.append({'categoryId': category_id, 'parts': parts, 'state': state})
    return pieces


def is_kit_complete(category_ids: list[str], parts_per_piece: int, answers: list[Answer], player_id: str) -> bool:
    """Every piece complete: the final question comes next (TS: isKitComplete)."""
    return all(p['state'] == 'complete' for p in kit(category_ids, parts_per_piece, answers, player_id))
