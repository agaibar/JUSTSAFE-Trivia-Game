"""Room services (play/rooms.py): the lobby's rules, with a fixed clock."""

from django.db import IntegrityError
from django.test import TestCase

from play import rooms
from play.models import CloseReason, Connection, Participant, Presence, Room, RoomStatus
from play.rooms import RoomError
from play.serializers import room_snapshot
from play.tests.helpers import T0, at, connect, lobby, presence_of, trivia_config, user


class RoomCodeTests(TestCase):
    def test_codes_are_six_unambiguous_characters(self):
        for _ in range(200):
            code = rooms.generate_code()
            self.assertEqual(len(code), 6)
            self.assertTrue(set(code) <= set(rooms.CODE_ALPHABET))
        self.assertFalse(set('B8I1O0S5Z') & set(rooms.CODE_ALPHABET))

    def test_typed_codes_ignore_case_spaces_and_dashes(self):
        self.assertEqual(rooms.normalise_code(' k7m-4rx '), 'K7M4RX')
        for impossible in ('K7M4R', 'K7M4RXX', 'K7M4R0', 'ABCDEF'):
            self.assertIsNone(rooms.normalise_code(impossible))

    def test_a_code_collision_is_retried_with_a_new_code(self):
        room, _, _ = rooms.create_room(trivia_config(), 'Host', None, T0)
        codes = iter([room.code, 'K7M4RX'])
        original = rooms.generate_code
        rooms.generate_code = lambda: next(codes)
        try:
            second, _, _ = rooms.create_room(trivia_config(), 'Host', None, T0)
        finally:
            rooms.generate_code = original
        self.assertEqual(second.code, 'K7M4RX')

    def test_codes_are_unique_among_all_rooms_even_closed_ones(self):
        room, _, _ = rooms.create_room(trivia_config(), 'Host', None, T0)
        Room.objects.filter(pk=room.pk).update(status=RoomStatus.CLOSED)
        with self.assertRaises(IntegrityError):
            Room.objects.create(code=room.code, game_type='trivia', config=trivia_config())


class CreateRoomTests(TestCase):
    def test_a_new_room_is_a_lobby_with_its_host_as_first_player(self):
        room, host, token = rooms.create_room(trivia_config(seats=3), 'Ana', None, T0)
        self.assertEqual(room.status, RoomStatus.LOBBY)
        self.assertEqual(room.seats, 3)
        self.assertTrue(host.is_host)
        self.assertEqual(host.role, 'player')
        self.assertEqual(rooms.players(room).count(), 1)
        self.assertEqual(room.alone_since, T0)
        # The token is given once; only its hash is stored.
        self.assertNotEqual(host.token_hash, token)
        self.assertEqual(host.token_hash, rooms.hash_token(token))

    def test_a_signed_in_creator_is_linked_to_the_account(self):
        account = user()
        _, host, _ = rooms.create_room(trivia_config(), 'Ana', account, T0)
        self.assertEqual(host.user, account)


