"""
Trivia Multiplayer over the room socket (C2): a whole game on two devices, refusals, a
reload during a question, and the wake-up that runs out the question timer. C3: the active
player's selection seen by the other device.
"""

import itertools
from pathlib import Path
from unittest import mock

from channels.db import database_sync_to_async
from django.test import TransactionTestCase, override_settings
from django.utils import timezone

from play import actions, content, rooms
from play.tests.helpers import trivia_config
from play.tests.test_room_socket import away_past_grace, command, join, next_named, open_socket

CONTENT = str(Path(__file__).parent / 'content')


@database_sync_to_async
def create(**config):
    room, host, token = rooms.create_room(trivia_config(2, **config), 'Host', None, timezone.now())
    return room.code, host.pk, token


@database_sync_to_async
def correct_option(question_id):
    return content.question(question_id)['correctOptionId']


async def started_game(**config):
    """Host and Ana in a started game, both sockets past the start: (code, host, ana)."""
    code, host_id, token = await create(**config)
    host, _ = await open_socket(code, token)
    ana_id, ana_token = await join(code, 'Ana')
    ana, _ = await open_socket(code, ana_token)
    await command(host, 'START', request_id='start')
    for ws in (host, ana):
        started = await next_named(ws, 'GAME_STARTED')
    return code, (host, host_id, token), (ana, ana_id, started['state'])


async def next_change(ws, after_version):
    """The room after the next change (every event of a change carries the same snapshot)."""
    while True:
        message = await ws.receive_json_from(timeout=2)
        if message.get('type') == 'event' and message['version'] > after_version:
            return message


