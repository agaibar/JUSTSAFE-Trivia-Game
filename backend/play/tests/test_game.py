"""
Trivia Multiplayer on the server (C2): play/actions.py and the game side of play/rooms.py,
with a fixed clock, scripted randomness and the small test content (tests/content).
"""

import json
import tempfile
from pathlib import Path
from unittest.mock import patch

from django.test import TestCase, override_settings

from play import actions, rooms
from play.models import DeadlineKind, Outcome, Presence, RoomAnswer, RoomQuestion, RoomStatus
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
    # The host rolls first (the first player is drawn at random: fixed here).
    rooms.start_game(room.code, ids[names[0]], T0, fixed(0.0))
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


def to_final(room, player):
    """From `player`'s first question (parts_per_piece=1, two categories): both pieces, then
    the final die and the final question, still open."""
    send(room, player, 'ANSWER', option_id=correct_option(room))
    send(room, player, 'CONTINUE')
    to_question(room, player, face=EXTREME_WEATHER)
    send(room, player, 'ANSWER', option_id=correct_option(room))
    send(room, player, 'CONTINUE')
    to_question(room, player)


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

    def test_a_player_drawn_at_random_rolls_first_and_the_seats_stay(self):
        room, _, token = rooms.create_room(trivia_config(2), 'Host', None, T0)
        connect(room, token, 'chan-0')
        _, ana, ana_token = rooms.join_room(room.code, 'Ana', None, None, T0)
        connect(room, ana_token, 'chan-1')
        rooms.start_game(room.code, room.participants.get(is_host=True).pk, T0, fixed(0.75))
        room.refresh_from_db()
        self.assertEqual(room.state['playerIndex'], 1)
        self.assertEqual(room_snapshot(room)['game']['active_player_id'], ana.pk)
        self.assertEqual([p['name'] for p in room.state['config']['players']], ['Host', 'Ana'])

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
class FacilitatorGameTests(TestCase):
    """Facilitator mode (B9): the facilitator runs the session; only the players play."""

    def facilitated_game(self):
        room, facilitator, token = rooms.create_room(trivia_config(2, facilitated=True), 'Lucía', None, T0)
        connect(room, token, 'chan-0')
        for i, name in enumerate(['Ana', 'Pablo'], start=1):
            _, _, player_token = rooms.join_room(room.code, name, None, None, T0)
            connect(room, player_token, f'chan-{i}')
        ids = {p.display_name: p.pk for p in room.participants.all()}
        rooms.start_game(room.code, facilitator.pk, T0, fixed(0.0))
        room.refresh_from_db()
        return room, ids, token

    def test_the_game_seats_only_the_players(self):
        room, ids, _ = self.facilitated_game()
        self.assertEqual(
            room.state['config']['players'],
            [{'id': str(ids['Ana']), 'name': 'Ana'}, {'id': str(ids['Pablo']), 'name': 'Pablo'}],
        )
        self.assertIsNone(room.participants.get(display_name='Lucía').seat)
        self.assertEqual(room_snapshot(room)['game']['active_player_id'], ids['Ana'])

    def test_the_facilitator_never_plays(self):
        room, ids, _ = self.facilitated_game()
        refused(self, 'not_your_turn', send, room, ids['Lucía'], 'ROLL')
        self.assertEqual(names(send(room, ids['Ana'], 'ROLL', random=fixed(EXTREME_WEATHER))), ['DICE_ROLLED'])

    def test_the_game_goes_on_when_the_facilitator_leaves(self):
        room, ids, token = self.facilitated_game()
        rooms.leave_room(room.code, token, at(1))
        room.refresh_from_db()
        self.assertEqual(room.status, RoomStatus.PLAYING)
        self.assertEqual(names(send(room, ids['Ana'], 'ROLL', at(2), fixed(EXTREME_WEATHER))), ['DICE_ROLLED'])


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
        to_final(room, ids['Host'])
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
        # The question's timer is done; the learning state waits for Next (no automatic continue).
        self.assertEqual(room.deadline_kind, '')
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

    def test_an_answer_in_time_ends_the_question_timer(self):
        room, ids, _ = game_room(time_per_question=30)
        to_question(room, ids['Host'])
        send(room, ids['Host'], 'ANSWER', at(10), option_id='a')
        # No time out any more, and no automatic continue: Next is the player's.
        self.assertEqual(room.deadline_kind, '')
        self.assertIsNone(room.deadline_at)
        self.assertNotIn('QUESTION_TIMED_OUT', names(rooms.expire(room, at(40))))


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

    def test_the_next_player_gets_another_question_of_the_category(self):
        room, ids, _ = game_room()
        to_question(room, ids['Host'])
        send(room, ids['Host'], 'ANSWER', option_id='b')
        send(room, ids['Host'], 'CONTINUE')
        # None is asked twice in a game, to any player, until the category runs out.
        to_question(room, ids['Ana'])
        self.assertEqual(room.state['turn']['questionId'], 'climate-science-basic-2')

    def test_the_open_question_stays_secret_even_if_answered_earlier_by_someone_else(self):
        room, ids, _ = game_room()
        to_question(room, ids['Host'])
        send(room, ids['Host'], 'ANSWER', option_id='b')
        send(room, ids['Host'], 'CONTINUE')
        to_question(room, ids['Ana'])
        # Once a category runs out its questions come back: Ana gets the one Host answered.
        room.state['turn']['questionId'] = 'climate-science-basic-1'
        room.save(update_fields=['state'])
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
                    'final': False,
                }
            ],
        )
        self.assertEqual(game['active_player_id'], ids['Host'])


