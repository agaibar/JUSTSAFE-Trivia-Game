from datetime import datetime

from channels.routing import URLRouter
from channels.security.websocket import AllowedHostsOriginValidator
from channels.testing import WebsocketCommunicator
from django.test import TestCase, override_settings

from config.asgi import application
from play.routing import websocket_urlpatterns

ALLOWED = [(b'origin', b'http://localhost:5199')]


def socket(headers=ALLOWED, path='/ws/health/'):
    return WebsocketCommunicator(application, path, headers=headers)


def is_server_time(value):
    return isinstance(value, str) and value.endswith('Z') and datetime.fromisoformat(value.replace('Z', '+00:00'))


class HealthSocketTests(TestCase):
    async def test_connects_and_says_hello_with_the_server_time(self):
        ws = socket()
        connected, _ = await ws.connect()
        self.assertTrue(connected)
        hello = await ws.receive_json_from()
        self.assertEqual((hello['type'], hello['status']), ('hello', 'ok'))
        self.assertTrue(is_server_time(hello['server_time']))
        await ws.disconnect()

    async def test_answers_every_ping_with_its_id(self):
        ws = socket()
        await ws.connect()
        await ws.receive_json_from()
        for ping_id in (1, 'abc'):
            await ws.send_json_to({'type': 'ping', 'id': ping_id})
            pong = await ws.receive_json_from()
            self.assertEqual((pong['type'], pong['id']), ('pong', ping_id))
            self.assertTrue(is_server_time(pong['server_time']))
        await ws.disconnect()

    async def test_unknown_or_invalid_messages_get_an_error_not_a_crash(self):
        ws = socket()
        await ws.connect()
        await ws.receive_json_from()
        await ws.send_json_to({'type': 'roll'})
        self.assertEqual(await ws.receive_json_from(), {'type': 'error', 'code': 'unknown_message'})
        await ws.send_to(text_data='not json')
        self.assertEqual(await ws.receive_json_from(), {'type': 'error', 'code': 'invalid_json'})
        # Still alive afterwards.
        await ws.send_json_to({'type': 'ping', 'id': 7})
        self.assertEqual((await ws.receive_json_from())['type'], 'pong')
        await ws.disconnect()

    async def test_closes_cleanly(self):
        ws = socket()
        await ws.connect()
        await ws.receive_json_from()
        await ws.disconnect()
        self.assertTrue(await ws.receive_nothing())

    async def test_refuses_pages_from_other_origins(self):
        for headers in ([(b'origin', b'http://evil.example')], []):
            with self.subTest(headers=headers):
                connected, _ = await socket(headers=headers).connect()
                self.assertFalse(connected)

    async def test_accepts_the_lan_address_when_it_is_an_allowed_host(self):
        # The Origin check reads ALLOWED_HOSTS when the server starts: the LAN address must
        # be configured before starting Django (scripts/lan-dev.ps1 does it).
        lan = [(b'origin', b'http://192.168.0.238:5199')]
        with override_settings(ALLOWED_HOSTS=['localhost', '192.168.0.238']):
            app = AllowedHostsOriginValidator(URLRouter(websocket_urlpatterns))
        connected, _ = await WebsocketCommunicator(app, '/ws/health/', headers=lan).connect()
        self.assertTrue(connected)
        with override_settings(ALLOWED_HOSTS=['localhost']):
            app = AllowedHostsOriginValidator(URLRouter(websocket_urlpatterns))
        refused, _ = await WebsocketCommunicator(app, '/ws/health/', headers=lan).connect()
        self.assertFalse(refused)
