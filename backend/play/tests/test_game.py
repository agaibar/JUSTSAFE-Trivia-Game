"""
Trivia Multiplayer on the server (C2): play/actions.py and the game side of play/rooms.py,
with a fixed clock, scripted randomness and the small test content (tests/content).
"""

import json
import tempfile
from pathlib import Path

from django.test import TestCase, override_settings

from play import actions, rooms
from play.models import Outcome, Presence, RoomAnswer, RoomQuestion, RoomStatus
from play.rooms import RoomError
from play.serializers import room_snapshot
from play.tests.helpers import T0, at, connect, trivia_config

CONTENT = Path(__file__).parent / 'content'

# Die faces in the test content (basic): climate-science, extreme-weather, choose, choose.
CLIMATE_SCIENCE = 0.0
EXTREME_WEATHER = 0.3
CHOOSE = 0.6


def fixed(*numbers):
    values = iter(numbers)
    return lambda: next(values)


def game_room(names=('Host', 'Ana'), **config):
    """A started Trivia game, every player connected; (room, {name: participant id}, tokens)."""
    room, _, token = rooms.create_room(trivia_config(len(names), **config), names[0], None, T0)
    tokens = [token]
    connect(room, token, 'chan-0')
    for i, name in enumerate(names[1:], start=1):
        _, _, token = rooms.join_room(room.code, name, None, None, T0)
        tokens.append(token)
        connect(room, token, f'chan-{i}')
    ids = {p.display_name: p.pk for p in room.participants.all()}
    rooms.start_game(room.code, ids[names[0]], T0)
    room.refresh_from_db()
    return room, ids, tokens


def send(room, participant_id, name, now=T0, random=None, **payload):
    """A command as the device sends it: with the turn and phase it is showing."""
    room.refresh_from_db()
    payload = {'turn': room.state['turnIndex'], 'phase': room.state['phase'], **payload}
    change = actions.act(room.code, participant_id, name, payload, now, random or fixed(0.0))
    room.refresh_from_db()
    return change


def to_question(room, player, face=CLIMATE_SCIENCE, now=T0):
    send(room, player, 'ROLL', now, fixed(face))
    return send(room, player, 'CONTINUE', now, fixed(0.0))


def correct_option(room):
    from play import content

    return content.question(room.state['turn']['questionId'])['correctOptionId']


def refused(test, code, operation, *args, **kwargs):
    with test.assertRaises(RoomError) as error:
        operation(*args, **kwargs)
    test.assertEqual(error.exception.code, code)


def names(change):
    return [name for name, _ in change.events]


@override_settings(PLAY_CONTENT_DIR=str(CONTENT))
class StartTests(TestCase):
    def test_start_builds_the_game_with_the_playable_categories_in_kit_order(self):
        room, ids, _ = game_room()
        state = room.state
        self.assertEqual(state['phase'], 'roll')
        self.assertEqual(state['config']['players'], [{'id': str(ids['Host']), 'name': 'Host'}, {'id': str(ids['Ana']), 'name': 'Ana'}])
        # climate-justice has no basic question in the test content.
        self.assertEqual(state['config']['categoryIds'], ['climate-science', 'extreme-weather'])
        self.assertEqual(state['config']['partsPerPiece'], 2)

    def test_no_playable_category_refuses_the_start(self):
        room, _, token = rooms.create_room(trivia_config(2), 'Host', None, T0)
        connect(room, token, 'chan-0')
        _, _, other = rooms.join_room(room.code, 'Ana', None, None, T0)
        connect(room, other, 'chan-1')
        # A content source with categories but no questions at all.
        with tempfile.TemporaryDirectory() as empty:
            (Path(empty) / 'questions').mkdir()
            (Path(empty) / 'categories.json').write_text((CONTENT / 'categories.json').read_text(encoding='utf-8'))
            with override_settings(PLAY_CONTENT_DIR=empty):
                refused(self, 'no_questions', rooms.start_game, room.code, room.participants.get(is_host=True).pk, T0)
        room.refresh_from_db()
        self.assertEqual(room.status, RoomStatus.LOBBY)


