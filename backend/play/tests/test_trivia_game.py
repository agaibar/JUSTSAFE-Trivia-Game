"""The server's Trivia game rules (play/rules/trivia_game.py): pure, no database."""

from pathlib import Path
from unittest import TestCase

from play.rules import trivia_game as game

CATEGORIES = ['climate-science', 'extreme-weather']
PLAYERS = [{'id': '1', 'name': 'Host'}, {'id': '2', 'name': 'Ana'}]


def question(qid, category, correct='a', difficulty='basic'):
    options = [{'id': o, 'text': o} for o in 'abcd']
    return {'id': qid, 'categoryId': category, 'difficulty': difficulty, 'options': options, 'correctOptionId': correct}


BANK = [
    question('cs1', 'climate-science'),
    question('cs2', 'climate-science'),
    question('ew1', 'extreme-weather'),
    question('ew-hard', 'extreme-weather', difficulty='challenge'),
]


def fixed(*numbers):
    """A scripted random source: these numbers in order."""
    values = iter(numbers)
    return lambda: next(values)


def session(parts=1):
    return game.new_session(PLAYERS, CATEGORIES, 'basic', parts)


def step(state, action, *randoms):
    return game.transition(state, action, BANK, fixed(*randoms) if randoms else fixed())


def to_question(state, face_random=0.0, draw_random=0.0):
    """Roll (a category face by default), then Continue to its question."""
    state = step(state, {'type': 'ROLL'}, face_random)
    return step(state, {'type': 'CONTINUE'}, draw_random)


class TransitionTests(TestCase):
    def test_a_new_session_waits_for_the_first_player_to_roll(self):
        state = session()
        self.assertEqual((state['phase'], state['playerIndex'], state['turnIndex']), ('roll', 0, 0))
        self.assertNotIn('turn', state)
        self.assertEqual(game.current_player_id(state), '1')

    def test_roll_then_continue_draws_a_question_of_that_category(self):
        state = step(session(), {'type': 'ROLL'}, 0.3)
        self.assertEqual(state['turn'], {'roll': {'kind': 'category', 'categoryId': 'extreme-weather'}})
        state = step(state, {'type': 'CONTINUE'}, 0.9)
        self.assertEqual(state['phase'], 'question')
        # The only basic question of that category (the challenge one is another difficulty).
        self.assertEqual(state['turn']['questionId'], 'ew1')

    def test_a_choose_face_lets_the_player_choose_any_category_of_the_game(self):
        state = step(step(session(), {'type': 'ROLL'}, 0.6), {'type': 'CONTINUE'})
        self.assertEqual(state['phase'], 'choose')
        self.assertIs(step(state, {'type': 'CHOOSE_CATEGORY', 'categoryId': 'disinformation'}), state)
        state = step(state, {'type': 'CHOOSE_CATEGORY', 'categoryId': 'climate-science'}, 0.6)
        self.assertEqual(state['turn']['categoryId'], 'climate-science')
        self.assertEqual(state['turn']['questionId'], 'cs2')

    def test_actions_that_do_not_apply_to_the_phase_are_ignored(self):
        state = session()
        for action in ({'type': 'CONTINUE'}, {'type': 'ANSWER', 'optionId': 'a'}, {'type': 'FLY'}):
            self.assertIs(step(state, action), state)
        rolled = step(state, {'type': 'ROLL'}, 0.0)
        self.assertIs(step(rolled, {'type': 'ROLL'}, 0.5), rolled)
        asked = step(rolled, {'type': 'CONTINUE'}, 0.0)
        self.assertIs(step(asked, {'type': 'ANSWER', 'optionId': 'z'}), asked)

    def test_a_correct_answer_keeps_the_turn_and_a_wrong_one_passes_it(self):
        state = step(to_question(session(parts=2)), {'type': 'ANSWER', 'optionId': 'a'})
        self.assertEqual(state['answers'][-1]['isCorrect'], True)
        state = step(state, {'type': 'CONTINUE'})
        self.assertEqual((state['phase'], state['playerIndex'], state['turnIndex']), ('roll', 0, 1))
        state = step(to_question(state), {'type': 'ANSWER', 'optionId': 'b'})
        self.assertFalse(state['answers'][-1]['isCorrect'])
        state = step(state, {'type': 'CONTINUE'})
        self.assertEqual((state['playerIndex'], state['turnIndex']), (1, 2))

    def test_the_four_pieces_bring_the_final_question_and_only_it_wins(self):
        state = step(to_question(session(parts=1)), {'type': 'ANSWER', 'optionId': 'a'})
        self.assertFalse(game.has_won(state, '1'))
        state = step(step(state, {'type': 'CONTINUE'}), {'type': 'ROLL'}, 0.3)
        state = step(step(state, {'type': 'CONTINUE'}, 0.0), {'type': 'ANSWER', 'optionId': 'a'})
        # The four pieces: not won yet; the next roll is the final die (no Choose face).
        self.assertTrue(game.kit_complete(state, '1'))
        self.assertFalse(game.has_won(state, '1'))
        state = step(step(state, {'type': 'CONTINUE'}), {'type': 'ROLL'}, 0.9)
        self.assertEqual(state['turn'], {'roll': {'kind': 'category', 'categoryId': 'extreme-weather'}, 'final': True})
        # A missed final question: the pieces stay, the turn rule applies.
        missed = step(step(state, {'type': 'CONTINUE'}, 0.0), {'type': 'ANSWER', 'optionId': 'b'})
        self.assertTrue(missed['answers'][-1]['final'])
        self.assertFalse(game.has_won(missed, '1'))
        self.assertEqual(step(missed, {'type': 'CONTINUE'})['phase'], 'roll')
        state = step(step(state, {'type': 'CONTINUE'}, 0.0), {'type': 'ANSWER', 'optionId': 'a'})
        self.assertTrue(game.has_won(state, '1'))
        self.assertEqual(step(state, {'type': 'CONTINUE'})['phase'], 'completed')
        over = game.finish(state, '1')
        self.assertEqual((over['phase'], over['winnerId']), ('completed', '1'))


