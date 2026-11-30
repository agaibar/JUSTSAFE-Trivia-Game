"""
Questions with two, three or four answers (2026-11-26): the content check (play/content.py),
the pure rules of both games, and a room on several devices (selection, answer, snapshot).

Rooms play the small test content (tests/content) with each question cut to two or three
options, in memory only: the content files are not changed.
"""

from unittest import TestCase as PlainTestCase
from unittest.mock import patch

from django.test import TestCase, override_settings

from play import content
from play.rules import quiz_game, trivia_game
from play.serializers import room_snapshot
from play.tests import test_game, test_quiz_room


def raw_question(options, correct='a'):
    return {
        'id': 'q1',
        'categoryId': 'extreme-weather',
        'difficulty': 'basic',
        'prompt': 'Test prompt',
        'options': options,
        'correctOptionId': correct,
        'feedback': {'explanation': 'E', 'takeaway': 'T', 'resilienceConnection': 'R'},
    }


def opts(ids):
    return [{'id': o, 'text': o.upper()} for o in ids]


def cut(question: dict, count: int) -> dict:
    """The question with `count` options: its correct one and the first others, in order."""
    correct = question['correctOptionId']
    others = [o for o in question['options'] if o['id'] != correct][: count - 1]
    kept = {correct, *(o['id'] for o in others)}
    return {**question, 'options': [o for o in question['options'] if o['id'] in kept]}


@override_settings(PLAY_CONTENT_DIR=None)
class ContentSourceTests(TestCase):
    """The frontend's own files: real questions only, in development and in production."""

    def test_the_real_bank_with_or_without_debug(self):
        for debug in (True, False):
            with override_settings(DEBUG=debug):
                questions = content.questions()
            self.assertTrue(questions, debug)
            self.assertFalse(any(q['validationStatus'] == 'mock' for q in questions), debug)
            self.assertEqual(
                {q['categoryId'] for q in questions},
                {'climate-science', 'extreme-weather', 'climate-justice', 'disinformation'},
            )
            self.assertEqual({q['difficulty'] for q in questions}, {'basic', 'challenge'})
            for difficulty in ('basic', 'challenge', 'both'):
                self.assertEqual(len(content.playable_category_ids(difficulty)), 4, difficulty)


class ContentCheckTests(PlainTestCase):
    def test_two_three_or_four_options_are_valid(self):
        for ids in ('ab', 'abc', 'abcd'):
            self.assertEqual(content._question_errors(raw_question(opts(ids))), [], ids)

    def test_a_true_false_question_is_valid(self):
        options = [{'id': 'true', 'text': 'True'}, {'id': 'false', 'text': 'False'}]
        self.assertEqual(content._question_errors(raw_question(options, correct='false')), [])

    def test_fewer_than_two_or_more_than_four_options_are_refused(self):
        for options in ([], opts('a'), opts('abcde'), 'ab', None):
            self.assertEqual(
                content._question_errors(raw_question(options)),
                ['q1: needs between 2 and 4 options'],
                options,
            )

    def test_malformed_options_are_refused(self):
        for options in (
            [{'id': 'a', 'text': 'A'}, 'b'],
            [{'id': 'a', 'text': 'A'}, {'id': 'b'}],
            [{'id': 'a', 'text': 'A'}, {'id': 'b', 'text': ' '}],
            [{'id': 'a', 'text': 'A'}, {'id': 2, 'text': 'B'}],
        ):
            self.assertEqual(content._question_errors(raw_question(options)), ['q1: every option needs an id and a text'])

    def test_duplicate_option_ids_are_refused(self):
        options = [{'id': 'a', 'text': 'A'}, {'id': 'a', 'text': 'B'}]
        self.assertEqual(content._question_errors(raw_question(options)), ['q1: option ids must be unique'])

    def test_the_resilience_connection_is_optional_but_never_empty(self):
        # The question bank brings an explanation only (2026-11-30).
        question = raw_question(opts('abcd'))
        question['feedback'] = {'explanation': 'E', 'takeaway': 'T'}
        self.assertEqual(content._question_errors(question), [])
        question['feedback']['resilienceConnection'] = ' '
        self.assertEqual(content._question_errors(question), ['q1: feedback incomplete'])

    def test_the_explanation_and_the_key_message_are_required(self):
        for feedback in ({'takeaway': 'T'}, {'explanation': 'E'}, {'explanation': 'E', 'takeaway': ''}):
            question = raw_question(opts('ab'))
            question['feedback'] = feedback
            self.assertEqual(content._question_errors(question), ['q1: feedback incomplete'], feedback)

    def test_the_correct_option_must_be_one_of_two(self):
        self.assertEqual(
            content._question_errors(raw_question(opts('ab'), correct='c')),
            ['q1: the correct option is not among the options'],
        )


TWO = [
    {'id': 'cs1', 'categoryId': 'climate-science', 'difficulty': 'basic', 'options': opts('ab'), 'correctOptionId': 'b'},
    {'id': 'ew1', 'categoryId': 'extreme-weather', 'difficulty': 'basic', 'options': opts('abc'), 'correctOptionId': 'c'},
]