class JoinTests(TestCase):
    def test_join_takes_a_seat_and_the_host_is_no_longer_alone(self):
        room, _, _ = rooms.create_room(trivia_config(seats=3), 'Host', None, T0)
        change, ana, token = rooms.join_room(room.code, 'Ana', None, None, at(5))
        self.assertEqual(change.events, [('PLAYER_JOINED', {'participant_id': ana.pk})])
        self.assertEqual(change.room.version, room.version + 1)
        self.assertIsNone(change.room.alone_since)
        self.assertFalse(ana.is_host)
        self.assertIsNone(ana.user)

    def test_capacity_is_the_configured_number_of_players(self):
        room, _ = lobby(seats=2, names=('Host', 'Ana'))
        with self.assertRaises(RoomError) as refused:
            rooms.join_room(room.code, 'Pablo', None, None, T0)
        self.assertEqual(refused.exception.code, 'full')
        self.assertEqual(rooms.players(room).count(), 2)

    def test_unknown_or_malformed_codes_are_not_found(self):
        for code in ('K7M4RX', 'nope', ''):
            with self.assertRaises(RoomError) as refused:
                rooms.join_room(code, 'Ana', None, None, T0)
            self.assertEqual(refused.exception.code, 'not_found')

    def test_nobody_new_joins_after_the_start(self):
        room, _ = lobby()
        rooms.start_game(room.code, room.participants.get(is_host=True).pk, T0)
        with self.assertRaises(RoomError) as refused:
            rooms.join_room(room.code, 'Late', None, None, T0)
        self.assertEqual(refused.exception.code, 'started')

    def test_nobody_joins_a_closed_room(self):
        room, tokens = lobby(seats=3)
        rooms.leave_room(room.code, tokens[0], T0)
        with self.assertRaises(RoomError) as refused:
            rooms.join_room(room.code, 'Late', None, None, T0)
        self.assertEqual(refused.exception.code, 'closed')

    def test_duplicate_names_are_allowed_and_labelled(self):
        room, _, _ = rooms.create_room(trivia_config(seats=4), 'María', None, T0)
        for i, name in enumerate(['Ana', 'maría', 'María ']):
            rooms.join_room(room.code, name, None, None, at(i + 1))
        room.refresh_from_db()
        snapshot = room_snapshot(room)
        self.assertEqual([p['label'] for p in snapshot['players']], ['María (A)', 'Ana', 'maría (B)', 'María (C)'])
        # Names are kept as typed; participants stay distinct.
        self.assertEqual(len({p['id'] for p in snapshot['players']}), 4)
        self.assertEqual(snapshot['players'][2]['name'], 'maría')


class IdentityTests(TestCase):
    def test_the_same_device_resumes_its_participant(self):
        room, tokens = lobby(seats=3)
        change, again, token = rooms.join_room(room.code, 'Ana again', None, tokens[1], T0)
        self.assertEqual(again.display_name, 'Ana')
        self.assertEqual(token, tokens[1])
        self.assertEqual(change.events, [])
        self.assertEqual(rooms.players(room).count(), 2)

    def test_an_account_plays_once_in_a_room(self):
        account = user()
        room, _, _ = rooms.create_room(trivia_config(seats=3), 'Host', None, T0)
        _, first, token = rooms.join_room(room.code, 'Ana', account, None, T0)
        # Another device of the same account (no token, or not its token): refused, and
        # the account's participant keeps its device (2026-11-26).
        for other in (None, 'not-a-token'):
            with self.subTest(token=other), self.assertRaises(rooms.RoomError) as refused:
                rooms.join_room(room.code, 'Ana', account, other, at(1))
            self.assertEqual(refused.exception.code, 'account_in_room')
        self.assertEqual(rooms.participant_for_token(room, token).pk, first.pk)
        self.assertEqual(Participant.objects.filter(room=room, user=account).count(), 1)
        # Its own device (its token) still resumes it.
        _, again, same = rooms.join_room(room.code, 'Ana', account, token, at(2))
        self.assertEqual((again.pk, same), (first.pk, token))

    def test_an_accounts_token_is_not_used_once_signed_out(self):
        account = user()
        room, _, _ = rooms.create_room(trivia_config(seats=3), 'Host', None, T0)
        _, mine, token = rooms.join_room(room.code, 'Adrian', account, None, T0)
        # The same device, signed out (a guest now), joins again with the token it kept:
        # a new guest participant, never the account's.
        _, guest, guest_token = rooms.join_room(room.code, 'Guest', None, token, at(1))
        self.assertNotEqual(guest.pk, mine.pk)
        self.assertIsNone(guest.user)
        self.assertNotEqual(guest_token, token)
        # Its socket cannot be the account's participant either.
        with self.assertRaises(rooms.RoomError) as refused:
            rooms.identify(room.code, token, 'channel-x', at(2), user=None)
        self.assertEqual(refused.exception.code, 'not_participant')
        # Signed in to it again, the token is the account's once more.
        _, back = rooms.identify(room.code, token, 'channel-y', at(3), user=account)
        self.assertEqual(back.pk, mine.pk)

    def test_the_database_refuses_two_participants_for_one_account(self):
        account = user()
        room, _, _ = rooms.create_room(trivia_config(seats=3), 'Host', account, T0)
        with self.assertRaises(IntegrityError):
            Participant.objects.create(room=room, display_name='X', user=account, token_hash='x' * 64)

    def test_a_participant_rejoins_after_the_start(self):
        room, tokens = lobby()
        rooms.start_game(room.code, room.participants.get(is_host=True).pk, T0)
        _, ana, _ = rooms.join_room(room.code, 'Ana', None, tokens[1], at(1))
        self.assertEqual(ana.display_name, 'Ana')

    def test_a_guest_has_no_account(self):
        room, _ = lobby()
        self.assertFalse(room.participants.filter(user__isnull=False).exists())

    def test_wrong_tokens_are_not_participants(self):
        room, _ = lobby()
        for token in (None, '', 'forged', 123):
            self.assertIsNone(rooms.participant_for_token(room, token))
        with self.assertRaises(RoomError) as refused:
            rooms.identify(room.code, 'forged', 'chan-x', T0)
        self.assertEqual(refused.exception.code, 'not_participant')

    def test_a_token_only_works_in_its_own_room(self):
        room, tokens = lobby()
        other, _ = lobby()
        with self.assertRaises(RoomError):
            rooms.identify(other.code, tokens[1], 'chan-x', T0)


