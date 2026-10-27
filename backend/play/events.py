"""
Room events to every device of a room (MULTIPLAYER_TECHNICAL_DESIGN.md §12): the transport
side of play/rooms.py. Each event carries the full snapshot; clients render from the
snapshot and use the event name for announcements.

Delivery goes through the channel layer (in memory, or Redis with REDIS_URL), so it reaches
sockets held by any server process.
"""

from datetime import datetime, timezone

from asgiref.sync import async_to_sync
from channels.layers import get_channel_layer

from play.rooms import Change
from play.serializers import room_snapshot


def group_name(code: str) -> str:
    return f'room.{code}'


def server_time(now: datetime | None = None) -> str:
    moment = now or datetime.now(timezone.utc)
    return moment.astimezone(timezone.utc).isoformat(timespec='milliseconds').replace('+00:00', 'Z')


def event_message(name: str, payload: dict, snapshot: dict, actor: int | None = None) -> dict:
    return {
        'type': 'event',
        'name': name,
        'version': snapshot['version'],
        'server_time': server_time(),
        'actor': actor,
        'payload': payload,
        'state': snapshot,
    }


def messages_for(change: Change | None, actor: int | None = None) -> list[dict]:
    """The change's events, each with the room's snapshot after the whole change."""
    if change is None or not change.events:
        return []
    snapshot = room_snapshot(change.room)
    return [event_message(name, payload, snapshot, actor) for name, payload in change.events]


async def broadcast_async(code: str, messages: list[dict]) -> None:
    layer = get_channel_layer()
    for message in messages:
        await layer.group_send(group_name(code), {'type': 'room.event', 'message': message})


def broadcast(change: Change | None, actor: int | None = None) -> None:
    """From synchronous code (the REST views)."""
    messages = messages_for(change, actor)
    if messages:
        async_to_sync(broadcast_async)(change.room.code, messages)