def fixed(*numbers):
    values = iter(numbers)
    return lambda: next(values)


class RulesTests(PlainTestCase):
    def test_trivia_judges_a_two_option_question_and_ignores_an_option_it_does_not_have(self):
        state = trivia_game.new_session([{'id': '1', 'name': 'Host'}], ['climate-science', 'extreme-weather'], 'basic', 1)
        state = trivia_game.transition(state, {'type': 'ROLL'}, TWO, fixed(0.0))
        state = trivia_game.transition(state, {'type': 'CONTINUE'}, TWO, fixed(0.0))
        self.assertEqual(state['turn']['questionId'], 'cs1')
        self.assertIs(trivia_game.transition(state, {'type': 'ANSWER', 'optionId': 'c'}, TWO, fixed()), state)
        right = trivia_game.transition(state, {'type': 'ANSWER', 'optionId': 'b'}, TWO, fixed())
        self.assertEqual((right['phase'], right['answers'][-1]['isCorrect']), ('feedback', True))
        wrong = trivia_game.transition(state, {'type': 'ANSWER', 'optionId': 'a'}, TWO, fixed())
        self.assertEqual((wrong['phase'], wrong['answers'][-1]['isCorrect']), ('feedback', False))

    def test_the_quiz_judges_two_and_three_option_questions_and_waits_for_next(self):
        config = {
            'players': [{'id': '1', 'name': 'Host'}],
            'questionsPerPlayer': 2,
            'categoryIds': ['climate-science', 'extreme-weather'],
            'difficulty': 'basic',
        }
        state = quiz_game.new_session(config, TWO, lambda: 0.0)
        for _ in range(2):
            question = next(q for q in TWO if q['id'] == quiz_game.current_question_id(state))
            self.assertIs(quiz_game.transition(state, {'type': 'ANSWER', 'optionId': 'd'}, TWO), state)
            state = quiz_game.transition(state, {'type': 'ANSWER', 'optionId': question['correctOptionId']}, TWO)
            self.assertEqual((state['phase'], state['answers'][-1]['isCorrect']), ('feedback', True))
            state = quiz_game.transition(state, {'type': 'CONTINUE'}, TWO)
        self.assertEqual(state['phase'], 'completed')


class CutContentMixin:
    """The test content with every question cut to `count` options, for this test only."""

    count = 2

    def setUp(self):
        super().setUp()
        bank = [cut(q, self.count) for q in content.questions()]
        patcher = patch.object(content, 'questions', return_value=bank)
        patcher.start()
        self.addCleanup(patcher.stop)


@override_settings(PLAY_CONTENT_DIR=str(test_game.CONTENT))
class TriviaRoomTwoOptionsTests(CutContentMixin, TestCase):
    def test_every_device_sees_the_two_options_follows_the_selection_and_the_server_judges(self):
        room, ids, _ = test_game.game_room()
        test_game.to_question(room, ids['Host'])
        game = room_snapshot(room)['game']
        options = [o['id'] for o in game['question']['options']]
        self.assertEqual(len(options), 2)
        self.assertNotIn('correctOptionId', game['question'])
        test_game.send(room, ids['Host'], 'SELECT_OPTION', option_id=options[1])
        self.assertEqual(room_snapshot(room)['game']['selected_option_id'], options[1])
        missing = next(o for o in 'abcd' if o not in options)
        test_game.refused(self, 'invalid_option', test_game.send, room, ids['Host'], 'SELECT_OPTION', option_id=missing)
        test_game.refused(self, 'invalid_option', test_game.send, room, ids['Host'], 'ANSWER', option_id=missing)
        test_game.send(room, ids['Host'], 'ANSWER', option_id=test_game.correct_option(room))
        game = room_snapshot(room)['game']
        self.assertEqual(game['phase'], 'feedback')
        self.assertEqual(len(game['question']['options']), 2)
        # The learning state waits for Continue: nothing moves on by itself.
        self.assertEqual(room.state['phase'], 'feedback')


@override_settings(PLAY_CONTENT_DIR=str(test_quiz_room.CONTENT))
class QuizRoomThreeOptionsTests(CutContentMixin, TestCase):
    count = 3

    def test_every_device_sees_the_three_options_and_a_wrong_answer_is_judged_wrong(self):
        room, ids = test_quiz_room.quiz_room()
        game = room_snapshot(room)['game']
        self.assertEqual(len(game['question']['options']), 3)
        player = test_quiz_room.active(room)
        wrong = test_quiz_room.wrong(room)
        test_quiz_room.send(room, player, 'SELECT_OPTION', option_id=wrong)
        self.assertEqual(room_snapshot(room)['game']['selected_option_id'], wrong)
        test_quiz_room.send(room, player, 'ANSWER', option_id=wrong)
        game = room_snapshot(room)['game']
        self.assertEqual(game['phase'], 'feedback')
        self.assertFalse(room.state['answers'][-1]['isCorrect'])
        self.assertIsNone(game['selected_option_id'])