class DrawTests(TestCase):
    def test_only_the_category_and_difficulty_are_drawn(self):
        self.assertEqual(game.draw_question(BANK, 'challenge', 'extreme-weather', [], fixed(0.0)), 'ew-hard')
        self.assertIsNone(game.draw_question(BANK, 'challenge', 'climate-science', [], fixed(0.0)))
        both = {game.draw_question(BANK, 'both', 'extreme-weather', [], fixed(r)) for r in (0.0, 0.9)}
        self.assertEqual(both, {'ew1', 'ew-hard'})

    def test_the_questions_asked_least_come_first(self):
        self.assertEqual(game.draw_question(BANK, 'basic', 'climate-science', ['cs1'], fixed(0.0)), 'cs2')
        # Every question asked once: all are candidates again.
        self.assertEqual(game.draw_question(BANK, 'basic', 'climate-science', ['cs1', 'cs2'], fixed(0.0)), 'cs1')


class NoRepeatInAGameTests(TestCase):
    """No question is asked twice in a game, to any player, until its category runs out."""

    def test_the_next_player_never_gets_a_question_another_player_was_asked(self):
        state = to_question(session())
        self.assertEqual(state['turn']['questionId'], 'cs1')
        state = step(state, {'type': 'ANSWER', 'optionId': 'b'})  # wrong: the turn passes
        state = step(state, {'type': 'CONTINUE'})
        self.assertEqual(game.current_player_id(state), '2')
        self.assertEqual(to_question(state)['turn']['questionId'], 'cs2')

    def test_four_players_see_every_question_once_before_any_comes_back(self):
        players = [{'id': str(i), 'name': f'P{i}'} for i in range(1, 5)]
        bank = [question(f'cs{i}', 'climate-science') for i in range(1, 9)]
        state = game.new_session(players, ['climate-science'], 'basic', 9)
        asked = []
        for _ in range(8):
            state = game.transition(state, {'type': 'ROLL'}, bank, fixed(0.0))
            state = game.transition(state, {'type': 'CONTINUE'}, bank, fixed(0.5))
            asked.append(state['turn']['questionId'])
            state = game.transition(state, {'type': 'ANSWER', 'optionId': 'b'}, bank, fixed())
            state = game.transition(state, {'type': 'CONTINUE'}, bank, fixed())
        self.assertEqual(sorted(asked), sorted(q['id'] for q in bank))
        self.assertEqual(len({a['playerId'] for a in state['answers']}), 4)

    def test_a_question_shown_to_a_skipped_player_still_counts_as_asked(self):
        state = to_question(session())
        skipped = game.skip(state, [True, True])
        self.assertEqual(skipped['skippedIds'], ['cs1'])
        self.assertEqual(game.asked_in_game(skipped), ['cs1'])
        self.assertEqual(to_question(skipped)['turn']['questionId'], 'cs2')

    def test_a_skip_before_the_question_records_nothing(self):
        state = step(session(), {'type': 'ROLL'}, 0.0)
        self.assertNotIn('skippedIds', game.skip(state, [True, True]))