@override_settings(PLAY_CONTENT_DIR=str(CONTENT))
class TurnTests(TestCase):
    def test_only_the_active_connected_player_may_act(self):
        room, ids, _ = game_room()
        refused(self, 'not_your_turn', send, room, ids['Ana'], 'ROLL')
        change = send(room, ids['Host'], 'ROLL', random=fixed(EXTREME_WEATHER))
        self.assertEqual(names(change), ['DICE_ROLLED'])
        self.assertEqual(change.events[0][1]['roll'], {'kind': 'category', 'categoryId': 'extreme-weather'})

    def test_a_disconnected_active_player_cannot_act(self):
        room, ids, _ = game_room()
        rooms.disconnect('chan-0', at(1))
        refused(self, 'not_your_turn', send, room, ids['Host'], 'ROLL', at(2))

    def test_a_double_tap_or_an_old_screen_is_stale(self):
        room, ids, _ = game_room()
        payload = {'turn': 0, 'phase': 'roll'}
        actions.act(room.code, ids['Host'], 'ROLL', payload, T0, fixed(0.0))
        refused(self, 'stale_turn', actions.act, room.code, ids['Host'], 'ROLL', payload, T0, fixed(0.0))
        refused(self, 'stale_turn', actions.act, room.code, ids['Host'], 'CONTINUE', {}, T0, fixed(0.0))

    def test_a_presence_change_of_another_player_never_refuses_a_valid_tap(self):
        room, ids, _ = game_room()
        rooms.disconnect('chan-1', at(1))
        self.assertEqual(names(send(room, ids['Host'], 'ROLL', at(2))), ['DICE_ROLLED'])

    def test_the_choose_face_takes_a_category_of_the_game(self):
        room, ids, _ = game_room()
        send(room, ids['Host'], 'ROLL', random=fixed(CHOOSE))
        self.assertEqual(names(send(room, ids['Host'], 'CONTINUE')), ['CATEGORY_CHOICE'])
        refused(self, 'invalid_category', send, room, ids['Host'], 'CHOOSE_CATEGORY', category_id='climate-justice')
        change = send(room, ids['Host'], 'CHOOSE_CATEGORY', category_id='extreme-weather')
        self.assertEqual(names(change), ['CATEGORY_SELECTED', 'QUESTION_STARTED'])
        self.assertEqual(room.state['turn']['categoryId'], 'extreme-weather')

    def test_the_answer_is_judged_by_the_server_whatever_the_device_claims(self):
        room, ids, _ = game_room()
        to_question(room, ids['Host'])
        refused(self, 'invalid_option', send, room, ids['Host'], 'ANSWER', option_id='z')
        change = send(room, ids['Host'], 'ANSWER', option_id='b', is_correct=True)
        self.assertEqual(names(change), ['ANSWER_SUBMITTED', 'ANSWER_REVEALED'])
        self.assertEqual(change.events[1][1], {'participant_id': ids['Host'], 'is_correct': False})
        asked = RoomQuestion.objects.get(room=room)
        self.assertEqual((asked.position, asked.question_id, asked.outcome), (1, 'climate-science-basic-1', Outcome.ANSWERED))
        self.assertEqual(asked.asked_to_id, ids['Host'])
        answer = RoomAnswer.objects.get(room_question=asked)
        self.assertEqual((answer.selected_option_id, answer.is_correct), ('b', False))

    def test_continue_after_a_wrong_answer_passes_the_turn(self):
        room, ids, _ = game_room()
        to_question(room, ids['Host'])
        send(room, ids['Host'], 'ANSWER', option_id='b')
        change = send(room, ids['Host'], 'CONTINUE')
        self.assertEqual(change.events, [('TURN_CHANGED', {'participant_id': ids['Ana'], 'reason': 'answer'})])
        self.assertEqual((room.state['phase'], room.state['turnIndex']), ('roll', 1))

    def test_continue_passes_over_a_player_who_is_gone(self):
        room, ids, tokens = game_room(names=('Host', 'Ana', 'Luis'))
        rooms.leave_room(room.code, tokens[1], at(1))
        to_question(room, ids['Host'], now=at(2))
        send(room, ids['Host'], 'ANSWER', at(3), option_id='b')
        change = send(room, ids['Host'], 'CONTINUE', at(4))
        self.assertEqual(change.events[0][1]['participant_id'], ids['Luis'])

    def test_the_winning_answer_ends_the_game_at_once(self):
        room, ids, _ = game_room(parts_per_piece=1)
        to_question(room, ids['Host'])
        send(room, ids['Host'], 'ANSWER', option_id=correct_option(room))
        send(room, ids['Host'], 'CONTINUE')
        to_question(room, ids['Host'], face=EXTREME_WEATHER)
        change = send(room, ids['Host'], 'ANSWER', option_id=correct_option(room))
        self.assertEqual(names(change), ['ANSWER_SUBMITTED', 'ANSWER_REVEALED', 'GAME_FINISHED'])
        self.assertEqual(change.events[2][1], {'winner_id': ids['Host']})
        self.assertEqual(room.status, RoomStatus.FINISHED)
        self.assertEqual((room.state['phase'], room.state['winnerId']), ('completed', str(ids['Host'])))
        refused(self, 'not_playing', send, room, ids['Host'], 'CONTINUE')

    def test_a_finished_game_is_still_identified_for_its_results(self):
        room, ids, tokens = game_room(parts_per_piece=1)
        room.status = RoomStatus.FINISHED
        room.save()
        change, me = rooms.identify(room.code, tokens[1], 'chan-again', at(5))
        self.assertEqual((me.pk, change.events), (ids['Ana'], []))

    def test_joining_after_the_start_is_still_refused(self):
        room, _, _ = game_room()
        refused(self, 'started', rooms.join_room, room.code, 'Late', None, None, at(1))

    def test_an_old_c1_game_without_state_cannot_be_played(self):
        room, ids, _ = game_room()
        room.state = {}
        room.save()
        refused(self, 'not_playing', actions.act, room.code, ids['Host'], 'ROLL', {'turn': 0, 'phase': 'roll'}, T0)
        self.assertIsNone(room_snapshot(room)['game'])


