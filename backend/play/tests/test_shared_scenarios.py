"""
The shared rule scenarios (shared/rule-scenarios, repository root): the Python rules must
answer every case exactly as the TypeScript rules do (justsafe-trivia-app/src/core).
"""

import json
from pathlib import Path
from unittest import TestCase

from django.conf import settings

from play.rules import quiz_game, trivia, trivia_game
from play.rules.trivia import Answer

SCENARIOS = Path(settings.BASE_DIR).parent / 'shared' / 'rule-scenarios'


def kit_case(data):
    answers = [Answer(a['playerId'], a['categoryId'], a['isCorrect']) for a in data['answers']]
    args = (data['categoryIds'], data['partsPerPiece'], answers, data['playerId'])
    return {'pieces': trivia.kit(*args), 'complete': trivia.is_kit_complete(*args)}


def game_case(data):
    """A game from its start through these actions, each with its scripted random numbers."""
    state = trivia_game.new_session(data['players'], data['categoryIds'], data['difficulty'], data['partsPerPiece'])
    for step in data['steps']:
        if step['action']['type'] == 'TIMEOUT':
            # The server applies it from its deadline (rooms.expire), not as a command.
            state = trivia_game.timeout(state)
            continue
        randoms = iter(step['randoms'])
        state = trivia_game.transition(state, step['action'], data['questions'], lambda: next(randoms))
    return state


# Each rule name → the Python implementation (inputs keep the scenarios' camelCase keys).
RULES = {
    'die_faces': lambda data: trivia.die_faces(data['categoryIds']),
    'final_die_faces': lambda data: trivia.final_die_faces(data['categoryIds']),
    'roll_die': lambda data: trivia.roll_die(trivia.die_faces(data['categoryIds']), data['random']),
    'next_player': lambda data: trivia.next_player_index(data['current'], data['playerCount'], data['lastAnswerCorrect']),
    'kit': kit_case,
    'game': game_case,
}


def scenario_files(game):
    files = [json.loads(path.read_text(encoding='utf-8')) for path in sorted(SCENARIOS.glob('*.json'))]
    return [f for f in files if f['game'] == game]


class SharedTriviaScenarioTests(TestCase):
    def test_finds_the_trivia_scenarios(self):
        files = scenario_files('trivia')
        self.assertTrue(files)
        self.assertTrue(all(f['format'] == 1 for f in files))

    def test_python_rules_answer_every_case_like_typescript(self):
        for file in scenario_files('trivia'):
            for case in file['cases']:
                with self.subTest(case['name']):
                    self.assertIn(case['rule'], RULES, f'unknown rule "{case["rule"]}"')
                    self.assertEqual(RULES[case['rule']](case['input']), case['expected'])

    def test_rules_are_pure_python(self):
        # No Django (or any I/O library) in the rules: they must run anywhere.
        source = (Path(trivia.__file__)).read_text(encoding='utf-8')
        for forbidden in ('django', 'import random', 'datetime', 'requests', 'channels'):
            self.assertNotIn(forbidden, source)
        with self.assertRaises(ValueError):
            trivia.roll_die(trivia.die_faces(['a']), 1.0)


# --- The Quiz (C5) ------------------------------------------------------------------------


def _scripted(randoms):
    numbers = iter(randoms)
    return lambda: next(numbers)


def quiz_turn_case(data):
    state = {
        'config': data['config'],
        'questionIdsByPlayer': data['questionIdsByPlayer'],
        'turnIndex': data['turnIndex'],
        'phase': 'question',
        'answers': [],
    }
    return {
        'playerId': quiz_game.current_player_id(state),
        'questionNumber': quiz_game.question_number(state),
        'questionId': quiz_game.current_question_id(state),
        'lastTurn': quiz_game.is_last_turn(state),
        'turnOrder': quiz_game.turn_order(state),
    }


def quiz_game_case(data):
    """A Quiz from its start (its questions planned with these numbers) through these actions."""
    state = quiz_game.new_session(data['config'], data['questions'], _scripted(data['randoms']))
    for action in data['actions']:
        state = quiz_game.transition(state, action, data['questions'])
    return state


QUIZ_RULES = {
    'shuffle': lambda data: quiz_game.shuffle(data['items'], _scripted(data['randoms'])),
    'plan_questions': lambda data: quiz_game.plan_questions(data['questions'], data['config'], _scripted(data['randoms'])),
    'current_turn': quiz_turn_case,
    'game': quiz_game_case,
}


class SharedQuizScenarioTests(TestCase):
    def test_finds_the_quiz_scenarios(self):
        files = scenario_files('quiz')
        self.assertTrue(files)
        self.assertTrue(all(f['format'] == 1 for f in files))

    def test_python_rules_answer_every_case_like_typescript(self):
        for file in scenario_files('quiz'):
            for case in file['cases']:
                with self.subTest(case['name']):
                    self.assertIn(case['rule'], QUIZ_RULES, f'unknown rule "{case["rule"]}"')
                    self.assertEqual(QUIZ_RULES[case['rule']](case['input']), case['expected'])

    def test_rules_are_pure_python(self):
        source = (Path(quiz_game.__file__)).read_text(encoding='utf-8')
        for forbidden in ('django', 'import random', 'datetime', 'requests', 'channels'):
            self.assertNotIn(forbidden, source)