class TimeoutAndSkipTests(TestCase):
    def test_running_out_of_time_is_a_wrong_answer_with_no_option(self):
        state = game.timeout(to_question(session()))
        self.assertEqual(state['phase'], 'feedback')
        self.assertEqual(
            state['answers'][-1],
            {
                'playerId': '1',
                'questionId': 'cs1',
                'categoryId': 'climate-science',
                'selectedOptionId': None,
                'isCorrect': False,
                'timedOut': True,
            },
        )
        # Continue passes the turn, as after any wrong answer.
        self.assertEqual(step(state, {'type': 'CONTINUE'})['playerIndex'], 1)

    def test_running_out_of_time_with_a_selection_answers_with_it(self):
        state = to_question(session())
        state = {**state, 'turn': {**state['turn'], 'selectedOptionId': 'a'}}
        answered = game.timeout(state, BANK)
        self.assertEqual(answered, step(state, {'type': 'ANSWER', 'optionId': 'a'}))
        self.assertTrue(answered['answers'][-1]['isCorrect'])

    def test_a_selection_that_is_not_an_option_is_still_a_timeout(self):
        state = to_question(session())
        state = {**state, 'turn': {**state['turn'], 'selectedOptionId': 'z'}}
        self.assertTrue(game.timeout(state, BANK)['answers'][-1]['timedOut'])

    def test_timeout_outside_a_question_changes_nothing(self):
        state = session()
        self.assertIs(game.timeout(state), state)

    def test_the_next_active_seat_skips_players_who_are_gone(self):
        self.assertEqual(game.next_active_index(1, [True, False, True, True]), 2)
        self.assertEqual(game.next_active_index(3, [True, True, False, False]), 0)
        self.assertEqual(game.next_active_index(0, [True, False]), 0)
        self.assertIsNone(game.next_active_index(0, [False, False]))

    def test_a_drawn_player_rolls_first_and_the_order_stays(self):
        players = [*PLAYERS, {'id': '3', 'name': 'Luis'}]
        state = game.new_session(players, CATEGORIES, 'basic', 2, 2)
        self.assertEqual((state['playerIndex'], state['turnIndex']), (2, 0))
        self.assertEqual(state['config']['players'], players)
        with self.assertRaises(ValueError):
            game.new_session(players, CATEGORIES, 'basic', 2, 3)

    def test_the_first_player_is_drawn_from_every_player(self):
        self.assertEqual([game.draw_first_player(4, lambda r=r: r) for r in (0.0, 0.3, 0.5, 0.99)], [0, 1, 2, 3])
        self.assertEqual(game.draw_first_player(1, lambda: 0.99), 0)

    def test_a_skip_passes_the_turn_whatever_the_phase(self):
        players = [*PLAYERS, {'id': '3', 'name': 'Luis'}]
        state = to_question(game.new_session(players, CATEGORIES, 'basic', 2))
        skipped = game.skip(state, [False, False, True])
        self.assertEqual((skipped['phase'], skipped['playerIndex'], skipped['turnIndex']), ('roll', 2, 1))
        self.assertNotIn('turn', skipped)
        self.assertEqual(skipped['answers'], [])


class PurityTests(TestCase):
    def test_the_game_rules_are_pure_python(self):
        source = Path(game.__file__).read_text(encoding='utf-8')
        for forbidden in ('django', 'import random', 'datetime', 'channels'):
            self.assertNotIn(forbidden, source)