@override_settings(PLAY_CONTENT_DIR=str(CONTENT))
class TimerTests(TestCase):
    def test_the_question_gets_a_deadline_and_runs_out_once(self):
        room, ids, _ = game_room(time_per_question=30)
        change = to_question(room, ids['Host'])
        self.assertEqual(change.events[0][1]['deadline_at'], '2026-10-27T12:00:30.000Z')
        self.assertEqual(rooms.next_deadline(room), at(30))
        self.assertEqual(rooms.expire(room, at(29)).events, [])
        expired = rooms.expire(room, at(30))
        self.assertEqual(names(expired), ['QUESTION_TIMED_OUT', 'ANSWER_REVEALED'])
        room.refresh_from_db()
        self.assertEqual(room.state['phase'], 'feedback')
        self.assertTrue(room.state['answers'][-1]['timedOut'])
        self.assertIsNone(room.deadline_at)
        # Idempotent: from another process, or again later, nothing more happens.
        self.assertEqual(rooms.expire(room, at(31)).events, [])
        self.assertEqual(RoomAnswer.objects.filter(selected_option_id=None).count(), 1)
        self.assertEqual(RoomQuestion.objects.get(room=room).outcome, Outcome.TIMED_OUT)

    def test_an_answer_after_the_deadline_is_refused_and_the_timeout_stands(self):
        room, ids, _ = game_room(time_per_question=30)
        to_question(room, ids['Host'])
        payload = {'turn': 0, 'phase': 'question', 'option_id': 'a'}
        rooms.find_room(room.code, at(31))
        refused(self, 'time_up', actions.act, room.code, ids['Host'], 'ANSWER', payload, at(31))

    def test_after_a_timeout_continue_passes_the_turn_with_its_reason(self):
        room, ids, _ = game_room(time_per_question=30)
        to_question(room, ids['Host'])
        rooms.expire(room, at(30))
        change = send(room, ids['Host'], 'CONTINUE', at(32))
        self.assertEqual(change.events, [('TURN_CHANGED', {'participant_id': ids['Ana'], 'reason': 'timeout'})])

    def test_no_limit_never_runs_out(self):
        room, ids, _ = game_room(time_per_question=None)
        to_question(room, ids['Host'])
        self.assertIsNone(room.deadline_at)
        rooms.expire(room, at(3600 * 5))
        room.refresh_from_db()
        self.assertEqual(room.state['phase'], 'question')

    def test_an_answer_in_time_clears_the_timer(self):
        room, ids, _ = game_room(time_per_question=30)
        to_question(room, ids['Host'])
        send(room, ids['Host'], 'ANSWER', at(10), option_id='a')
        self.assertIsNone(room.deadline_at)
        self.assertEqual(rooms.expire(room, at(40)).events, [])


