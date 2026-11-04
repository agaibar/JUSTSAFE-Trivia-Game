"""
The room socket (ws/rooms/<code>/, play/consumers.py): identification, live lobby events
to every device, and the server's permission checks on commands.
"""

from channels.db import database_sync_to_async
from channels.testing import WebsocketCommunicator
from django.test import TransactionTestCase
from django.utils import timezone

from config.asgi import application
from play import rooms
from play import consumers
from play.consumers import CLOSE_IDENTIFY_TIMEOUT, CLOSE_REFUSED, CLOSE_ROOM_ENDED
from play.events import broadcast
from play.tests.helpers import trivia_config

ORIGIN = [(b'origin', b'http://localhost:5199')]


@database_sync_to_async
def create(seats=2, name='Host'):
    room, host, token = rooms.create_room(trivia_config(seats), name, None, timezone.now())
    return room.code, host.pk, token


@database_sync_to_async
def join(code, name):
    """As the join endpoint does: the change, then its events to the room's devices."""
    change, me, token = rooms.join_room(code, name, None, None, timezone.now())
    broadcast(change, actor=me.pk)
    return me.pk, token


@database_sync_to_async
def leave(code, token):
    broadcast(rooms.leave_room(code, token, timezone.now()))


@database_sync_to_async
def remove(code, token, participant_id):
    broadcast(rooms.remove_player(code, token, participant_id, timezone.now()))


async def command(ws, name, payload=None, request_id='r1'):
    await ws.send_json_to({'type': 'command', 'name': name, 'request_id': request_id, 'payload': payload or {}})


async def open_socket(code, token):
    ws = WebsocketCommunicator(application, f'/ws/rooms/{code}/', headers=ORIGIN)
    connected, _ = await ws.connect()
    assert connected
    await command(ws, 'IDENTIFY', {'token': token}, 'identify')
    snapshot = await ws.receive_json_from()
    assert snapshot['name'] == 'STATE_SNAPSHOT', snapshot
    return ws, snapshot


async def next_named(ws, name, timeout=2):
    """The next event called `name`, or message of type `name` (others are skipped)."""
    while True:
        message = await ws.receive_json_from(timeout=timeout)
        if message.get('name') == name or message.get('type') == name:
            return message


async def ack_for(ws, request_id, timeout=2):
    """The acknowledgement of one command (it may arrive before or after its events)."""
    while True:
        message = await ws.receive_json_from(timeout=timeout)
        if message.get('type') == 'ack' and message.get('request_id') == request_id:
            return message


