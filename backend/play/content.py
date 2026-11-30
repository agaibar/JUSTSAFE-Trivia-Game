"""
The server's question content (MULTIPLAYER_TECHNICAL_DESIGN.md §2): the same JSON files the
frontend bundles, so there is one source. Like the frontend (contentService.ts), it plays
the real questions (src/content), in development and in production alike (2026-11-30: the
artificial practice questions were removed).

`PLAY_CONTENT_DIR` (settings) replaces both with one directory holding `categories.json`
and `questions/*.json` (tests, or a deployment's own copy).
"""

import json
from functools import lru_cache
from pathlib import Path

from django.conf import settings

# Two, three or four answers, as the frontend (src/types/question.ts).
MIN_OPTIONS = 2
MAX_OPTIONS = 4
FEEDBACK_KEYS = ('explanation', 'takeaway')
# Optional (the question bank brings an explanation only), never empty when given.
OPTIONAL_FEEDBACK_KEYS = ('resilienceConnection',)


class ContentError(Exception):
    pass


def _paths() -> tuple[Path, Path]:
    """(categories.json, the questions directory) in use."""
    override = getattr(settings, 'PLAY_CONTENT_DIR', None)
    if override:
        root = Path(override)
        return root / 'categories.json', root / 'questions'
    src = Path(settings.BASE_DIR).parent / 'justsafe-trivia-app' / 'src'
    return src / 'content' / 'categories.json', src / 'content' / 'questions'


def _question_errors(q) -> list[str]:
    if not isinstance(q, dict) or not isinstance(q.get('id'), str):
        return ['a question without an id']
    errors = []
    for key in ('categoryId', 'difficulty', 'prompt', 'correctOptionId'):
        if not isinstance(q.get(key), str):
            errors.append(f'{q["id"]}: {key} missing')
    options = q.get('options')
    if not isinstance(options, list) or not MIN_OPTIONS <= len(options) <= MAX_OPTIONS:
        errors.append(f'{q["id"]}: needs between {MIN_OPTIONS} and {MAX_OPTIONS} options')
    else:
        well_formed = all(
            isinstance(o, dict) and all(isinstance(o.get(k), str) and o[k].strip() for k in ('id', 'text'))
            for o in options
        )
        ids = [o.get('id') for o in options if isinstance(o, dict)]
        if not well_formed:
            errors.append(f'{q["id"]}: every option needs an id and a text')
        elif len(set(ids)) != len(ids):
            errors.append(f'{q["id"]}: option ids must be unique')
        elif q.get('correctOptionId') not in ids:
            errors.append(f'{q["id"]}: the correct option is not among the options')
    feedback = q.get('feedback')
    if (
        not isinstance(feedback, dict)
        or any(not isinstance(feedback.get(k), str) or not feedback[k].strip() for k in FEEDBACK_KEYS)
        or any(
            k in feedback and (not isinstance(feedback[k], str) or not feedback[k].strip())
            for k in OPTIONAL_FEEDBACK_KEYS
        )
    ):
        errors.append(f'{q["id"]}: feedback incomplete')
    return errors


@lru_cache(maxsize=4)
def _load(categories_path: Path, questions_dir: Path, stamp: tuple) -> tuple[list[dict], list[dict]]:
    categories = json.loads(categories_path.read_text(encoding='utf-8'))
    questions = []
    for path in sorted(questions_dir.glob('*.json')):
        questions.extend(json.loads(path.read_text(encoding='utf-8')))
    errors = [e for q in questions for e in _question_errors(q)]
    if errors:
        raise ContentError('Invalid question content: ' + '; '.join(errors))
    return categories, questions


def _content() -> tuple[list[dict], list[dict]]:
    categories_path, questions_dir = _paths()
    files = [categories_path, *sorted(questions_dir.glob('*.json'))]
    # Reloaded when a file changes (edited content during development).
    stamp = tuple((str(f), f.stat().st_mtime_ns) for f in files)
    return _load(categories_path, questions_dir, stamp)


def categories() -> list[dict]:
    """Every category, in the order of categories.json (the Kit's order)."""
    return _content()[0]


def questions() -> list[dict]:
    """Every question of the active source (files in name order, then file order)."""
    return _content()[1]


def question(question_id: str | None) -> dict | None:
    return next((q for q in questions() if q['id'] == question_id), None) if question_id else None


def playable_category_ids(difficulty: str) -> list[str]:
    """The categories with at least one question for this difficulty, in Kit order."""
    found = {q['categoryId'] for q in questions() if difficulty == 'both' or q['difficulty'] == difficulty}
    return [c['id'] for c in categories() if c['id'] in found]