@override_settings(PLAY_CONTENT_DIR=str(CONTENT))
class ForcedDisconnectionPolishTests(TestCase):
    """C3: the next player shown in the learning state, the return after being away, and
    a device reconnecting (fast, after a wake-up) that never becomes a second player."""

    def next_shown(self, room):
        room.refresh_from_db()
        return room_snapshot(room)['game']['next_player_id']

    def continue_goes_to(self, room, player, now):
        return send(room, player, 'CONTINUE', now).events[0][1]['participant_id']

    def test_no_next_player_outside_the_learning_state(self):
        room, ids, _ = game_room()
        self.assertIsNone(self.next_shown(room))
        to_question(room, ids['Host'])
        self.assertIsNone(self.next_shown(room))

    def test_the_turn_rule_names_the_next_player_and_continue_agrees(self):
        room, ids, _ = game_room(names=('Host', 'Ana', 'Luis'))
        to_question(room, ids['Host'])
        send(room, ids['Host'], 'ANSWER', option_id=correct_option(room))
        self.assertEqual(self.next_shown(room), ids['Host'])
        self.assertEqual(self.continue_goes_to(room, ids['Host'], T0), ids['Host'])
        to_question(room, ids['Host'], face=EXTREME_WEATHER)
        send(room, ids['Host'], 'ANSWER', option_id='b')
        self.assertEqual(self.next_shown(room), ids['Ana'])
        self.assertEqual(self.continue_goes_to(room, ids['Host'], T0), ids['Ana'])

    def test_a_player_away_too_long_or_gone_is_never_named(self):
        room, ids, tokens = game_room(names=('Host', 'Ana', 'Luis', 'Eva'))
        rooms.disconnect('chan-1', at(1))
        rooms.expire(room, at(31))  # Ana: INACTIVE
        rooms.leave_room(room.code, tokens[2], at(32))  # Luis: LEFT
        to_question(room, ids['Host'], now=at(33))
        send(room, ids['Host'], 'ANSWER', at(34), option_id='b')
        self.assertEqual(self.next_shown(room), ids['Eva'])
        self.assertEqual(self.continue_goes_to(room, ids['Host'], at(35)), ids['Eva'])

    def test_a_player_who_just_lost_the_connection_keeps_their_place(self):
        # Within the 30 s the server still gives them the turn: the label says the same.
        room, ids, _ = game_room(names=('Host', 'Ana', 'Luis'))
        to_question(room, ids['Host'])
        send(room, ids['Host'], 'ANSWER', at(1), option_id='b')
        rooms.disconnect('chan-1', at(2))
        self.assertEqual(self.next_shown(room), ids['Ana'])
        self.assertEqual(self.continue_goes_to(room, ids['Host'], at(3)), ids['Ana'])

    def test_the_label_follows_a_player_going_inactive_during_the_learning_state(self):
        room, ids, _ = game_room(names=('Host', 'Ana', 'Luis'))
        to_question(room, ids['Host'])
        send(room, ids['Host'], 'ANSWER', at(1), option_id='b')
        # Staying on the learning state: no automatic continue meanwhile.
        send(room, ids['Host'], 'HOLD', at(1))
        rooms.disconnect('chan-1', at(2))
        self.assertEqual(self.next_shown(room), ids['Ana'])
        change = rooms.expire(room, at(32))
        self.assertEqual(names(change), ['PLAYER_INACTIVE'])
        # The event's snapshot already names the player who will really play.
        self.assertEqual(room_snapshot(change.room)['game']['next_player_id'], ids['Luis'])
        self.assertEqual(self.continue_goes_to(room, ids['Host'], at(33)), ids['Luis'])

    def test_with_everyone_else_gone_the_turn_comes_back(self):
        room, ids, tokens = game_room(names=('Host', 'Ana'))
        rooms.leave_room(room.code, tokens[1], at(1))
        to_question(room, ids['Host'], now=at(2))
        send(room, ids['Host'], 'ANSWER', at(3), option_id='b')
        self.assertEqual(self.next_shown(room), ids['Host'])
        self.assertEqual(self.continue_goes_to(room, ids['Host'], at(4)), ids['Host'])

    def test_no_next_player_after_the_winning_answer(self):
        room, ids, _ = game_room(parts_per_piece=1)
        to_question(room, ids['Host'])
        to_final(room, ids['Host'])
        send(room, ids['Host'], 'ANSWER', option_id=correct_option(room))
        self.assertIsNone(self.next_shown(room))

    def test_back_after_being_inactive_says_so(self):
        room, ids, tokens = game_room(names=('Host', 'Ana', 'Luis'))
        rooms.disconnect('chan-1', at(1))
        rooms.expire(room, at(31))
        change, me = rooms.identify(room.code, tokens[1], 'chan-1b', at(40))
        self.assertEqual(change.events, [('PLAYER_RECONNECTED', {'participant_id': ids['Ana'], 'was_inactive': True})])
        self.assertEqual(me.presence, Presence.CONNECTED)

    def test_back_from_away_is_in_every_snapshot_until_that_player_plays(self):
        # A phone back from a network drop may lose the PLAYER_RECONNECTED event (sent on a
        # socket it then replaces): its next socket, or a reload, still gets it from the room.
        room, ids, tokens = game_room(names=('Host', 'Ana', 'Luis'))
        back = lambda: {p['id']: p['back_from_away'] for p in room_snapshot(room)['players']}  # noqa: E731
        rooms.disconnect('chan-1', at(1))
        rooms.expire(room, at(31))
        rooms.identify(room.code, tokens[1], 'chan-1b', at(40))
        change, _ = rooms.identify(room.code, tokens[1], 'chan-1c', at(41))
        self.assertEqual(change.events, [])
        room.refresh_from_db()
        self.assertEqual(back(), {ids['Host']: False, ids['Ana']: True, ids['Luis']: False})
        # Still so while the others play; gone once Ana plays (her first command).
        to_question(room, ids['Host'], now=at(42))
        send(room, ids['Host'], 'ANSWER', at(43), option_id='b')
        send(room, ids['Host'], 'CONTINUE', at(44))
        room.refresh_from_db()
        self.assertTrue(back()[ids['Ana']])
        send(room, ids['Ana'], 'ROLL', at(45), random=fixed(CLIMATE_SCIENCE))
        room.refresh_from_db()
        self.assertFalse(back()[ids['Ana']])

    def test_a_refused_command_does_not_end_back_from_away(self):
        room, ids, tokens = game_room()
        rooms.disconnect('chan-1', at(1))
        rooms.expire(room, at(31))
        rooms.identify(room.code, tokens[1], 'chan-1b', at(40))
        refused(self, 'not_your_turn', send, room, ids['Ana'], 'ROLL')
        self.assertTrue(room.participants.get(pk=ids['Ana']).back_from_away)

    def test_back_within_30_s_is_not_back_from_away(self):
        room, ids, tokens = game_room()
        rooms.disconnect('chan-1', at(1))
        rooms.identify(room.code, tokens[1], 'chan-1b', at(20))
        self.assertFalse(room.participants.get(pk=ids['Ana']).back_from_away)

    def test_back_within_30_s_or_in_the_lobby_is_a_plain_return(self):
        room, ids, tokens = game_room()
        rooms.disconnect('chan-1', at(1))
        change, _ = rooms.identify(room.code, tokens[1], 'chan-1b', at(20))
        self.assertEqual(change.events, [('PLAYER_RECONNECTED', {'participant_id': ids['Ana']})])
        lobby, _, token = rooms.create_room(trivia_config(2), 'Eva', None, T0)
        connect(lobby, token, 'lobby-0')
        rooms.disconnect('lobby-0', at(1))
        change, _ = rooms.identify(lobby.code, token, 'lobby-0b', at(5))
        self.assertEqual(change.events, [('PLAYER_RECONNECTED', {'participant_id': lobby.participants.get().pk})])

    def test_a_fast_reconnect_is_the_same_player_never_a_second_one(self):
        # After a wake-up the device opens a new socket before the server has seen the old
        # one close: the same token is the same participant, with no presence change.
        room, ids, tokens = game_room(names=('Host', 'Ana', 'Luis'))
        change, me = rooms.identify(room.code, tokens[1], 'chan-1-wake', at(5))
        self.assertEqual((me.pk, change.events), (ids['Ana'], []))
        self.assertEqual(room.participants.count(), 3)
        # The old socket closes later: still connected through the new one.
        self.assertEqual(rooms.disconnect('chan-1', at(6)).events, [])
        self.assertEqual(room.participants.get(pk=ids['Ana']).presence, Presence.CONNECTED)

    def test_back_after_being_inactive_keeps_the_same_place(self):
        room, ids, tokens = game_room(names=('Host', 'Ana', 'Luis'))
        seat = room.participants.get(pk=ids['Ana']).seat
        rooms.disconnect('chan-1', at(1))
        rooms.expire(room, at(31))
        for channel in ('chan-1b', 'chan-1c'):
            _, me = rooms.identify(room.code, tokens[1], channel, at(40))
            self.assertEqual((me.pk, me.seat), (ids['Ana'], seat))
        self.assertEqual(room.participants.count(), 3)
        room.refresh_from_db()
        self.assertEqual([p['id'] for p in room.state['config']['players']], [str(ids[n]) for n in ('Host', 'Ana', 'Luis')])


