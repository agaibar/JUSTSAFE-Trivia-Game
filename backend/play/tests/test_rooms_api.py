"""Rooms API (play/views.py): create, preview, join, leave — guests and accounts."""

from django.test import override_settings
from django.utils import timezone

from accounts.tests.helpers import ApiTestCase, BrowserClient
from play import rooms
from play.models import Participant, Room
from play.tests.helpers import connect

TRIVIA = {'game_type': 'trivia', 'seats': 2, 'difficulty': 'basic', 'time_per_question': 30}
QUIZ = {
    'game_type': 'quiz',
    'seats': 3,
    'difficulty': 'both',
    'time_per_question': None,
    'questions_per_player': 10,
    'category_ids': ['climate-science', 'extreme-weather'],
}


class RoomsApiTests(ApiTestCase):
    def create(self, client=None, config=TRIVIA, name='Host'):
        return (client or BrowserClient()).post(
            '/api/rooms/', {'display_name': name, 'config': config}, format='json'
        )

    def join(self, code, name='Ana', client=None, token=None):
        body = {'display_name': name, **({'token': token} if token else {})}
        return (client or BrowserClient()).post(f'/api/rooms/{code}/join/', body, format='json')

    def test_a_guest_creates_a_room_without_an_account(self):
        response = self.create()
        self.assertEqual(response.status_code, 201, response.content)
        data = response.json()
        self.assertEqual(data['room']['status'], 'lobby')
        self.assertEqual(data['room']['players'][0]['is_host'], True)
        self.assertEqual(data['room']['players'][0]['has_account'], False)
        self.assertTrue(data['token'])
        self.assertEqual(
            data['room']['config'],
            {**TRIVIA, 'next_question': 'manual', 'facilitated': False, 'parts_per_piece': 2},
        )

    def test_the_join_link_uses_the_configured_frontend_address(self):
        room = self.create().json()['room']
        self.assertEqual(room['join_url'], f'http://frontend.test/#join/{room["code"]}')
        # The development LAN address and a production domain come from the same setting.
        for frontend in ('http://192.168.1.134:5199/', 'https://play.example.org'):
            with self.subTest(frontend=frontend), override_settings(FRONTEND_URL=frontend):
                room = self.create().json()['room']
                self.assertEqual(room['join_url'], f'{frontend.rstrip("/")}/#join/{room["code"]}')

    def test_a_signed_in_creator_creates_a_room_with_the_token_the_api_gave(self):
        # 2026-12-09: a signed-in POST /rooms/ is CSRF-checked (a guest's is not); the
        # deployment answered 403 when the token came from another application's cookie.
        host = self.signed_in('host@example.org')
        host.cookies['csrftoken'] = 'x' * 32
        response = self.create(client=host)
        self.assertEqual(response.status_code, 201, response.content)
        self.assertEqual(response.json()['room']['players'][0]['has_account'], True)

    def test_a_signed_in_creator_without_the_current_token_is_refused_as_csrf(self):
        host = self.signed_in('host@example.org')
        response = host.post(
            '/api/rooms/', {'display_name': 'Host', 'config': TRIVIA}, format='json', HTTP_X_CSRFTOKEN='x' * 32
        )
        self.assertEqual(response.status_code, 403)
        self.assertTrue(response.json()['detail'].startswith('CSRF Failed'))
        self.assertFalse(Room.objects.exists())

    def test_a_signed_in_creator_and_player_are_linked_to_their_accounts(self):
        host = self.signed_in('host@example.org')
        code = self.create(client=host).json()['room']['code']
        ana = self.signed_in('ana@example.org')
        data = self.join(code, client=ana).json()
        self.assertEqual([p['has_account'] for p in data['room']['players']], [True, True])
        # The same account joining again (another device, no token): refused, no duplicate.
        again = self.join(code, 'Other name', client=ana)
        self.assertEqual(again.status_code, 409)
        self.assertEqual(again.json()['code'], 'account_in_room')
        self.assertEqual(Participant.objects.filter(room__code=code).count(), 2)

    # The same account twice in one room (2026-11-26): checked by the account, never by a
    # name; the other ways in stay open.
    def test_an_account_already_in_the_room_cannot_join_it_again(self):
        laptop = self.signed_in('adrian@example.org')
        created = self.create(config={**TRIVIA, 'seats': 4}, client=laptop, name='Adrian').json()
        code = created['room']['code']
        # The same account on another device (its own session, no token): refused.
        phone = BrowserClient()
        self.assertEqual(phone.login(email='adrian@example.org').status_code, 200)
        refused = self.join(code, 'Someone else', client=phone)
        self.assertEqual(refused.status_code, 409)
        self.assertEqual(refused.json()['code'], 'account_in_room')
        self.assertEqual(
            refused.json()['detail'], 'This account is already in this game. Use another account or join as a guest.'
        )
        # Another account: in.
        other = self.join(code, 'Bea', client=self.signed_in('bea@example.org'))
        self.assertEqual(other.status_code, 200)
        # A guest, even with the same name as the account's player: in.
        guest = self.join(code, 'Adrian')
        self.assertEqual(guest.status_code, 200)
        players = guest.json()['room']['players']
        self.assertEqual([p['has_account'] for p in players], [True, True, False])
        self.assertEqual(Participant.objects.filter(room__code=code).count(), 3)

    def test_signed_out_the_device_joins_as_a_guest(self):
        host = self.create(config={**TRIVIA, 'seats': 3}).json()
        code = host['room']['code']
        device = self.signed_in('adrian@example.org')
        mine = self.join(code, 'Adrian', client=device).json()
        # Sign out on this device, then join again with the token it kept.
        self.assertEqual(device.post('/api/auth/logout/').status_code, 204)
        again = self.join(code, 'Guest', client=device, token=mine['token'])
        self.assertEqual(again.status_code, 200)
        data = again.json()
        self.assertNotEqual(data['participant_id'], mine['participant_id'])
        self.assertNotEqual(data['token'], mine['token'])
        me = next(p for p in data['room']['players'] if p['id'] == data['participant_id'])
        self.assertEqual((me['has_account'], me['name']), (False, 'Guest'))
        self.assertIsNone(Participant.objects.get(pk=data['participant_id']).user)

    def test_the_config_is_validated(self):
        bad = [
            {**TRIVIA, 'seats': 1},
            {**TRIVIA, 'seats': 5},
            {**TRIVIA, 'game_type': 'bingo'},
            {**TRIVIA, 'time_per_question': 45},
            {**QUIZ, 'category_ids': []},
            {k: v for k, v in QUIZ.items() if k != 'questions_per_player'},
        ]
        for config in bad:
            with self.subTest(config=config):
                self.assertEqual(self.create(config=config).status_code, 400)
        quiz = self.create(config=QUIZ).json()['room']['config']
        self.assertEqual(quiz['category_ids'], QUIZ['category_ids'])
        self.assertEqual(quiz['questions_per_player'], 10)

    def test_a_facilitated_room_has_its_creator_as_facilitator(self):
        data = self.create(config={**TRIVIA, 'facilitated': True}, name='Lucía').json()
        self.assertTrue(data['room']['config']['facilitated'])
        self.assertEqual(data['room']['players'][0]['role'], 'facilitator')
        self.assertEqual(data['room']['player_count'], 0)

    def remove(self, code, token, participant_id):
        return BrowserClient().post(
            f'/api/rooms/{code}/remove/', {'token': token, 'participant_id': participant_id}, format='json'
        )

    def test_the_host_removes_a_player_from_the_lobby(self):
        created = self.create().json()
        code, host_token = created['room']['code'], created['token']
        ana = self.join(code).json()
        response = self.remove(code, host_token, ana['participant_id'])
        self.assertEqual(response.status_code, 200, response.content)
        self.assertEqual(response.json(), {'status': 'lobby'})
        self.assertFalse(Participant.objects.filter(pk=ana['participant_id']).exists())

    def test_removing_is_refused_with_plain_reasons(self):
        created = self.create().json()
        code, host_token = created['room']['code'], created['token']
        ana = self.join(code).json()
        not_host = self.remove(code, ana['token'], created['participant_id'])
        self.assertEqual((not_host.status_code, not_host.json()['code']), (403, 'not_host'))
        gone = self.remove(code, host_token, 999999)
        self.assertEqual((gone.status_code, gone.json()['code']), (404, 'not_in_room'))
        self.assertEqual(self.remove(code, host_token, 'Ana').status_code, 400)
        room = Room.objects.get(code=code)
        connect(room, host_token, 'chan-0')
        connect(room, ana['token'], 'chan-1')
        rooms.start_game(code, created['participant_id'], timezone.now())
        started = self.remove(code, host_token, ana['participant_id'])
        self.assertEqual((started.status_code, started.json()['code']), (409, 'started'))

    def test_names_are_required_and_limited(self):
        for name in ('', '   ', 'x' * 21):
            with self.subTest(name=name):
                self.assertEqual(self.create(name=name).status_code, 400)
        data = self.create(name='  Ana   María ').json()
        self.assertEqual(data['room']['players'][0]['name'], 'Ana María')

    def test_preview_says_whether_a_room_can_be_joined(self):
        code = self.create().json()['room']['code']
        preview = BrowserClient().get(f'/api/rooms/{code.lower()}/').json()
        self.assertEqual((preview['joinable'], preview['player_count'], preview['seats']), ('open', 1, 2))
        self.assertNotIn('players', preview)
        self.join(code)
        self.assertEqual(BrowserClient().get(f'/api/rooms/{code}/').json()['joinable'], 'full')
        missing = BrowserClient().get('/api/rooms/K7M4RX/')
        self.assertEqual(missing.status_code, 404)
        self.assertEqual(missing.json()['code'], 'not_found')

    def test_refusals_have_a_code_and_plain_words(self):
        created = self.create().json()
        code = created['room']['code']
        joined = self.join(code).json()
        full = self.join(code, 'Pablo')
        self.assertEqual((full.status_code, full.json()['code']), (409, 'full'))
        room = Room.objects.get(code=code)
        connect(room, created['token'], 'chan-host', timezone.now())
        connect(room, joined['token'], 'chan-ana', timezone.now())
        rooms.start_game(code, created['participant_id'], timezone.now())
        started = self.join(code, 'Late')
        self.assertEqual(started.status_code, 409)
        self.assertEqual(
            started.json(), {'code': 'started', 'detail': 'This game has already started. New players cannot join.'}
        )

    def test_leave_frees_the_seat_and_the_host_leaving_closes_the_room(self):
        created = self.create().json()
        code = created['room']['code']
        token = self.join(code).json()['token']
        response = BrowserClient().post(f'/api/rooms/{code}/leave/', {'token': token}, format='json')
        self.assertEqual(response.json(), {'status': 'lobby'})
        self.assertEqual(self.join(code, 'Pablo').status_code, 200)
        response = BrowserClient().post(f'/api/rooms/{code}/leave/', {'token': created['token']}, format='json')
        self.assertEqual(response.json(), {'status': 'closed'})
        closed = self.join(code, 'Leo')
        self.assertEqual(closed.json()['detail'], 'This room is no longer available.')

    def test_leave_needs_a_real_token(self):
        code = self.create().json()['room']['code']
        response = BrowserClient().post(f'/api/rooms/{code}/leave/', {'token': 'forged'}, format='json')
        self.assertEqual(response.status_code, 403)

    def test_creating_and_joining_are_throttled(self):
        client = BrowserClient()
        statuses = [self.create(client=client).status_code for _ in range(31)]
        self.assertEqual(statuses[-1], 429)
