"""
WebSocket consumers (transport only: no game logic here).

C0: `ws/health/` — proves the realtime path end to end (browser → Vite proxy → Daphne →
Channels): on connect the server says hello with its time; every `ping` gets a `pong`
with the same id and the server time; anything else gets an error message; the client
closes when done. No rooms, no identity.

C1: `ws/rooms/<code>/` — one room's devices (MULTIPLAYER_TECHNICAL_DESIGN.md §12, §14.2).
The first command identifies the device with its token (never in the URL); then HEARTBEAT
and START. Every change reaches every device of the room as an event carrying the full
snapshot. The rules are in play/rooms.py.

C2: the Trivia game commands ROLL, CONTINUE, CHOOSE_CATEGORY and ANSWER (play/actions.py).
The same wake-up that applies the lobby's deadlines runs out the question timer and
passes the turn of a player away too long.
"""

import asyncio
from datetime import datetime, timezone

from channels.db import database_sync_to_async
from channels.generic.websocket import AsyncJsonWebsocketConsumer
from django.utils import timezone as django_timezone

from play import actions, rooms
from play.events import broadcast_async, event_message, group_name, messages_for
from play.models import Room
from play.serializers import room_snapshot

# A socket that has not identified itself by then is closed.
IDENTIFY_WITHIN_SECONDS = 15
# Close codes (4000–4999 belong to the application). After ROOM_ENDED or REFUSED the
# client does not reconnect; after IDENTIFY_TIMEOUT (its first message never came, e.g. a
# phone that lost signal at that moment) it simply tries again.
CLOSE_ROOM_ENDED = 4000
CLOSE_REFUSED = 4003
CLOSE_IDENTIFY_TIMEOUT = 4008


def server_time() -> str:
    return datetime.now(timezone.utc).isoformat(timespec='milliseconds').replace('+00:00', 'Z')


class HealthConsumer(AsyncJsonWebsocketConsumer):
    async def connect(self):
        await self.accept()
        await self.send_json({'type': 'hello', 'status': 'ok', 'server_time': server_time()})

    async def receive_json(self, content, **kwargs):
        if isinstance(content, dict) and content.get('type') == 'ping':
            await self.send_json({'type': 'pong', 'id': content.get('id'), 'server_time': server_time()})
        else:
            await self.send_json({'type': 'error', 'code': 'unknown_message'})

    async def receive(self, text_data=None, bytes_data=None, **kwargs):
        # Not JSON (or binary): an error message, never a crash.
        try:
            await super().receive(text_data=text_data, bytes_data=bytes_data, **kwargs)
        except ValueError:
            await self.send_json({'type': 'error', 'code': 'invalid_json'})


# --- Rooms: database work in a worker thread ---------------------------------------------


@database_sync_to_async
def run(operation, code, *args):
    """Overdue deadlines first (their own transaction), then the room service."""
    now = django_timezone.now()
    found = rooms.find_room(code, now)
    return found, operation(code, *args, now)


@database_sync_to_async
def run_game_command(code, participant_id, name, payload):
    """
    As `run`, for a game command; a refusal is returned rather than raised, so whatever
    expired first (e.g. the question timer before a late answer: time_up) still reaches
    every device.
    """
    now = django_timezone.now()
    found = rooms.find_room(code, now)
    try:
        return found, actions.act(code, participant_id, name, payload, now), None
    except rooms.RoomError as error:
        return found, None, error


@database_sync_to_async
def messages(change, actor=None):
    return messages_for(change, actor)


@database_sync_to_async
def snapshot_of(code):
    return room_snapshot(Room.objects.get(code=code))


@database_sync_to_async
def deadline_of(code):
    room = Room.objects.filter(code=code).first()
    return rooms.next_deadline(room) if room else None


@database_sync_to_async
def expire_now(code):
    try:
        return rooms.find_room(code, django_timezone.now())
    except rooms.RoomError:
        return None


@database_sync_to_async
def heartbeat(channel_name):
    return rooms.heartbeat(channel_name, django_timezone.now())


@database_sync_to_async
def disconnected(channel_name):
    return rooms.disconnect(channel_name, django_timezone.now())