@override_settings(PLAY_CONTENT_DIR=str(CONTENT))
class SelectionTests(TestCase):
    """C3: the option the active player has chosen but not confirmed, seen by every device;
    never an answer, and only the active player may set it."""

    def selection(self, room):
        room.refresh_from_db()
        return room_snapshot(room)['game']['selected_option_id']

    def test_nothing_selected_until_the_active_player_chooses(self):
        room, ids, _ = game_room()
        self.assertIsNone(self.selection(room))
        to_question(room, ids['Host'])
        self.assertIsNone(self.selection(room))

    def test_a_selection_is_shared_and_follows_each_change(self):
        room, ids, _ = game_room()
        to_question(room, ids['Host'])
        change = send(room, ids['Host'], 'SELECT_OPTION', option_id='b')
        self.assertEqual(change.events, [('OPTION_SELECTED', {'participant_id': ids['Host']})])
        self.assertEqual(self.selection(room), 'b')
        send(room, ids['Host'], 'SELECT_OPTION', option_id='c')
        self.assertEqual(self.selection(room), 'c')
        # The same option again changes nothing (no event, no new version).
        version = room.version
        self.assertEqual(send(room, ids['Host'], 'SELECT_OPTION', option_id='c').events, [])
        self.assertEqual(room.version, version)

    def test_a_selection_is_not_an_answer(self):
        room, ids, _ = game_room()
        to_question(room, ids['Host'])
        deadline = room.deadline_at
        send(room, ids['Host'], 'SELECT_OPTION', option_id=correct_option(room))
        self.assertEqual((room.state['phase'], room.state['answers']), ('question', []))
        self.assertEqual(room.deadline_at, deadline)
        self.assertFalse(RoomAnswer.objects.exists())

    def test_the_confirmed_answer_is_its_own_option_and_clears_the_selection(self):
        room, ids, _ = game_room()
        to_question(room, ids['Host'])
        send(room, ids['Host'], 'SELECT_OPTION', option_id=correct_option(room))
        send(room, ids['Host'], 'ANSWER', option_id='b')
        answer = room.state['answers'][-1]
        self.assertEqual((answer['selectedOptionId'], answer['isCorrect']), ('b', False))
        self.assertIsNone(self.selection(room))
        send(room, ids['Host'], 'CONTINUE')
        to_question(room, ids['Ana'])
        self.assertIsNone(self.selection(room))

    def test_a_timeout_confirms_the_selection_as_the_answer(self):
        # 2026-12-15 (replacing D9): the option selected when the time runs out is the answer.
        room, ids, _ = game_room(time_per_question=30)
        to_question(room, ids['Host'])
        option = correct_option(room)
        send(room, ids['Host'], 'SELECT_OPTION', option_id=option)
        change = rooms.expire(room, at(31))
        self.assertEqual([name for name, _ in change.events], ['ANSWER_SUBMITTED', 'ANSWER_REVEALED'])
        room.refresh_from_db()
        answer = room.state['answers'][-1]
        self.assertEqual((answer['selectedOptionId'], answer['isCorrect']), (option, True))
        self.assertNotIn('timedOut', answer)
        self.assertEqual(room.state['phase'], 'feedback')
        # One answer, ANSWERED: the same as confirming it in time.
        self.assertEqual(RoomQuestion.objects.get(room=room).outcome, Outcome.ANSWERED)
        self.assertEqual(list(RoomAnswer.objects.values_list('selected_option_id', 'is_correct')), [(option, True)])
        # A correct answer keeps the turn, as always.
        send(room, ids['Host'], 'CONTINUE', at(32))
        self.assertEqual(room.state['playerIndex'], 0)

    def test_a_confirmed_wrong_selection_passes_the_turn(self):
        room, ids, _ = game_room(time_per_question=30)
        to_question(room, ids['Host'])
        send(room, ids['Host'], 'SELECT_OPTION', option_id='b')
        rooms.expire(room, at(31))
        room.refresh_from_db()
        answer = room.state['answers'][-1]
        self.assertEqual((answer['selectedOptionId'], answer['isCorrect']), ('b', False))
        change = send(room, ids['Host'], 'CONTINUE', at(32))
        self.assertEqual(change.events, [('TURN_CHANGED', {'participant_id': ids['Ana'], 'reason': 'answer'})])

    def test_a_late_confirm_after_the_auto_confirm_is_refused_and_counts_once(self):
        room, ids, _ = game_room(time_per_question=30)
        to_question(room, ids['Host'])
        send(room, ids['Host'], 'SELECT_OPTION', option_id='b')
        payload = {'turn': 0, 'phase': 'question', 'option_id': 'b'}
        rooms.find_room(room.code, at(31))
        refused(self, 'stale_turn', actions.act, room.code, ids['Host'], 'ANSWER', payload, at(31))
        self.assertEqual(RoomAnswer.objects.count(), 1)
        # Idempotent: a later expiry changes nothing.
        self.assertEqual(rooms.expire(room, at(40)).events, [])
        self.assertEqual(RoomAnswer.objects.count(), 1)

    def test_with_nothing_selected_the_timeout_stays_a_miss(self):
        room, ids, _ = game_room(time_per_question=30)
        to_question(room, ids['Host'])
        rooms.expire(room, at(31))
        room.refresh_from_db()
        answer = room.state['answers'][-1]
        self.assertEqual((answer['selectedOptionId'], answer['timedOut']), (None, True))
        self.assertEqual(RoomQuestion.objects.get(room=room).outcome, Outcome.TIMED_OUT)

    def test_only_the_active_player_selects_and_only_a_real_option(self):
        room, ids, _ = game_room()
        to_question(room, ids['Host'])
        refused(self, 'not_your_turn', send, room, ids['Ana'], 'SELECT_OPTION', option_id='a')
        refused(self, 'invalid_option', send, room, ids['Host'], 'SELECT_OPTION', option_id='z')
        self.assertIsNone(self.selection(room))

    def category(self, room):
        room.refresh_from_db()
        return room_snapshot(room)['game']['selected_category_id']

    def test_a_category_selection_is_shared_and_follows_each_change(self):
        room, ids, _ = game_room()
        send(room, ids['Host'], 'ROLL', random=fixed(CHOOSE))
        send(room, ids['Host'], 'CONTINUE')
        self.assertIsNone(self.category(room))
        change = send(room, ids['Host'], 'SELECT_CATEGORY', category_id='extreme-weather')
        self.assertEqual(change.events, [('CATEGORY_SELECTION_CHANGED', {'participant_id': ids['Host']})])
        self.assertEqual(self.category(room), 'extreme-weather')
        send(room, ids['Host'], 'SELECT_CATEGORY', category_id='climate-science')
        self.assertEqual(self.category(room), 'climate-science')
        version = room.version
        self.assertEqual(send(room, ids['Host'], 'SELECT_CATEGORY', category_id='climate-science').events, [])
        self.assertEqual(room.version, version)
        # Still choosing: a selection is not the choice.
        self.assertEqual(room.state['phase'], 'choose')
        self.assertFalse(room.questions.exists())

    def test_the_confirmed_category_is_its_own_and_clears_the_selection(self):
        room, ids, _ = game_room()
        send(room, ids['Host'], 'ROLL', random=fixed(CHOOSE))
        send(room, ids['Host'], 'CONTINUE')
        send(room, ids['Host'], 'SELECT_CATEGORY', category_id='climate-science')
        change = send(room, ids['Host'], 'CHOOSE_CATEGORY', category_id='extreme-weather')
        self.assertEqual(change.events[0], ('CATEGORY_SELECTED', {'participant_id': ids['Host'], 'category_id': 'extreme-weather'}))
        self.assertEqual(room.state['turn']['categoryId'], 'extreme-weather')
        self.assertIsNone(self.category(room))

    def test_only_the_active_player_selects_a_category_and_only_while_choosing(self):
        room, ids, _ = game_room()
        refused(self, 'stale_turn', send, room, ids['Host'], 'SELECT_CATEGORY', category_id='climate-science')
        send(room, ids['Host'], 'ROLL', random=fixed(CHOOSE))
        send(room, ids['Host'], 'CONTINUE')
        refused(self, 'not_your_turn', send, room, ids['Ana'], 'SELECT_CATEGORY', category_id='climate-science')
        refused(self, 'invalid_category', send, room, ids['Host'], 'SELECT_CATEGORY', category_id='climate-justice')
        self.assertIsNone(self.category(room))

    def test_no_selection_outside_the_open_question(self):
        room, ids, _ = game_room()
        refused(self, 'stale_turn', send, room, ids['Host'], 'SELECT_OPTION', option_id='a')
        to_question(room, ids['Host'])
        send(room, ids['Host'], 'ANSWER', option_id='b')
        refused(self, 'stale_turn', send, room, ids['Host'], 'SELECT_OPTION', option_id='a')


