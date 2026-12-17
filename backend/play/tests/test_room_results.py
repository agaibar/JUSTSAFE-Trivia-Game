"""
A finished room's game in its players' accounts (play/results.py, 2026-12-15): each seated
player with an account who answered gets their own result; the facilitator and guests get
nothing; a finish applied again never counts twice.
"""

from pathlib import Path

from django.test import TestCase, override_settings

from games import services as games
from games.models import GameRecord, PlayMode
from play import content, rooms
from play.results import record_room_results
from play.tests.helpers import T0, connect, quiz_config, trivia_config, user
from play.tests.test_game import EXTREME_WEATHER, correct_option, fixed, send, to_question
from play.tests.test_quiz_room import active, correct, wrong

CONTENT = Path(__file__).parent / 'content'


def wrong_option(room):
    question = content.question(room.state['turn']['questionId'])
    return next(o['id'] for o in question['options'] if o['id'] != question['correctOptionId'])


def room_with(config, host, others, host_user=None, users=(), random=None):
    """A started room: the host (a player, or the facilitator) and the other players, each
    with their account (None: a guest). Returns (room, {name: participant id})."""
    room, _, token = rooms.create_room(config, host, host_user, T0)
    connect(room, token, 'chan-0')
    for i, (name, account) in enumerate(zip(others, users), start=1):
        _, _, other = rooms.join_room(room.code, name, account, None, T0)
        connect(room, other, f'chan-{i}')
    ids = {p.display_name: p.pk for p in room.participants.all()}
    rooms.start_game(room.code, ids[host], T0, random or fixed(0.0))
    room.refresh_from_db()
    return room, ids


def trivia_won_by(room, winner, other):
    """`winner` misses, `other` misses, then `winner` completes the Kit (parts_per_piece=1,
    two categories) and answers the final question right."""
    to_question(room, winner)
    send(room, winner, 'ANSWER', option_id=wrong_option(room))
    send(room, winner, 'CONTINUE')
    to_question(room, other)
    send(room, other, 'ANSWER', option_id=wrong_option(room))
    send(room, other, 'CONTINUE')
    to_question(room, winner)
    send(room, winner, 'ANSWER', option_id=correct_option(room))
    send(room, winner, 'CONTINUE')
    to_question(room, winner, face=EXTREME_WEATHER)
    send(room, winner, 'ANSWER', option_id=correct_option(room))
    send(room, winner, 'CONTINUE')
    to_question(room, winner)
    send(room, winner, 'ANSWER', option_id=correct_option(room))
    room.refresh_from_db()


def figures(account):
    """The account's saved games, as (mode, answered, correct, won)."""
    return [
        (g.play_mode, games.questions_answered(g), games.correct_answers(g), games.won(g))
        for g in GameRecord.objects.filter(user=account)
    ]


