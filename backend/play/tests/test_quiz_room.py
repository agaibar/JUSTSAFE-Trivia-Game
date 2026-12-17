"""
The Quiz by turns on several devices (C5): play/actions.py and the game side of
play/rooms.py for a Quiz room, and the shared start (the one draw of the order of play), with
a fixed clock, scripted randomness and the small test content (tests/content).
"""

from datetime import timedelta
from pathlib import Path

from django.test import TestCase, override_settings

from play import actions, content, rooms
from play.models import Outcome, Presence, RoomQuestion, RoomStatus
from play.rooms import START_INTRO, RoomError
from play.rules import quiz_game
from play.serializers import iso, room_snapshot
from play.tests.helpers import T0, at, connect, quiz_config, trivia_config

CONTENT = Path(__file__).parent / 'content'
ZERO = lambda: 0.0  # noqa: E731 — the first player, every draw: always the first one


def quiz_room(names=('Host', 'Ana'), random=ZERO, **config):
    """A started Quiz, every player connected; (room, {name: participant id})."""
    room, _, token = rooms.create_room(quiz_config(len(names), **config), names[0], None, T0)
    connect(room, token, 'chan-0')
    for i, name in enumerate(names[1:], start=1):
        _, _, other = rooms.join_room(room.code, name, None, None, T0)
        connect(room, other, f'chan-{i}')
    ids = {p.display_name: p.pk for p in room.participants.all()}
    rooms.start_game(room.code, ids[names[0]], T0, random)
    room.refresh_from_db()
    return room, ids


def send(room, participant_id, name, now=T0, **payload):
    room.refresh_from_db()
    payload = {'turn': room.state['turnIndex'], 'phase': room.state['phase'], **payload}
    change = actions.act(room.code, participant_id, name, payload, now)
    room.refresh_from_db()
    return change


def active(room):
    return room_snapshot(room)['game']['active_player_id']


def correct(room):
    return content.question(room_snapshot(room)['game']['question']['id'])['correctOptionId']


def wrong(room):
    question = content.question(room_snapshot(room)['game']['question']['id'])
    return next(o['id'] for o in question['options'] if o['id'] != question['correctOptionId'])


def names(change):
    return [name for name, _ in change.events]


def refused(test, code, operation, *args, **kwargs):
    with test.assertRaises(RoomError) as error:
        operation(*args, **kwargs)
    test.assertEqual(error.exception.code, code)


def play_turn(room, now=T0, right=True):
    """The active player answers and goes on with Next; returns the CONTINUE change."""
    player = active(room)
    send(room, player, 'ANSWER', now, option_id=correct(room) if right else wrong(room))
    return send(room, player, 'CONTINUE', now)


@override_settings(PLAY_CONTENT_DIR=str(CONTENT))
class QuizStartTests(TestCase):
    def test_the_quiz_starts_on_its_first_question_with_every_players_questions_planned(self):
        room, ids = quiz_room()
        state = room.state
        self.assertEqual(room.status, RoomStatus.PLAYING)
        self.assertEqual(state['phase'], 'question')
        self.assertEqual(state['config']['questionsPerPlayer'], 5)
        self.assertEqual(sorted(state['questionIdsByPlayer']), sorted([str(ids['Host']), str(ids['Ana'])]))
        self.assertTrue(all(len(q) == 5 for q in state['questionIdsByPlayer'].values()))
        asked = RoomQuestion.objects.get(room=room)
        self.assertEqual(asked.asked_to_id, ids['Host'])
        self.assertEqual(asked.category_id, 'climate-science')

    def test_the_first_questions_time_runs_from_the_end_of_the_draw(self):
        room, _ = quiz_room()
        self.assertEqual(room.deadline_at, T0 + START_INTRO + timedelta(seconds=30))
        game = room_snapshot(room)['game']
        self.assertEqual(game['starts_at'], iso(T0 + START_INTRO))
        self.assertEqual(game['deadline_at'], iso(T0 + START_INTRO + timedelta(seconds=30)))

    def test_categories_with_no_question_for_the_difficulty_refuse_the_start(self):
        # climate-justice has no basic question in the test content.
        room, _, token = rooms.create_room(
            quiz_config(2, difficulty='basic', category_ids=['climate-justice']), 'Host', None, T0
        )
        connect(room, token, 'chan-0')
        _, _, other = rooms.join_room(room.code, 'Ana', None, None, T0)
        connect(room, other, 'chan-1')
        refused(self, 'no_questions', rooms.start_game, room.code, room.participants.get(is_host=True).pk, T0, ZERO)

    def test_the_open_question_never_carries_its_answer(self):
        room, _ = quiz_room()
        question = room_snapshot(room)['game']['question']
        self.assertNotIn('correctOptionId', question)
        self.assertNotIn('feedback', question)