@override_settings(PLAY_CONTENT_DIR=str(CONTENT))
@patch('play.rooms.FEEDBACK_AUTO_CONTINUE', True)
class AutoContinueTests(TestCase):
    """
    After an answer's learning state the game goes on by itself, decided by the server. Off
    for the MVP (rooms.FEEDBACK_AUTO_CONTINUE): these tests keep the mechanism working.
    """

    def answered(self, names=('Host', 'Ana'), option='b', now=at(1), **config):
        room, ids, tokens = game_room(names=names, **config)
        to_question(room, ids['Host'])
        send(room, ids['Host'], 'ANSWER', now, option_id=option)
        return room, ids, tokens

    def test_the_learning_state_continues_by_itself_once_for_everyone(self):
        room, ids, _ = self.answered()
        self.assertEqual(rooms.next_deadline(room), at(16))
        self.assertEqual(room_snapshot(room)['game']['continue_at'], '2026-10-27T12:00:16.000Z')
        self.assertEqual(rooms.expire(room, at(15)).events, [])
        change = rooms.expire(room, at(16))
        self.assertEqual(change.events, [('TURN_CHANGED', {'participant_id': ids['Ana'], 'reason': 'answer'})])
        room.refresh_from_db()
        self.assertEqual(room.state['phase'], 'roll')
        self.assertIsNone(room.deadline_at)
        self.assertIsNone(room_snapshot(room)['game']['continue_at'])
        # Idempotent: another process, or a later wake-up, changes nothing.
        self.assertEqual(rooms.expire(room, at(17)).events, [])
        self.assertEqual(room.state['turnIndex'], 1)

    def test_continue_before_the_time_wins_and_the_automatic_one_never_comes(self):
        room, ids, _ = self.answered()
        send(room, ids['Host'], 'CONTINUE', at(5))
        self.assertIsNone(room.deadline_at)
        self.assertEqual(rooms.expire(room, at(16)).events, [])
        room.refresh_from_db()
        self.assertEqual(room.state['turnIndex'], 1)

    def test_a_late_continue_after_the_automatic_one_is_refused(self):
        room, ids, _ = self.answered()
        payload = {'turn': room.state['turnIndex'], 'phase': 'feedback'}
        rooms.expire(room, at(16))
        refused(self, 'not_your_turn', actions.act, room.code, ids['Host'], 'CONTINUE', payload, at(17))

    def test_hold_by_the_active_player_stops_it_for_everyone(self):
        room, ids, _ = self.answered()
        change = send(room, ids['Host'], 'HOLD', at(2))
        self.assertEqual(names(change), ['AUTO_CONTINUE_HELD'])
        self.assertIsNone(room.deadline_at)
        self.assertIsNone(room_snapshot(room)['game']['continue_at'])
        self.assertEqual(rooms.expire(room, at(60)).events, [])
        # A second HOLD changes nothing; Continue is still the active player's.
        self.assertEqual(send(room, ids['Host'], 'HOLD', at(3)).events, [])
        self.assertEqual(names(send(room, ids['Host'], 'CONTINUE', at(70))), ['TURN_CHANGED'])

    def test_only_the_active_player_may_hold_and_only_in_the_learning_state(self):
        room, ids, _ = self.answered()
        payload = {'turn': room.state['turnIndex'], 'phase': 'feedback'}
        refused(self, 'not_your_turn', actions.act, room.code, ids['Ana'], 'HOLD', payload, at(2))
        other, other_ids, _ = game_room()
        refused(self, 'stale_turn', send, other, other_ids['Host'], 'HOLD', at(0))

    def test_the_facilitator_cannot_hold(self):
        room, facilitator, token = rooms.create_room(trivia_config(2, facilitated=True), 'Lucia', None, T0)
        connect(room, token, 'chan-0')
        for i, name in enumerate(['Ana', 'Pablo'], start=1):
            _, _, player_token = rooms.join_room(room.code, name, None, None, T0)
            connect(room, player_token, f'chan-{i}')
        ids = {p.display_name: p.pk for p in room.participants.all()}
        rooms.start_game(room.code, facilitator.pk, T0, fixed(0.0))
        room.refresh_from_db()
        to_question(room, ids['Ana'])
        send(room, ids['Ana'], 'ANSWER', at(1), option_id='b')
        payload = {'turn': room.state['turnIndex'], 'phase': 'feedback'}
        refused(self, 'not_your_turn', actions.act, room.code, facilitator.pk, 'HOLD', payload, at(2))

    def test_a_time_out_reveals_the_answer_then_continues_by_itself(self):
        room, ids, _ = game_room(time_per_question=30)
        to_question(room, ids['Host'])
        rooms.expire(room, at(30))
        room.refresh_from_db()
        self.assertEqual(room_snapshot(room)['game']['continue_at'], '2026-10-27T12:00:45.000Z')
        change = rooms.expire(room, at(45))
        self.assertEqual(change.events, [('TURN_CHANGED', {'participant_id': ids['Ana'], 'reason': 'timeout'})])

    def test_the_automatic_continue_passes_over_a_player_who_is_gone(self):
        room, ids, tokens = self.answered(names=('Host', 'Ana', 'Luis'))
        rooms.leave_room(room.code, tokens[1], at(2))
        change = rooms.expire(room, at(16))
        self.assertEqual(change.events[-1], ('TURN_CHANGED', {'participant_id': ids['Luis'], 'reason': 'answer'}))

    def test_the_winning_answer_has_no_automatic_continue(self):
        room, ids, _ = game_room(parts_per_piece=1)
        to_question(room, ids['Host'])
        to_final(room, ids['Host'])
        send(room, ids['Host'], 'ANSWER', option_id=correct_option(room))
        self.assertEqual(room.state['phase'], 'completed')
        self.assertIsNone(room.deadline_at)
        self.assertIsNone(room_snapshot(room)['game']['continue_at'])