@override_settings(PLAY_CONTENT_DIR=str(CONTENT))
class AbsenceTests(TestCase):
    def test_the_active_player_away_30_s_is_inactive_and_skipped(self):
        room, ids, _ = game_room(names=('Host', 'Ana', 'Luis'), time_per_question=60)
        to_question(room, ids['Host'])
        rooms.disconnect('chan-0', at(1))
        self.assertEqual(rooms.next_deadline(room), at(31))
        self.assertEqual(rooms.expire(room, at(30)).events, [])
        change = rooms.expire(room, at(31))
        self.assertEqual(
            change.events,
            [
                ('PLAYER_INACTIVE', {'participant_id': ids['Host']}),
                ('TURN_CHANGED', {'participant_id': ids['Ana'], 'reason': 'inactive'}),
            ],
        )
        room.refresh_from_db()
        self.assertEqual((room.state['phase'], room.state['playerIndex']), ('roll', 1))
        self.assertIsNone(room.deadline_at)
        self.assertEqual(RoomQuestion.objects.get(room=room).outcome, Outcome.SKIPPED)
        self.assertFalse(RoomAnswer.objects.exists())

    def test_back_within_30_s_keeps_the_turn(self):
        room, ids, tokens = game_room()
        to_question(room, ids['Host'])
        rooms.disconnect('chan-0', at(1))
        connect(room, tokens[0], 'chan-0b', at(20))
        self.assertEqual(rooms.expire(room, at(60)).events, [])
        self.assertEqual(names(send(room, ids['Host'], 'ANSWER', at(61), option_id='a')), ['ANSWER_SUBMITTED', 'ANSWER_REVEALED'])

    def test_back_after_being_skipped_rejoins_at_the_next_turn(self):
        room, ids, tokens = game_room(names=('Host', 'Ana', 'Luis'))
        rooms.disconnect('chan-0', at(1))
        rooms.expire(room, at(31))
        change, _ = rooms.identify(room.code, tokens[0], 'chan-0b', at(40))
        self.assertEqual(names(change), ['PLAYER_RECONNECTED'])
        room.refresh_from_db()
        # Ana plays (wrong), Luis plays (wrong): the turn comes back to the host.
        for name in ('Ana', 'Luis'):
            to_question(room, ids[name], now=at(41))
            send(room, ids[name], 'ANSWER', at(42), option_id='b')
            last = send(room, ids[name], 'CONTINUE', at(43))
        self.assertEqual(last.events[0][1]['participant_id'], ids['Host'])

    def test_an_inactive_player_is_passed_over_by_the_turn(self):
        room, ids, _ = game_room(names=('Host', 'Ana', 'Luis'))
        rooms.disconnect('chan-1', at(1))
        rooms.expire(room, at(31))
        to_question(room, ids['Host'], now=at(32))
        send(room, ids['Host'], 'ANSWER', at(33), option_id='b')
        self.assertEqual(send(room, ids['Host'], 'CONTINUE', at(34)).events[0][1]['participant_id'], ids['Luis'])

    def test_the_active_player_leaving_passes_the_turn_at_once(self):
        room, ids, tokens = game_room(names=('Host', 'Ana', 'Luis'))
        send(room, ids['Host'], 'ROLL')
        change = rooms.leave_room(room.code, tokens[0], at(5))
        self.assertEqual(
            change.events,
            [
                ('PLAYER_LEFT', {'participant_id': ids['Host'], 'reason': 'left'}),
                ('TURN_CHANGED', {'participant_id': ids['Ana'], 'reason': 'inactive'}),
            ],
        )

    def test_nobody_left_in_the_game_finishes_it_with_no_winner(self):
        room, ids, tokens = game_room()
        rooms.leave_room(room.code, tokens[1], at(1))
        change = rooms.leave_room(room.code, tokens[0], at(2))
        self.assertIn(('GAME_FINISHED', {'winner_id': None}), change.events)
        room.refresh_from_db()
        self.assertEqual(room.status, RoomStatus.FINISHED)
        self.assertIsNone(room.state['winnerId'])

    def test_presence_during_the_game(self):
        room, ids, _ = game_room()
        rooms.disconnect('chan-1', at(1))
        rooms.expire(room, at(31))
        room.refresh_from_db()
        self.assertEqual(room.participants.get(pk=ids['Ana']).presence, Presence.INACTIVE)