class PresenceTests(TestCase):
    def test_a_new_participant_is_connected_once_its_socket_identifies(self):
        room, tokens = lobby(connected=False)
        self.assertEqual(set(presence_of(room).values()), {Presence.DISCONNECTED})
        change, me = rooms.identify(room.code, tokens[1], 'chan-1', T0)
        self.assertEqual(change.events, [('PLAYER_CONNECTED', {'participant_id': me.pk})])
        self.assertEqual(me.presence, Presence.CONNECTED)

    def test_a_dropped_socket_then_a_reconnection(self):
        room, tokens = lobby(seats=3)
        change = rooms.disconnect('chan-1', at(1))
        ana = room.participants.get(display_name='Ana')
        self.assertEqual(change.events, [('PLAYER_DISCONNECTED', {'participant_id': ana.pk})])
        change, me = rooms.identify(room.code, tokens[1], 'chan-1b', at(10))
        self.assertEqual(me.pk, ana.pk)
        self.assertEqual(change.events, [('PLAYER_RECONNECTED', {'participant_id': ana.pk})])
        self.assertEqual(Participant.objects.filter(room=room).count(), 2)

    def test_two_sockets_of_one_participant_disconnected_only_when_both_close(self):
        room, tokens = lobby(seats=3)
        connect(room, tokens[1], 'chan-1-tab-2')
        self.assertEqual(rooms.disconnect('chan-1', at(1)).events, [])
        self.assertEqual(presence_of(room)['Ana'], Presence.CONNECTED)
        self.assertEqual(rooms.disconnect('chan-1-tab-2', at(2)).events[0][0], 'PLAYER_DISCONNECTED')

    def test_the_heartbeat_keeps_a_socket_fresh_and_stale_ones_disconnect(self):
        room, _ = lobby(seats=3)
        rooms.heartbeat('chan-0', at(50))
        change = rooms.expire(room, at(65))
        # Ana's socket was unseen for 65 s (stale); the host's heartbeat kept it alive.
        self.assertEqual(presence_of(room), {'Host': Presence.CONNECTED, 'Ana': Presence.DISCONNECTED})
        self.assertEqual([name for name, _ in change.events], ['PLAYER_DISCONNECTED'])
        self.assertFalse(Connection.objects.filter(channel_name='chan-1').exists())