@override_settings(PLAY_CONTENT_DIR=str(CONTENT))
class FinalQuestionTests(TestCase):
    """With the four pieces, the final die and its final question; only that one wins."""

    def test_the_four_pieces_bring_the_final_die_not_the_end(self):
        room, ids, _ = game_room(parts_per_piece=1)
        to_question(room, ids['Host'])
        send(room, ids['Host'], 'ANSWER', option_id=correct_option(room))
        send(room, ids['Host'], 'CONTINUE')
        to_question(room, ids['Host'], face=EXTREME_WEATHER)
        change = send(room, ids['Host'], 'ANSWER', option_id=correct_option(room))
        self.assertNotIn('GAME_FINISHED', names(change))
        self.assertEqual(room.status, RoomStatus.PLAYING)
        send(room, ids['Host'], 'CONTINUE')
        # The final die: categories only (0.6 would be Choose on the normal die).
        change = send(room, ids['Host'], 'ROLL', random=fixed(0.6))
        self.assertEqual(
            change.events,
            [('DICE_ROLLED', {'participant_id': ids['Host'], 'roll': {'kind': 'category', 'categoryId': 'extreme-weather'}, 'final': True})],
        )
        self.assertTrue(room_snapshot(room)['game']['final'])
        send(room, ids['Host'], 'CONTINUE', random=fixed(0.0))
        self.assertEqual(room.state['phase'], 'question')

    def test_a_missed_final_question_keeps_the_pieces_and_passes_the_turn(self):
        room, ids, _ = game_room(parts_per_piece=1)
        to_question(room, ids['Host'])
        to_final(room, ids['Host'])
        change = send(room, ids['Host'], 'ANSWER', option_id='b' if correct_option(room) != 'b' else 'c')
        self.assertNotIn('GAME_FINISHED', names(change))
        self.assertTrue(room_snapshot(room)['game']['answers'][-1]['final'])
        # Its learning state goes on as any other (Next is the player's).
        self.assertEqual(room.deadline_kind, '')
        self.assertEqual(names(send(room, ids['Host'], 'CONTINUE')), ['TURN_CHANGED'])
        # Ana plays a normal turn; when the turn comes back, Host rolls the final die again.
        send(room, ids['Ana'], 'ROLL', random=fixed(0.6))
        self.assertNotIn('final', room.state['turn'])
        send(room, ids['Ana'], 'CONTINUE')
        send(room, ids['Ana'], 'CHOOSE_CATEGORY', random=fixed(0.0), category_id='climate-science')
        send(room, ids['Ana'], 'ANSWER', option_id='b')
        send(room, ids['Ana'], 'CONTINUE')
        send(room, ids['Host'], 'ROLL', random=fixed(0.0))
        self.assertTrue(room.state['turn']['final'])

    def test_a_selected_right_option_at_zero_on_the_final_question_wins(self):
        room, ids, _ = game_room(parts_per_piece=1, time_per_question=30)
        to_question(room, ids['Host'])
        to_final(room, ids['Host'])
        room.refresh_from_db()
        send(room, ids['Host'], 'SELECT_OPTION', at(1), option_id=correct_option(room))
        change = rooms.expire(room, at(31))
        self.assertEqual(
            [name for name, _ in change.events], ['ANSWER_SUBMITTED', 'ANSWER_REVEALED', 'GAME_FINISHED']
        )
        room.refresh_from_db()
        self.assertEqual((room.status, room.state['winnerId']), (RoomStatus.FINISHED, str(ids['Host'])))

    def test_a_timed_out_final_question_is_a_miss(self):
        room, ids, _ = game_room(parts_per_piece=1, time_per_question=30)
        to_question(room, ids['Host'])
        to_final(room, ids['Host'])
        room.refresh_from_db()
        rooms.expire(room, at(31))
        room.refresh_from_db()
        last = room.state['answers'][-1]
        self.assertEqual((last['timedOut'], last['final'], last['isCorrect']), (True, True, False))
        self.assertEqual(room.status, RoomStatus.PLAYING)