@override_settings(PLAY_CONTENT_DIR=str(CONTENT))
class TriviaRoomResultsTests(TestCase):
    def setUp(self):
        self.ana = user('ana@example.org')
        self.luis = user('luis@example.org')

    def test_each_player_with_an_account_gets_their_own_result(self):
        room, ids = room_with(trivia_config(2, parts_per_piece=1), 'Ana', ['Luis'], self.ana, [self.luis])
        trivia_won_by(room, ids['Ana'], ids['Luis'])
        self.assertEqual(room.status, 'finished')
        # Ana: 4 answered (a miss, two pieces, the final), 3 right, won. Luis: 1 answered.
        self.assertEqual(figures(self.ana), [(PlayMode.MULTI_DEVICE, 4, 3, True)])
        self.assertEqual(figures(self.luis), [(PlayMode.MULTI_DEVICE, 1, 0, False)])
        game = GameRecord.objects.get(user=self.ana)
        self.assertEqual((game.player_count, game.parts_per_piece, game.finished_at), (2, 1, room.finished_at))
        self.assertEqual([c.category_id for c in game.categories.all()], ['climate-science', 'extreme-weather'])

    def test_the_statistics_count_the_game_on_several_devices(self):
        room, ids = room_with(trivia_config(2, parts_per_piece=1), 'Ana', ['Luis'], self.ana, [self.luis])
        trivia_won_by(room, ids['Ana'], ids['Luis'])
        ana = games.statistics(self.ana)['trivia']
        luis = games.statistics(self.luis)['trivia']
        self.assertEqual((ana['games_played'], ana['games_won'], ana['questions_answered'], ana['correct_answers']), (1, 1, 4, 3))
        self.assertEqual((luis['games_played'], luis['games_won'], luis['questions_answered'], luis['correct_answers']), (1, 0, 1, 0))
        self.assertEqual(ana['games_by_mode'], {'single': 0, 'one_device': 0, 'multi_device': 1})

    def test_the_facilitator_gets_nothing_and_every_player_gets_their_game(self):
        lucia = user('lucia@example.org')
        room, ids = room_with(
            trivia_config(2, parts_per_piece=1, facilitated=True), 'Lucía', ['Ana', 'Luis'], lucia, [self.ana, self.luis]
        )
        first = room.state['config']['players'][0]['id']
        other = room.state['config']['players'][1]['id']
        trivia_won_by(room, int(first), int(other))
        self.assertEqual(figures(lucia), [])
        self.assertEqual(GameRecord.objects.filter(user__in=[self.ana, self.luis]).count(), 2)
        self.assertEqual(GameRecord.objects.get(user=self.ana).player_count, 2)

    def test_a_guest_records_nothing_and_does_not_stop_the_others(self):
        room, ids = room_with(trivia_config(2, parts_per_piece=1), 'Ana', ['Guest'], self.ana, [None])
        trivia_won_by(room, ids['Ana'], ids['Guest'])
        self.assertEqual(GameRecord.objects.count(), 1)
        self.assertEqual(figures(self.ana), [(PlayMode.MULTI_DEVICE, 4, 3, True)])

    def test_a_player_who_answered_nothing_gets_no_game(self):
        room, ids = room_with(trivia_config(2, parts_per_piece=1), 'Ana', ['Luis'], self.ana, [self.luis])
        # Ana answers everything right: Luis never plays.
        to_question(room, ids['Ana'])
        send(room, ids['Ana'], 'ANSWER', option_id=correct_option(room))
        send(room, ids['Ana'], 'CONTINUE')
        to_question(room, ids['Ana'], face=EXTREME_WEATHER)
        send(room, ids['Ana'], 'ANSWER', option_id=correct_option(room))
        send(room, ids['Ana'], 'CONTINUE')
        to_question(room, ids['Ana'])
        send(room, ids['Ana'], 'ANSWER', option_id=correct_option(room))
        self.assertEqual(figures(self.luis), [])
        self.assertEqual(len(figures(self.ana)), 1)

    def test_a_finish_applied_again_never_counts_twice(self):
        room, ids = room_with(trivia_config(2, parts_per_piece=1), 'Ana', ['Luis'], self.ana, [self.luis])
        trivia_won_by(room, ids['Ana'], ids['Luis'])
        record_room_results(room)
        record_room_results(room)
        self.assertEqual(GameRecord.objects.filter(user=self.ana).count(), 1)
        self.assertEqual(GameRecord.objects.filter(user=self.luis).count(), 1)

    def test_nothing_is_recorded_before_the_game_ends(self):
        room, ids = room_with(trivia_config(2, parts_per_piece=1), 'Ana', ['Luis'], self.ana, [self.luis])
        to_question(room, ids['Ana'])
        send(room, ids['Ana'], 'ANSWER', option_id=correct_option(room))
        self.assertEqual(GameRecord.objects.count(), 0)


@override_settings(PLAY_CONTENT_DIR=str(CONTENT))
class QuizRoomResultsTests(TestCase):
    def test_every_player_of_a_quiz_gets_their_own_figures_and_no_winner(self):
        ana, luis = user('ana@example.org'), user('luis@example.org')
        room, ids = room_with(quiz_config(2, questions_per_player=2), 'Ana', ['Luis'], ana, [luis], random=lambda: 0.0)
        while room.state['phase'] != 'completed':
            player = active(room)
            send(room, player, 'ANSWER', option_id=correct(room) if player == ids['Ana'] else wrong(room))
            send(room, player, 'CONTINUE')
        self.assertEqual(figures(ana), [(PlayMode.MULTI_DEVICE, 2, 2, None)])
        self.assertEqual(figures(luis), [(PlayMode.MULTI_DEVICE, 2, 0, None)])
        self.assertEqual(games.statistics(ana)['quiz']['games_by_mode']['multi_device'], 1)