class LeaveTests(TestCase):
    def test_leaving_the_lobby_frees_the_seat_at_once(self):
        room, tokens = lobby(seats=2)
        ana = room.participants.get(display_name='Ana')
        change = rooms.leave_room(room.code, tokens[1], at(1))
        self.assertEqual(change.events, [('PLAYER_LEFT', {'participant_id': ana.pk, 'reason': 'left'})])
        self.assertFalse(Participant.objects.filter(pk=ana.pk).exists())
        self.assertEqual(change.room.alone_since, at(1))
        # The free seat can be taken by someone else.
        _, pablo, _ = rooms.join_room(room.code, 'Pablo', None, None, at(2))
        self.assertEqual(rooms.players(room).count(), 2)

    def test_the_host_leaving_the_lobby_closes_the_room(self):
        room, tokens = lobby(seats=3)
        change = rooms.leave_room(room.code, tokens[0], at(1))
        self.assertEqual(change.events, [('ROOM_CLOSED', {'reason': CloseReason.HOST_LEFT})])
        self.assertEqual(change.room.status, RoomStatus.CLOSED)

    def test_leaving_after_the_start_keeps_the_participant_as_left(self):
        room, tokens = lobby()
        rooms.start_game(room.code, room.participants.get(is_host=True).pk, T0)
        change = rooms.leave_room(room.code, tokens[0], at(1))
        host = room.participants.get(is_host=True)
        self.assertEqual(host.presence, Presence.LEFT)
        self.assertEqual(change.room.status, RoomStatus.PLAYING)
        with self.assertRaises(RoomError) as refused:
            rooms.join_room(room.code, 'Host', None, tokens[0], at(2))
        self.assertEqual(refused.exception.code, 'left')

    def test_only_participants_can_leave(self):
        room, _ = lobby()
        with self.assertRaises(RoomError) as refused:
            rooms.leave_room(room.code, 'forged', T0)
        self.assertEqual(refused.exception.code, 'not_participant')


class StartTests(TestCase):
    def test_start_only_when_every_seat_is_held(self):
        room, _, token = rooms.create_room(trivia_config(seats=4), 'Host', None, T0)
        connect(room, token, 'chan-0')
        host = room.participants.get(is_host=True)
        for i, name in enumerate(['Ana', 'María', 'Pablo'], start=1):
            with self.assertRaises(RoomError) as refused:
                rooms.start_game(room.code, host.pk, T0)
            self.assertEqual(refused.exception.code, 'not_ready')
            _, _, t = rooms.join_room(room.code, name, None, None, T0)
            connect(room, t, f'chan-{i}')
        change = rooms.start_game(room.code, host.pk, at(1))
        self.assertEqual(change.events, [('GAME_STARTED', {})])
        self.assertEqual(change.room.status, RoomStatus.PLAYING)
        self.assertEqual(change.room.started_at, at(1))

    def test_a_full_room_is_never_started_automatically(self):
        room, _ = lobby(seats=2)
        self.assertEqual(room.status, RoomStatus.LOBBY)
        self.assertTrue(rooms.is_ready(room))

    def test_becoming_full_and_connected_is_announced_as_ready(self):
        room, _, token = rooms.create_room(trivia_config(seats=2), 'Host', None, T0)
        connect(room, token, 'chan-0')
        _, _, ana = rooms.join_room(room.code, 'Ana', None, None, T0)
        change, me = rooms.identify(room.code, ana, 'chan-1', T0)
        self.assertEqual([name for name, _ in change.events], ['PLAYER_CONNECTED', 'ROOM_READY'])

    def test_the_host_waits_for_a_disconnected_player(self):
        room, _ = lobby(seats=2)
        rooms.disconnect('chan-1', at(1))
        with self.assertRaises(RoomError) as refused:
            rooms.start_game(room.code, room.participants.get(is_host=True).pk, at(2))
        self.assertEqual(refused.exception.code, 'not_ready')

    def test_only_the_host_can_start(self):
        room, _ = lobby(seats=2)
        ana = room.participants.get(display_name='Ana')
        with self.assertRaises(RoomError) as refused:
            rooms.start_game(room.code, ana.pk, T0)
        self.assertEqual(refused.exception.code, 'not_host')

    def test_seats_follow_the_join_order_host_first(self):
        room, _ = lobby(seats=3, names=('Host', 'Ana', 'Pablo'))
        rooms.start_game(room.code, room.participants.get(is_host=True).pk, T0)
        self.assertEqual(
            list(room.participants.order_by('seat').values_list('display_name', 'seat')),
            [('Host', 1), ('Ana', 2), ('Pablo', 3)],
        )

    def test_a_started_room_cannot_start_again(self):
        room, _ = lobby()
        host = room.participants.get(is_host=True)
        rooms.start_game(room.code, host.pk, T0)
        with self.assertRaises(RoomError) as refused:
            rooms.start_game(room.code, host.pk, T0)
        self.assertEqual(refused.exception.code, 'started')