class QuizNoRepeatTests(TestCase):
    """One deck per category for the whole game: no question twice in a game, to any player."""

    def bank(self, category, count):
        options = [{'id': 'a', 'text': 'A'}, {'id': 'b', 'text': 'B'}]
        return [
            {'id': f'{category}-{i}', 'categoryId': category, 'difficulty': 'basic', 'options': options, 'correctOptionId': 'a'}
            for i in range(count)
        ]

    def plan(self, players, per_player, bank, seed=0.37):
        config = {
            'players': [{'id': str(i), 'name': f'P{i}'} for i in range(players)],
            'questionsPerPlayer': per_player,
            'categoryIds': ['cs', 'ew'],
            'difficulty': 'basic',
        }
        numbers = iter([(seed * (n + 1) * 7.31) % 1 for n in range(1000)])
        return quiz_game.plan_questions(bank, config, lambda: next(numbers))

    def test_four_players_never_share_a_question(self):
        plan = self.plan(4, 10, self.bank('cs', 30) + self.bank('ew', 30))
        every = [q for ids in plan.values() for q in ids]
        self.assertEqual(len(every), 40)
        self.assertEqual(len(set(every)), 40)
        self.assertTrue(all(len(ids) == 10 for ids in plan.values()))

    def test_a_short_category_repeats_only_after_every_question_was_used(self):
        plan = self.plan(2, 6, self.bank('cs', 4) + self.bank('ew', 4))
        every = [q for ids in plan.values() for q in ids]
        for category in ('cs', 'ew'):
            used = [every.count(q) for q in {q for q in every if q.startswith(category)}]
            self.assertEqual(len(used), 4)  # all four asked before any comes back
            self.assertLessEqual(max(used) - min(used), 1)


@override_settings(PLAY_CONTENT_DIR=str(CONTENT))
class SharedDrawTests(TestCase):
    """One draw of who plays first, on the server: every device gets the same order."""

    def test_the_drawn_player_starts_and_the_order_goes_round_the_table(self):
        # 0.7 × 3 players → the third seat starts.
        room, ids = quiz_room(names=('Host', 'Ana', 'Luis'), random=lambda: 0.7)
        game = room_snapshot(room)['game']
        self.assertEqual(game['turn_order'], [ids['Luis'], ids['Host'], ids['Ana']])
        self.assertEqual(game['active_player_id'], ids['Luis'])

    def test_trivia_draws_the_same_way_and_says_the_same_order(self):
        room, _, token = rooms.create_room(trivia_config(3), 'Host', None, T0)
        connect(room, token, 'chan-0')
        for i, name in enumerate(('Ana', 'Luis'), start=1):
            _, _, other = rooms.join_room(room.code, name, None, None, T0)
            connect(room, other, f'chan-{i}')
        ids = {p.display_name: p.pk for p in room.participants.all()}
        rooms.start_game(room.code, ids['Host'], T0, lambda: 0.4)
        room.refresh_from_db()
        game = room_snapshot(room)['game']
        self.assertEqual(game['turn_order'], [ids['Ana'], ids['Luis'], ids['Host']])
        self.assertEqual(game['active_player_id'], ids['Ana'])
        self.assertEqual(game['starts_at'], iso(T0 + START_INTRO))
        # The order stays what was drawn, whoever plays later.
        send(room, ids['Ana'], 'ROLL')
        self.assertEqual(room_snapshot(room)['game']['turn_order'], [ids['Ana'], ids['Luis'], ids['Host']])

    def test_every_device_reads_the_same_snapshot(self):
        room, ids = quiz_room(names=('Host', 'Ana', 'Luis', 'Inés'), random=lambda: 0.3)
        first = room_snapshot(room)['game']
        room.refresh_from_db()
        self.assertEqual(room_snapshot(room)['game']['turn_order'], first['turn_order'])
        self.assertEqual(first['turn_order'][0], ids['Ana'])


