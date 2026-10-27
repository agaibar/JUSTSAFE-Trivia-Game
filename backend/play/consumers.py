"""
WebSocket consumers (transport only: no game logic here).

C0: `ws/health/` — proves the realtime path end to end (browser → Vite proxy → Daphne →
Channels): on connect the server says hello with its time; every `ping` gets a `pong`
with the same id and the server time; anything else gets an error message; the client
closes when done. No rooms, no identity.
"""

from datetime import datetime, timezone

from channels.generic.websocket import AsyncJsonWebsocketConsumer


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