class FacilitatorLobbyTests(TestCase):
    """Facilitator mode (B9): the creator runs the session from an extra device, with no seat."""

    def facilitated(self, seats=2):
        room, host, token = rooms.create_room(trivia_config(seats, facilitated=True), 'Lucía', None, T0)
        connect(room, token, 'chan-0')
        return room, host, token

    def test_the_creator_is_the_facilitator_and_takes_no_seat(self):
        room, host, _ = self.facilitated()
        self.assertTrue(host.is_host)
        self.assertEqual(host.role, 'facilitator')
        self.assertIsNone(host.seat)
        self.assertEqual(rooms.players(room).count(), 0)
        snapshot = room_snapshot(room)
        self.assertEqual(snapshot['player_count'], 0)
        self.assertTrue(snapshot['config']['facilitated'])
        self.assertEqual(snapshot['players'][0]['role'], 'facilitator')

    def test_the_seats_are_all_for_players(self):
        room, _, _ = self.facilitated(seats=2)
        for i, name in enumerate(['Ana', 'Pablo'], start=1):
            _, _, token = rooms.join_room(room.code, name, None, None, T0)
            connect(room, token, f'chan-{i}')
        self.assertTrue(rooms.is_ready(room))
        with self.assertRaises(RoomError) as refused:
            rooms.join_room(room.code, 'María', None, None, T0)
        self.assertEqual(refused.exception.code, 'full')

    def test_the_facilitator_leaving_the_lobby_closes_the_room(self):
        room, _, token = self.facilitated()
        rooms.join_room(room.code, 'Ana', None, None, T0)
        change = rooms.leave_room(room.code, token, at(1))
        self.assertEqual(change.events, [('ROOM_CLOSED', {'reason': CloseReason.HOST_LEFT})])