@override_settings(PLAY_CONTENT_DIR=str(CONTENT))
class QuizTurnTests(TestCase):
    def test_only_the_active_connected_player_answers(self):
        room, ids = quiz_room()
        refused(self, 'not_your_turn', send, room, ids['Ana'], 'ANSWER', option_id='a')

    def test_the_die_commands_are_not_the_quiz(self):
        room, ids = quiz_room()
        refused(self, 'unknown_command', send, room, ids['Host'], 'ROLL')
        refused(self, 'unknown_command', send, room, ids['Host'], 'CHOOSE_CATEGORY', category_id='climate-science')

    def test_the_answer_is_judged_by_the_server_and_waits_for_next(self):
        room, ids = quiz_room()
        change = send(room, ids['Host'], 'ANSWER', at(2), option_id=correct(room))
        self.assertEqual(names(change), ['ANSWER_SUBMITTED', 'ANSWER_REVEALED'])
        self.assertTrue(change.events[1][1]['is_correct'])
        self.assertEqual(room.state['phase'], 'feedback')
        game = room_snapshot(room)['game']
        self.assertIsNone(game['continue_at'])
        self.assertEqual(game['next_player_id'], ids['Ana'])
        # Never on its own: still the learning state much later.
        rooms.expire(room, at(600))
        room.refresh_from_db()
        self.assertEqual(room.state['phase'], 'feedback')

    def test_next_passes_the_turn_and_asks_the_next_question_with_its_own_time(self):
        room, ids = quiz_room()
        send(room, ids['Host'], 'ANSWER', at(20), option_id=wrong(room))
        change = send(room, ids['Host'], 'CONTINUE', at(25))
        self.assertEqual(names(change), ['TURN_CHANGED', 'QUESTION_STARTED'])
        self.assertEqual(active(room), ids['Ana'])
        self.assertEqual(room.deadline_at, at(55))
        self.assertEqual(RoomQuestion.objects.filter(room=room).count(), 2)

    def test_a_double_tap_is_stale(self):
        room, ids = quiz_room()
        payload = {'turn': 0, 'phase': 'question', 'option_id': correct(room)}
        actions.act(room.code, ids['Host'], 'ANSWER', payload, T0)
        refused(self, 'stale_turn', actions.act, room.code, ids['Host'], 'ANSWER', payload, T0)

    def test_a_selection_is_shared_and_cleared_by_the_answer(self):
        room, ids = quiz_room()
        send(room, ids['Host'], 'SELECT_OPTION', option_id='a')
        self.assertEqual(room_snapshot(room)['game']['selected_option_id'], 'a')
        send(room, ids['Host'], 'ANSWER', option_id='b')
        self.assertIsNone(room_snapshot(room)['game']['selected_option_id'])

    def test_two_players_play_every_question_then_the_game_is_over(self):
        room, ids = quiz_room()
        for turn in range(9):
            change = play_turn(room, right=turn % 2 == 0)
            self.assertIn('TURN_CHANGED', names(change))
        change = play_turn(room)
        self.assertEqual(names(change), ['GAME_FINISHED'])
        self.assertEqual(change.events[0][1], {'winner_id': None})
        self.assertEqual(room.status, RoomStatus.FINISHED)
        game = room_snapshot(room)['game']
        self.assertEqual(game['phase'], 'completed')
        self.assertEqual(len(game['answers']), 10)
        # Each player answered their own five questions, in turn.
        for pid in ids.values():
            mine = [a['question_id'] for a in game['answers'] if a['player_id'] == pid]
            self.assertEqual(mine, game['question_ids_by_player'][pid])

    def test_four_players_take_turns_round_the_table(self):
        room, ids = quiz_room(names=('Host', 'Ana', 'Luis', 'Inés'), questions_per_player=5)
        order = room_snapshot(room)['game']['turn_order']
        seen = []
        while room.status == RoomStatus.PLAYING:
            seen.append(active(room))
            play_turn(room)
        self.assertEqual(seen, order * 5)