@override_settings(PLAY_CONTENT_DIR=str(CONTENT))
class SnapshotTests(TestCase):
    SECRETS = ('correctOptionId', 'feedback', 'source', 'takeaway')

    def test_the_open_question_never_carries_its_answer(self):
        room, ids, _ = game_room()
        to_question(room, ids['Host'])
        game = room_snapshot(room)['game']
        self.assertEqual(game['phase'], 'question')
        self.assertEqual(game['question']['id'], 'climate-science-basic-1')
        text = json.dumps(room_snapshot(room))
        for secret in self.SECRETS:
            self.assertNotIn(secret, text)

    def test_the_open_question_stays_secret_even_if_answered_earlier_by_someone_else(self):
        room, ids, _ = game_room()
        to_question(room, ids['Host'])
        send(room, ids['Host'], 'ANSWER', option_id='b')
        send(room, ids['Host'], 'CONTINUE')
        # Ana gets the same question (the fewest asked are per player).
        to_question(room, ids['Ana'])
        self.assertEqual(room.state['turn']['questionId'], 'climate-science-basic-1')
        text = json.dumps(room_snapshot(room))
        for secret in self.SECRETS:
            self.assertNotIn(secret, text)

    def test_the_reveal_carries_the_answer_and_the_learning_content(self):
        room, ids, _ = game_room()
        to_question(room, ids['Host'])
        send(room, ids['Host'], 'ANSWER', option_id='b')
        game = room_snapshot(room)['game']
        self.assertEqual(game['question']['correctOptionId'], 'a')
        self.assertEqual(game['question']['feedback']['takeaway'], 'Remember this.')
        self.assertEqual([q['id'] for q in game['asked']], ['climate-science-basic-1'])
        self.assertEqual(
            game['answers'],
            [
                {
                    'player_id': ids['Host'],
                    'question_id': 'climate-science-basic-1',
                    'category_id': 'climate-science',
                    'selected_option_id': 'b',
                    'is_correct': False,
                    'timed_out': False,
                }
            ],
        )
        self.assertEqual(game['active_player_id'], ids['Host'])