class RemoveTests(TestCase):
    """The host removes a player who joined by mistake (B9): lobby only, no block list."""

    def test_the_host_removes_a_player_and_the_seat_is_free_at_once(self):
        room, tokens = lobby(seats=2)
        ana = room.participants.get(display_name='Ana')
        self.assertTrue(rooms.is_ready(room))
        change = rooms.remove_player(room.code, tokens[0], ana.pk, at(1))
        self.assertEqual(change.events, [('PLAYER_LEFT', {'participant_id': ana.pk, 'reason': 'removed'})])
        self.assertFalse(Participant.objects.filter(pk=ana.pk).exists())
        self.assertFalse(Connection.objects.filter(participant_id=ana.pk).exists())
        self.assertFalse(rooms.is_ready(change.room))
        self.assertEqual(change.room.alone_since, at(1))
        self.assertEqual(change.room.status, RoomStatus.LOBBY)

    def test_a_removed_player_can_join_again_with_the_code(self):
        room, tokens = lobby(seats=2)
        ana = room.participants.get(display_name='Ana')
        rooms.remove_player(room.code, tokens[0], ana.pk, at(1))
        # Its old token is no longer a participant: the device joins as someone new.
        _, again, _ = rooms.join_room(room.code, 'Ana', None, tokens[1], at(2))
        self.assertNotEqual(again.pk, ana.pk)
        self.assertEqual(rooms.players(room).count(), 2)

    def test_the_facilitator_removes_players_too(self):
        room, _, token = rooms.create_room(trivia_config(2, facilitated=True), 'Lucía', None, T0)
        _, ana, _ = rooms.join_room(room.code, 'Ana', None, None, T0)
        change = rooms.remove_player(room.code, token, ana.pk, at(1))
        self.assertEqual(change.events[0][1], {'participant_id': ana.pk, 'reason': 'removed'})
        self.assertEqual(rooms.players(room).count(), 0)

    def test_only_the_host_removes_and_never_itself(self):
        room, tokens = lobby(seats=3, names=('Host', 'Ana', 'Pablo'))
        host = room.participants.get(is_host=True)
        pablo = room.participants.get(display_name='Pablo')
        cases = [
            ('not_host', tokens[1], pablo.pk),
            ('not_participant', 'forged', pablo.pk),
            ('not_in_room', tokens[0], host.pk),
            ('not_in_room', tokens[0], 999999),
        ]
        for code, token, target in cases:
            with self.subTest(code=code, target=target):
                with self.assertRaises(RoomError) as refused:
                    rooms.remove_player(room.code, token, target, at(1))
                self.assertEqual(refused.exception.code, code)
        self.assertEqual(rooms.players(room).count(), 3)

    def test_a_player_of_another_room_is_not_in_this_room(self):
        room, tokens = lobby(seats=2)
        other, _ = lobby(seats=2, names=('Eva', 'Juan'))
        juan = other.participants.get(display_name='Juan')
        with self.assertRaises(RoomError) as refused:
            rooms.remove_player(room.code, tokens[0], juan.pk, at(1))
        self.assertEqual(refused.exception.code, 'not_in_room')
        self.assertTrue(Participant.objects.filter(pk=juan.pk).exists())

    def test_nobody_is_removed_once_the_game_started_or_the_room_closed(self):
        room, tokens = lobby(seats=2)
        ana = room.participants.get(display_name='Ana')
        rooms.start_game(room.code, room.participants.get(is_host=True).pk, T0)
        with self.assertRaises(RoomError) as refused:
            rooms.remove_player(room.code, tokens[0], ana.pk, at(1))
        self.assertEqual(refused.exception.code, 'started')
        closed, closed_tokens = lobby(seats=2, names=('Eva', 'Juan'))
        juan = closed.participants.get(display_name='Juan')
        rooms.leave_room(closed.code, closed_tokens[0], at(1))
        with self.assertRaises(RoomError) as refused:
            rooms.remove_player(closed.code, closed_tokens[0], juan.pk, at(2))
        self.assertEqual(refused.exception.code, 'closed')