@override_settings(PLAY_CONTENT_DIR=str(CONTENT))
class QuizTimerAndAbsenceTests(TestCase):
    def test_time_out_counts_as_not_answered_and_waits_for_next(self):
        room, ids = quiz_room()
        change = rooms.expire(room, T0 + START_INTRO + timedelta(seconds=30))
        self.assertEqual(names(change), ['QUESTION_TIMED_OUT', 'ANSWER_REVEALED'])
        room.refresh_from_db()
        last = room.state['answers'][-1]
        self.assertTrue(last['timedOut'])
        self.assertIsNone(last['selectedOptionId'])
        self.assertEqual(RoomQuestion.objects.get(room=room).outcome, Outcome.TIMED_OUT)
        rooms.expire(room, at(600))
        room.refresh_from_db()
        self.assertEqual(room.state['phase'], 'feedback')

    def test_a_selection_at_zero_is_confirmed_as_the_answer(self):
        room, ids = quiz_room()
        option = wrong(room)
        send(room, ids['Host'], 'SELECT_OPTION', option_id=option)
        change = rooms.expire(room, T0 + START_INTRO + timedelta(seconds=30))
        self.assertEqual(names(change), ['ANSWER_SUBMITTED', 'ANSWER_REVEALED'])
        room.refresh_from_db()
        last = room.state['answers'][-1]
        self.assertEqual((last['selectedOptionId'], last['isCorrect']), (option, False))
        self.assertNotIn('timedOut', last)
        self.assertNotIn('turn', room.state)
        self.assertEqual(RoomQuestion.objects.get(room=room).outcome, Outcome.ANSWERED)
        self.assertEqual(room.questions.get().answers.count(), 1)
        # A Confirm that arrives afterwards is refused: never a second answer.
        refused(self, 'stale_turn', send, room, ids['Host'], 'ANSWER', option_id=option, phase='question', turn=0)

    def test_no_limit_never_runs_out(self):
        room, ids = quiz_room(time_per_question=None)
        self.assertIsNone(room.deadline_at)
        rooms.expire(room, at(3600))
        room.refresh_from_db()
        self.assertEqual(room.state['phase'], 'question')

    def test_the_active_player_away_30_s_is_skipped_and_the_next_question_asked(self):
        room, ids = quiz_room(names=('Host', 'Ana', 'Luis'), time_per_question=None)
        rooms.disconnect('chan-0', at(1))
        change = rooms.expire(room, at(32))
        self.assertIn('PLAYER_INACTIVE', names(change))
        self.assertIn('TURN_CHANGED', names(change))
        self.assertEqual(names(change)[-1], 'QUESTION_STARTED')
        room.refresh_from_db()
        self.assertEqual(active(room), ids['Ana'])
        self.assertEqual(RoomQuestion.objects.filter(room=room, outcome=Outcome.SKIPPED).count(), 1)
        # The next round passes over the inactive player.
        play_turn(room, at(40))
        play_turn(room, at(41))
        self.assertEqual(active(room), ids['Ana'])

    def test_nobody_left_finishes_it(self):
        room, ids = quiz_room(time_per_question=None)
        for pid in ids.values():
            room.participants.filter(pk=pid).update(presence=Presence.LEFT)
        change = rooms.expire(room, at(1))
        self.assertIn('GAME_FINISHED', names(change))
        room.refresh_from_db()
        self.assertEqual(room.status, RoomStatus.FINISHED)