class RoomSocketTests(TransactionTestCase):
    async def test_identify_sends_the_room_and_who_this_device_is(self):
        code, host_id, token = await create()
        ws, snapshot = await open_socket(code, token)
        self.assertEqual(snapshot['payload'], {'you': host_id})
        self.assertEqual(snapshot['state']['code'], code)
        self.assertEqual(snapshot['state']['players'][0]['label'], 'Host')
        connected = await next_named(ws, 'PLAYER_CONNECTED')
        self.assertEqual(connected['state']['players'][0]['presence'], 'connected')
        await ws.disconnect()

    async def test_a_join_reaches_every_connected_device(self):
        code, _, token = await create(seats=3)
        host, _ = await open_socket(code, token)
        ana_id, _ = await join(code, 'Ana')
        joined = await next_named(host, 'PLAYER_JOINED')
        self.assertEqual(joined['payload'], {'participant_id': ana_id})
        self.assertEqual([p['label'] for p in joined['state']['players']], ['Host', 'Ana'])
        self.assertEqual(joined['state']['player_count'], 2)
        await host.disconnect()

    async def test_the_room_becoming_full_is_announced_to_everyone(self):
        code, _, token = await create(seats=2)
        host, _ = await open_socket(code, token)
        _, ana_token = await join(code, 'Ana')
        ana, _ = await open_socket(code, ana_token)
        for ws in (host, ana):
            ready = await next_named(ws, 'ROOM_READY')
            self.assertTrue(ready['state']['ready'])
        await host.disconnect()
        await ana.disconnect()

    async def test_a_leave_updates_everyone_and_ends_the_leavers_socket(self):
        code, _, token = await create(seats=2)
        host, _ = await open_socket(code, token)
        ana_id, ana_token = await join(code, 'Ana')
        ana, _ = await open_socket(code, ana_token)
        await leave(code, ana_token)
        left = await next_named(host, 'PLAYER_LEFT')
        self.assertEqual(left['payload'], {'participant_id': ana_id, 'reason': 'left'})
        self.assertEqual(left['state']['player_count'], 1)
        self.assertFalse(left['state']['ready'])
        await next_named(ana, 'PLAYER_LEFT')
        self.assertEqual((await ana.receive_output(timeout=2))['type'], 'websocket.close')
        await host.disconnect()

    async def test_a_removal_updates_everyone_and_ends_the_removed_players_socket(self):
        code, _, token = await create(seats=2)
        host, _ = await open_socket(code, token)
        ana_id, ana_token = await join(code, 'Ana')
        ana, _ = await open_socket(code, ana_token)
        await remove(code, token, ana_id)
        removed = await next_named(host, 'PLAYER_LEFT')
        self.assertEqual(removed['payload'], {'participant_id': ana_id, 'reason': 'removed'})
        self.assertEqual(removed['state']['player_count'], 1)
        self.assertEqual((await next_named(ana, 'PLAYER_LEFT'))['payload']['reason'], 'removed')
        close = await ana.receive_output(timeout=2)
        self.assertEqual((close['type'], close['code']), ('websocket.close', CLOSE_ROOM_ENDED))
        await host.disconnect()

    async def test_the_host_starts_and_everyone_moves_to_the_game(self):
        code, _, token = await create(seats=2)
        host, _ = await open_socket(code, token)
        _, ana_token = await join(code, 'Ana')
        ana, _ = await open_socket(code, ana_token)
        await command(host, 'START', request_id='go')
        for ws in (host, ana):
            started = await next_named(ws, 'GAME_STARTED')
            self.assertEqual(started['state']['status'], 'playing')
            self.assertEqual([p['seat'] for p in started['state']['players']], [1, 2])
        await host.disconnect()
        await ana.disconnect()

    async def test_only_the_host_may_start_and_only_when_ready(self):
        code, _, token = await create(seats=3)
        host, _ = await open_socket(code, token)
        _, ana_token = await join(code, 'Ana')
        ana, _ = await open_socket(code, ana_token)
        await command(ana, 'START', request_id='sneaky')
        error = await next_named(ana, 'error')
        self.assertEqual((error['code'], error['request_id']), ('not_host', 'sneaky'))
        await command(host, 'START', request_id='early')
        self.assertEqual((await next_named(host, 'error'))['code'], 'not_ready')
        await host.disconnect()
        await ana.disconnect()

    async def test_the_host_leaving_closes_the_room_for_everyone(self):
        code, _, token = await create(seats=3)
        host, _ = await open_socket(code, token)
        _, ana_token = await join(code, 'Ana')
        ana, _ = await open_socket(code, ana_token)
        await leave(code, token)
        closed = await next_named(ana, 'ROOM_CLOSED')
        self.assertEqual(closed['payload'], {'reason': 'host_left'})
        close = await ana.receive_output(timeout=2)
        self.assertEqual((close['type'], close['code']), ('websocket.close', CLOSE_ROOM_ENDED))
        await host.disconnect()

    async def test_a_dropped_device_is_reported_and_can_come_back(self):
        code, _, token = await create(seats=3)
        host, _ = await open_socket(code, token)
        ana_id, ana_token = await join(code, 'Ana')
        ana, _ = await open_socket(code, ana_token)
        await ana.disconnect()
        dropped = await next_named(host, 'PLAYER_DISCONNECTED')
        self.assertEqual(dropped['payload'], {'participant_id': ana_id})
        again, snapshot = await open_socket(code, ana_token)
        self.assertEqual(snapshot['payload'], {'you': ana_id})
        back = await next_named(host, 'PLAYER_RECONNECTED')
        self.assertEqual(len(back['state']['players']), 2)
        await host.disconnect()
        await again.disconnect()

    async def test_commands_before_identifying_or_unknown_are_refused(self):
        code, _, token = await create()
        ws = WebsocketCommunicator(application, f'/ws/rooms/{code}/', headers=ORIGIN)
        await ws.connect()
        await command(ws, 'START')
        self.assertEqual((await ws.receive_json_from())['code'], 'not_identified')
        await ws.send_json_to({'type': 'roll'})
        self.assertEqual(await ws.receive_json_from(), {'type': 'error', 'code': 'unknown_message'})
        await ws.send_to(text_data='not json')
        self.assertEqual(await ws.receive_json_from(), {'type': 'error', 'code': 'invalid_json'})
        await command(ws, 'IDENTIFY', {'token': token})
        await next_named(ws, 'STATE_SNAPSHOT')
        await command(ws, 'FLY', request_id='x')
        self.assertEqual((await next_named(ws, 'error'))['code'], 'unknown_command')
        await ws.disconnect()

    async def test_a_wrong_token_is_refused_and_closed(self):
        code, _, _ = await create()
        ws = WebsocketCommunicator(application, f'/ws/rooms/{code}/', headers=ORIGIN)
        await ws.connect()
        await command(ws, 'IDENTIFY', {'token': 'forged'})
        self.assertEqual((await ws.receive_json_from())['code'], 'not_participant')
        close = await ws.receive_output(timeout=2)
        self.assertEqual((close['type'], close['code']), ('websocket.close', CLOSE_REFUSED))

    async def test_a_socket_that_never_identifies_is_closed_but_not_refused(self):
        # Not a refusal: the device may just have lost signal; it will try again.
        code, _, _ = await create()
        original = consumers.IDENTIFY_WITHIN_SECONDS
        consumers.IDENTIFY_WITHIN_SECONDS = 0.1
        try:
            ws = WebsocketCommunicator(application, f'/ws/rooms/{code}/', headers=ORIGIN)
            await ws.connect()
            close = await ws.receive_output(timeout=2)
        finally:
            consumers.IDENTIFY_WITHIN_SECONDS = original
        self.assertEqual((close['type'], close['code']), ('websocket.close', CLOSE_IDENTIFY_TIMEOUT))

    async def test_a_device_back_after_its_place_was_released_is_told_so_and_the_room_stays_open(self):
        code, _, token = await create(seats=3)
        host, _ = await open_socket(code, token)
        _, ana_token = await join(code, 'Ana')
        ana, _ = await open_socket(code, ana_token)
        await ana.disconnect()
        await away_past_grace(code, 'Ana')
        await next_named(host, 'PLAYER_LEFT')
        # Ana's device comes back with its old token.
        back = WebsocketCommunicator(application, f'/ws/rooms/{code}/', headers=ORIGIN)
        await back.connect()
        await command(back, 'IDENTIFY', {'token': ana_token})
        self.assertEqual((await back.receive_json_from())['code'], 'not_participant')
        close = await back.receive_output(timeout=2)
        self.assertEqual((close['type'], close['code']), ('websocket.close', CLOSE_REFUSED))
        # The room is still open and can be joined.
        preview = await database_sync_to_async(lambda: rooms.find_room(code, timezone.now()).room.status)()
        self.assertEqual(preview, 'lobby')
        await join(code, 'Ana')
        await host.disconnect()

    async def test_heartbeat_is_acknowledged(self):
        code, _, token = await create()
        ws, _ = await open_socket(code, token)
        await command(ws, 'HEARTBEAT', request_id='hb')
        self.assertTrue((await ack_for(ws, 'hb'))['server_time'])
        await ws.disconnect()

    async def test_other_origins_cannot_open_a_room_socket(self):
        code, _, _ = await create()
        ws = WebsocketCommunicator(application, f'/ws/rooms/{code}/', headers=[(b'origin', b'http://evil.example')])
        connected, _ = await ws.connect()
        self.assertFalse(connected)