class RoomConsumer(AsyncJsonWebsocketConsumer):
    async def connect(self):
        self.code = rooms.normalise_code(self.scope['url_route']['kwargs']['code'])
        self.participant_id = None
        # This socket's own credential, kept to identify it again (see `beat`).
        self.token = None
        self.wakeup = None
        self.identify_timer = None
        if self.code is None:
            await self.close(code=CLOSE_REFUSED)
            return
        await self.accept()
        self.identify_timer = asyncio.get_running_loop().call_later(IDENTIFY_WITHIN_SECONDS, self._identify_timeout)

    def _identify_timeout(self):
        if self.participant_id is None:
            asyncio.ensure_future(self.close(code=CLOSE_IDENTIFY_TIMEOUT))

    async def disconnect(self, code):
        if self.identify_timer:
            self.identify_timer.cancel()
        if self.wakeup:
            self.wakeup.cancel()
        if self.participant_id is None:
            return
        self.participant_id = None
        await self.channel_layer.group_discard(group_name(self.code), self.channel_name)
        await self.announce(await disconnected(self.channel_name))

    async def receive(self, text_data=None, bytes_data=None, **kwargs):
        # Not JSON (or binary): an error message, never a crash.
        try:
            await super().receive(text_data=text_data, bytes_data=bytes_data, **kwargs)
        except ValueError:
            await self.send_json({'type': 'error', 'code': 'invalid_json'})

    async def receive_json(self, content, **kwargs):
        if not isinstance(content, dict) or content.get('type') != 'command':
            await self.send_json({'type': 'error', 'code': 'unknown_message'})
            return
        name = content.get('name')
        request_id = content.get('request_id')
        payload = content.get('payload') if isinstance(content.get('payload'), dict) else {}
        try:
            if name == 'IDENTIFY':
                await self.identify(payload.get('token'))
            elif self.participant_id is None:
                raise rooms.RoomError('not_identified')
            elif name == 'HEARTBEAT':
                if not await self.beat():
                    return
            elif name == 'START':
                found, change = await run(rooms.start_game, self.code, self.participant_id)
                await self.announce(found)
                await self.announce(change, actor=self.participant_id)
            elif name in actions.COMMANDS:
                found, change, refused = await run_game_command(self.code, self.participant_id, name, payload)
                await self.announce(found)
                if refused:
                    raise refused
                await self.announce(change, actor=self.participant_id)
            else:
                raise rooms.RoomError('unknown_command')
        except rooms.RoomError as error:
            await self.send_json({'type': 'error', 'request_id': request_id, 'code': error.code})
            if name == 'IDENTIFY' and self.participant_id is None:
                await self.close(code=CLOSE_REFUSED)
            return
        await self.send_json({'type': 'ack', 'request_id': request_id, 'server_time': server_time()})

    def identify_as_account(self, code, token, channel_name, now):
        """rooms.identify with this socket's signed-in account (from the session cookie),
        read in the worker thread: a token given to an account works only while signed in
        to it (2026-11-26)."""
        user = self.scope.get('user')
        account = user if user is not None and user.is_authenticated else None
        return rooms.identify(code, token, channel_name, now, user=account)

    async def identify(self, token):
        if self.participant_id is not None:
            return
        found, (change, me) = await run(self.identify_as_account, self.code, token, self.channel_name)
        self.participant_id = me.pk
        self.token = token
        self.identify_timer.cancel()
        await self.channel_layer.group_add(group_name(self.code), self.channel_name)
        # This device first gets the room as it is, and who it is in it.
        await self.send_json(event_message('STATE_SNAPSHOT', {'you': me.pk}, await snapshot_of(self.code)))
        await self.announce(found)
        await self.announce(change, actor=me.pk)
        await self.schedule_wakeup()

    async def beat(self) -> bool:
        """
        A heartbeat. If the server had given this socket up as stale (nothing heard for
        60 s, e.g. a phone briefly offline) yet it is alive, it is identified again: back as
        connected, or closed if its seat is gone meanwhile. False when closed.
        """
        change = await heartbeat(self.channel_name)
        if change is not None:
            await self.announce(change)
            return True
        try:
            found, (change, me) = await run(self.identify_as_account, self.code, self.token, self.channel_name)
        except rooms.RoomError as error:
            self.participant_id = None
            await self.channel_layer.group_discard(group_name(self.code), self.channel_name)
            await self.send_json({'type': 'error', 'code': error.code})
            await self.close(code=CLOSE_REFUSED)
            return False
        await self.announce(found)
        await self.announce(change, actor=me.pk)
        return True

    async def announce(self, change, actor=None):
        """Tell every device of the room (this one included) what changed."""
        if change is None or not change.events:
            return
        await broadcast_async(change.room.code, await messages(change, actor))

    async def room_event(self, event):
        message = event['message']
        await self.send_json(message)
        mine = message['payload'].get('participant_id') == self.participant_id
        if message['state']['status'] == 'closed' or (message['name'] == 'PLAYER_LEFT' and mine):
            # This device is no longer in the room: nothing more to listen to.
            if self.wakeup:
                self.wakeup.cancel()
            self.participant_id = None
            await self.channel_layer.group_discard(group_name(self.code), self.channel_name)
            await disconnected(self.channel_name)
            await self.close(code=CLOSE_ROOM_ENDED)
            return
        await self.schedule_wakeup()

    async def schedule_wakeup(self):
        """Wake up at the room's next deadline and apply it (idempotent, C1-7)."""
        if self.wakeup:
            self.wakeup.cancel()
        deadline = await deadline_of(self.code)
        if deadline is None:
            return
        delay = max(0.0, (deadline - django_timezone.now()).total_seconds()) + 0.5
        self.wakeup = asyncio.ensure_future(self._wake(delay))

    async def _wake(self, delay):
        await asyncio.sleep(delay)
        # Done waiting: rescheduling below must not cancel this running task.
        self.wakeup = None
        await self.announce(await expire_now(self.code))
        if self.participant_id is not None and self.wakeup is None:
            await self.schedule_wakeup()