@override_settings(PLAY_CONTENT_DIR=str(CONTENT))
class ManualContinueTests(TestCase):
    """The MVP (2026-11-25): after an answer the active player goes on with Next, never the game by itself."""

    def test_the_learning_state_waits_for_next(self):
        room, ids, _ = game_room()
        to_question(room, ids['Host'])
        send(room, ids['Host'], 'ANSWER', at(1), option_id='b')
        self.assertEqual(room.deadline_kind, '')
        self.assertIsNone(room_snapshot(room)['game']['continue_at'])
        # Long after the old 15 s (the sockets still alive: under their 60 s).
        rooms.expire(room, at(50))
        room.refresh_from_db()
        self.assertEqual(room.state['phase'], 'feedback')
        send(room, ids['Host'], 'CONTINUE', at(51))
        self.assertEqual(room.state['phase'], 'roll')

    def test_a_time_out_reveals_the_answer_and_still_waits_for_next(self):
        room, ids, _ = game_room(time_per_question=30)
        to_question(room, ids['Host'])
        rooms.expire(room, at(31))
        room.refresh_from_db()
        self.assertEqual(room.state['phase'], 'feedback')
        rooms.expire(room, at(600))
        room.refresh_from_db()
        self.assertEqual(room.state['phase'], 'feedback')