@override_settings(PLAY_CONTENT_DIR=CONTENT)
class GameSocketTests(TransactionTestCase):
    def setUp(self):
        # The server's randomness, scripted: these tests do not depend on luck. By default
        # the die lands on the first category and the draw takes the first candidate.
        self.randoms = itertools.repeat(0.0)
        patched = mock.patch.object(actions, '_random', lambda: next(self.randoms))
        patched.start()
        self.addCleanup(patched.stop)
        # Who rolls first, drawn at the start: the host here.
        first = mock.patch.object(rooms, '_random', lambda: 0.0)
        first.start()
        self.addCleanup(first.stop)

    async def test_a_whole_game_reaches_both_devices(self):
        # Roll and draw: climate-science, then extreme-weather, and again.
        self.randoms = itertools.cycle([0.0, 0.0, 0.3, 0.0])
        _, (host, host_id, _), (ana, _, room) = await started_game(parts_per_piece=1)
        # The host always answers correctly: the turn stays, until the Kit is complete.
        for step in range(40):
            game = room['game']
            if game['phase'] == 'completed':
                break
            payload = {'turn': game['turn_index'], 'phase': game['phase']}
            if game['phase'] == 'roll':
                name = 'ROLL'
            elif game['phase'] == 'choose':
                done = {a['category_id'] for a in game['answers'] if a['is_correct']}
                name, payload['category_id'] = 'CHOOSE_CATEGORY', [c for c in game['category_ids'] if c not in done][0]
            elif game['phase'] == 'question':
                self.assertNotIn('correctOptionId', game['question'])
                name, payload['option_id'] = 'ANSWER', await correct_option(game['question']['id'])
            else:
                name = 'CONTINUE'
            await command(host, name, payload, f'r{step}')
            # Ana's device sees the change.
            room = (await next_change(ana, room['version']))['state']
        self.assertEqual(room['status'], 'finished')
        self.assertEqual(room['game']['winner_id'], host_id)
        self.assertEqual(room['game']['question']['correctOptionId'], room['game']['answers'][-1]['selected_option_id'])
        self.assertEqual((await next_named(host, 'GAME_FINISHED'))['payload'], {'winner_id': host_id})
        await host.disconnect()
        await ana.disconnect()

    async def test_an_out_of_turn_command_is_refused_and_changes_nothing(self):
        _, (host, _, _), (ana, _, _) = await started_game()
        await command(ana, 'ROLL', {'turn': 0, 'phase': 'roll'}, 'sneaky')
        error = await next_named(ana, 'error')
        self.assertEqual((error['code'], error['request_id']), ('not_your_turn', 'sneaky'))
        await command(host, 'ROLL', {'turn': 0, 'phase': 'roll'}, 'mine')
        rolled = await next_named(ana, 'DICE_ROLLED')
        # The refused roll changed nothing: this is the first change after the start.
        self.assertEqual(rolled['state']['game']['phase'], 'rolled')
        await host.disconnect()
        await ana.disconnect()

    async def test_a_reload_during_the_question_gets_the_same_question_and_its_deadline(self):
        code, (host, host_id, token), (ana, _, _) = await started_game(time_per_question=30)
        await command(host, 'ROLL', {'turn': 0, 'phase': 'roll'}, 'roll')
        await next_named(host, 'DICE_ROLLED')
        await command(host, 'CONTINUE', {'turn': 0, 'phase': 'rolled'}, 'go')
        started = await next_named(host, 'QUESTION_STARTED')
        deadline = started['state']['game']['deadline_at']
        self.assertTrue(deadline)
        await host.disconnect()
        # The same device, reloaded: its token opens the room again.
        again, snapshot = await open_socket(code, token)
        game = snapshot['state']['game']
        self.assertEqual((game['phase'], game['deadline_at'], game['active_player_id']), ('question', deadline, host_id))
        await again.disconnect()
        await ana.disconnect()

    async def test_the_wake_up_runs_out_the_question_timer(self):
        # One second per question (set directly; the API offers 30–60).
        _, (host, host_id, _), (ana, _, _) = await started_game(time_per_question=1)
        await command(host, 'ROLL', {'turn': 0, 'phase': 'roll'}, 'roll')
        await next_named(host, 'DICE_ROLLED')
        await command(host, 'CONTINUE', {'turn': 0, 'phase': 'rolled'}, 'go')
        await next_named(ana, 'QUESTION_STARTED')
        timed_out = await next_named(ana, 'QUESTION_TIMED_OUT', timeout=4)
        self.assertEqual(timed_out['payload'], {'participant_id': host_id})
        revealed = await next_named(ana, 'ANSWER_REVEALED')
        game = revealed['state']['game']
        self.assertEqual(game['phase'], 'feedback')
        self.assertTrue(game['answers'][-1]['timed_out'])
        self.assertIn('correctOptionId', game['question'])
        # A late answer is refused: the timeout stands.
        await command(host, 'ANSWER', {'turn': 0, 'phase': 'question', 'option_id': 'a'}, 'late')
        self.assertEqual((await next_named(host, 'error'))['code'], 'time_up')
        await host.disconnect()
        await ana.disconnect()

    async def test_back_after_being_inactive_is_the_same_player_and_says_so(self):
        # C3: a device gone past the 30 s comes back with its token (a fast reconnect after
        # a wake-up): the same participant, and PLAYER_RECONNECTED says it was away.
        code, host_id, token = await create()
        host, _ = await open_socket(code, token)
        ana_id, ana_token = await join(code, 'Ana')
        ana, _ = await open_socket(code, ana_token)
        await command(host, 'START', request_id='start')
        await next_named(host, 'GAME_STARTED')
        await ana.disconnect()
        await next_named(host, 'PLAYER_DISCONNECTED')
        await away_past_grace(code, 'Ana')
        self.assertEqual((await next_named(host, 'PLAYER_INACTIVE'))['payload'], {'participant_id': ana_id})
        again, snapshot = await open_socket(code, ana_token)
        self.assertEqual(snapshot['payload'], {'you': ana_id})
        back = await next_named(again, 'PLAYER_RECONNECTED')
        self.assertEqual(back['payload'], {'participant_id': ana_id, 'was_inactive': True})
        seen = await next_named(host, 'PLAYER_RECONNECTED')
        players = seen['state']['players']
        self.assertEqual([(p['id'], p['presence']) for p in players], [(host_id, 'connected'), (ana_id, 'connected')])
        self.assertEqual([p['id'] for p in seen['state']['game']['players']], [host_id, ana_id])
        await again.disconnect()
        await host.disconnect()

    async def test_the_active_players_selection_reaches_the_other_device_only_as_a_selection(self):
        _, (host, _, _), (ana, _, _) = await started_game()
        await command(host, 'ROLL', {'turn': 0, 'phase': 'roll'}, 'roll')
        await next_named(ana, 'DICE_ROLLED')
        await command(host, 'CONTINUE', {'turn': 0, 'phase': 'rolled'}, 'go')
        await next_named(ana, 'QUESTION_STARTED')
        for option in ('b', 'c'):
            await command(host, 'SELECT_OPTION', {'turn': 0, 'phase': 'question', 'option_id': option}, option)
            game = (await next_named(ana, 'OPTION_SELECTED'))['state']['game']
            self.assertEqual((game['phase'], game['selected_option_id'], game['answers']), ('question', option, []))
        # The other device cannot change it, or answer with it.
        for name in ('SELECT_OPTION', 'ANSWER'):
            await command(ana, name, {'turn': 0, 'phase': 'question', 'option_id': 'a'}, name)
            self.assertEqual((await next_named(ana, 'error'))['code'], 'not_your_turn')
        await command(host, 'ANSWER', {'turn': 0, 'phase': 'question', 'option_id': 'b'}, 'answer')
        game = (await next_named(ana, 'ANSWER_REVEALED'))['state']['game']
        self.assertEqual((game['answers'][-1]['selected_option_id'], game['selected_option_id']), ('b', None))
        await host.disconnect()
        await ana.disconnect()