@database_sync_to_async
def go_stale(code, seconds):
    """As if this room's sockets had not been heard from for `seconds` (then expire)."""
    from datetime import timedelta

    from play.models import Connection

    Connection.objects.filter(participant__room__code=code).update(
        last_seen=timezone.now() - timedelta(seconds=seconds)
    )
    broadcast(rooms.find_room(code, timezone.now()))


class StaleSocketTests(TransactionTestCase):
    async def test_a_live_socket_given_up_as_stale_comes_back_on_its_heartbeat(self):
        code, host_id, token = await create(seats=3)
        host, _ = await open_socket(code, token)
        await go_stale(code, 61)
        self.assertEqual((await next_named(host, 'PLAYER_DISCONNECTED'))['payload'], {'participant_id': host_id})
        await command(host, 'HEARTBEAT', request_id='hb')
        # The acknowledgement and the event, in whichever order they come.
        seen = {}
        while len(seen) < 2:
            message = await host.receive_json_from(timeout=2)
            if message.get('name') == 'PLAYER_RECONNECTED' or message.get('request_id') == 'hb':
                seen[message.get('name') or 'ack'] = message
        self.assertEqual(seen['PLAYER_RECONNECTED']['state']['players'][0]['presence'], 'connected')
        await host.disconnect()

    async def test_a_stale_socket_whose_seat_is_gone_is_closed(self):
        code, _, token = await create(seats=3)
        host, _ = await open_socket(code, token)
        _, ana_token = await join(code, 'Ana')
        ana, _ = await open_socket(code, ana_token)
        # Ana unheard for 61 s (stale), then away past the 30 s grace: her seat is freed.
        await go_stale(code, 61)
        await away_past_grace(code, 'Ana')
        await command(ana, 'HEARTBEAT')
        while (output := await ana.receive_output(timeout=2))['type'] != 'websocket.close':
            pass
        self.assertIn(output['code'], (CLOSE_REFUSED, CLOSE_ROOM_ENDED))
        await host.disconnect()


@database_sync_to_async
def away_past_grace(code, name):
    from datetime import timedelta

    from play.models import Participant

    Participant.objects.filter(room__code=code, display_name=name).update(
        disconnected_at=timezone.now() - timedelta(seconds=31)
    )
    broadcast(rooms.find_room(code, timezone.now()))