class ExpiryTests(TestCase):
    def test_a_player_away_more_than_30_seconds_loses_the_seat(self):
        room, _ = lobby(seats=3)
        rooms.disconnect('chan-1', at(10))
        self.assertEqual(rooms.expire(room, at(39)).events, [])
        self.assertEqual(presence_of(room)['Ana'], Presence.DISCONNECTED)
        change = rooms.expire(room, at(40))
        self.assertEqual([(n, p['reason']) for n, p in change.events], [('PLAYER_LEFT', 'timeout')])
        self.assertNotIn('Ana', presence_of(room))
        self.assertEqual(change.room.alone_since, at(40))

    def test_a_released_player_coming_back_finds_the_room_open_and_can_join_again(self):
        room, tokens = lobby(seats=3)
        rooms.disconnect('chan-1', at(10))
        rooms.expire(room, at(40))
        # Its old token no longer belongs to the room: "not a participant", not "closed".
        with self.assertRaises(RoomError) as refused:
            rooms.identify(room.code, tokens[1], 'chan-1-back', at(45))
        self.assertEqual(refused.exception.code, 'not_participant')
        room.refresh_from_db()
        self.assertEqual(room.status, RoomStatus.LOBBY)
        # Joining again: a new place, the room goes on.
        _, again, new_token = rooms.join_room(room.code, 'Ana', None, tokens[1], at(46))
        self.assertNotEqual(new_token, tokens[1])
        self.assertEqual(rooms.players(room).count(), 2)

    def test_the_host_away_more_than_30_seconds_closes_the_lobby(self):
        room, _ = lobby(seats=3)
        rooms.disconnect('chan-0', at(10))
        change = rooms.expire(room, at(40))
        self.assertEqual(change.events[-1], ('ROOM_CLOSED', {'reason': CloseReason.HOST_GONE}))

    def test_a_lobby_with_the_host_alone_for_10_minutes_closes(self):
        room, _, token = rooms.create_room(trivia_config(), 'Host', None, T0)
        connect(room, token, 'chan-0')
        # The host's socket stays alive (heartbeats) but nobody joins.
        for second in range(0, 600, 20):
            rooms.heartbeat('chan-0', at(second))
        self.assertEqual(room.status, RoomStatus.LOBBY)
        change = rooms.expire(room, at(600))
        self.assertEqual(change.events, [('ROOM_CLOSED', {'reason': CloseReason.EXPIRED})])

    def test_the_10_minutes_restart_when_the_host_is_alone_again(self):
        room, tokens = lobby(seats=2)
        rooms.leave_room(room.code, tokens[1], at(500))
        for second in range(500, 1100, 20):
            rooms.heartbeat('chan-0', at(second))
        room.refresh_from_db()
        self.assertEqual(room.status, RoomStatus.LOBBY)
        self.assertEqual(rooms.expire(room, at(1100)).events[-1][0], 'ROOM_CLOSED')

    def test_expiry_is_idempotent(self):
        room, _ = lobby(seats=3)
        rooms.disconnect('chan-1', at(10))
        self.assertEqual(len(rooms.expire(room, at(45)).events), 1)
        version = Room.objects.get(pk=room.pk).version
        self.assertEqual(rooms.expire(room, at(46)).events, [])
        self.assertEqual(Room.objects.get(pk=room.pk).version, version)

    def test_find_room_applies_what_is_overdue(self):
        room, _ = lobby(seats=3)
        rooms.disconnect('chan-0', at(10))
        found = rooms.find_room(room.code, at(41))
        self.assertEqual(found.room.status, RoomStatus.CLOSED)

    def test_the_next_deadline_is_the_earliest_hold(self):
        room, _ = lobby(seats=3)
        rooms.disconnect('chan-1', at(10))
        room.refresh_from_db()
        self.assertEqual(rooms.next_deadline(room), at(40))

    def test_after_the_start_the_lobby_rules_never_apply(self):
        # A started game never closes or frees seats like the lobby: a player away too long
        # becomes INACTIVE (C2) and the game goes on with the others.
        room, _ = lobby()
        rooms.start_game(room.code, room.participants.get(is_host=True).pk, T0)
        rooms.disconnect('chan-0', at(1))
        rooms.expire(room, at(3600))
        room.refresh_from_db()
        self.assertEqual(room.status, RoomStatus.PLAYING)
        self.assertEqual(presence_of(room)['Host'], Presence.INACTIVE)
        self.assertEqual(rooms.players(room).count(), 2)


class ConcurrencyTests(TestCase):
    def test_a_change_based_on_an_old_version_is_rejected(self):
        room, _ = lobby()
        stale = Room.objects.get(pk=room.pk)
        # Another device changed the room meanwhile.
        Room.objects.filter(pk=room.pk).update(version=room.version + 1)
        with self.assertRaises(rooms.StaleVersion):
            rooms._bump(stale)
