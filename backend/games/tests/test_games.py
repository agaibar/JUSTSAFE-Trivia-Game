from django.db import IntegrityError, transaction
from django.test import TestCase

from accounts.models import User
from accounts.tests.helpers import ApiTestCase
from games.models import GameCategoryResult, GameRecord
from games.tests.helpers import quiz_game, trivia_game


class SaveGameTests(ApiTestCase):
    def test_saves_a_finished_trivia_game_with_its_derived_result(self):
        client = self.signed_in()
        response = client.post('/api/games/', trivia_game(), format='json')
        self.assertEqual(response.status_code, 201)
        game = response.json()
        self.assertEqual(game['game_type'], 'trivia')
        self.assertEqual(game['questions_answered'], 11)
        self.assertEqual(game['correct_answers'], 8)
        self.assertEqual(game['kit_pieces_completed'], 4)
        self.assertTrue(game['won'])
        self.assertEqual(len(game['categories']), 4)

    def test_one_device_keeps_only_the_account_holder_result(self):
        client = self.signed_in()
        # The holder did not complete the Kit: another player did first.
        data = trivia_game(play_mode='one_device', player_count=3, counts=[(2, 2), (1, 0), (2, 1), (0, 0)])
        game = client.post('/api/games/', data, format='json').json()
        self.assertEqual(game['player_count'], 3)
        self.assertFalse(game['won'])
        self.assertEqual(game['kit_pieces_completed'], 1)
        stored = {f.name for f in GameRecord._meta.get_fields()}
        self.assertFalse({'players', 'player_names', 'names'} & stored)

    def test_saves_a_quiz_game_without_winner_or_kit(self):
        game = self.signed_in().post('/api/games/', quiz_game(), format='json').json()
        self.assertIsNone(game['won'])
        self.assertIsNone(game['kit_pieces_completed'])
        self.assertIsNone(game['parts_per_piece'])
        self.assertEqual((game['questions_answered'], game['correct_answers']), (5, 3))

    def test_trivia_is_won_with_the_final_question_answered_right(self):
        client = self.signed_in()
        game = client.post('/api/games/', trivia_game(won=True), format='json').json()
        self.assertTrue(game['won'])
        # One device: the four pieces, but another player answered their final question first.
        four = trivia_game(play_mode='one_device', player_count=2, won=False)
        game = client.post('/api/games/', four, format='json').json()
        self.assertEqual(game['kit_pieces_completed'], 4)
        self.assertFalse(game['won'])
        self.assertEqual(client.get('/api/stats/').json()['trivia']['games_won'], 1)

    def test_a_game_saved_before_the_final_question_keeps_its_result(self):
        # No `won`: won with the four pieces, as it was played.
        game = self.signed_in().post('/api/games/', trivia_game(), format='json').json()
        self.assertTrue(game['won'])

    def test_a_retried_save_is_stored_once(self):
        client = self.signed_in()
        data = quiz_game()
        first = client.post('/api/games/', data, format='json')
        again = client.post('/api/games/', data, format='json')
        self.assertEqual((first.status_code, again.status_code), (201, 200))
        self.assertEqual(first.json()['id'], again.json()['id'])
        self.assertEqual(GameRecord.objects.count(), 1)

    def test_rejects_incoherent_games(self):
        client = self.signed_in()
        cases = {
            'more correct than answered': quiz_game(counts=[(1, 2)]),
            'negative answers': quiz_game(counts=[(-1, 0)]),
            'negative correct': quiz_game(counts=[(2, -1)]),
            'no question answered': quiz_game(counts=[(0, 0)]),
            'no categories': {**quiz_game(), 'categories': []},
            'category twice': {**quiz_game(), 'categories': quiz_game()['categories'][:1] * 2},
            'single player with 2 players': quiz_game(player_count=2),
            'one device with 1 player': quiz_game(play_mode='one_device', player_count=1),
            'one device with 5 players': quiz_game(play_mode='one_device', player_count=5),
            'trivia without parts per piece': trivia_game(parts_per_piece=None),
            'quiz with parts per piece': quiz_game(parts_per_piece=2),
            'single trivia with incomplete kit': trivia_game(counts=[(2, 2), (2, 2), (2, 2), (2, 1)]),
            'quiz with a winner': quiz_game(won=False),
            'trivia won without every piece': trivia_game(
                play_mode='one_device', player_count=2, counts=[(2, 2), (2, 2), (2, 2), (2, 1)], won=True
            ),
            # Recorded by the server when a room ends (play/results.py), never sent by a device.
            'a game on several devices': quiz_game(play_mode='multi_device', player_count=2),
            'unknown game type': quiz_game(game_type='chess'),
            'unknown difficulty': quiz_game(difficulty='hard'),
            'not a category id': quiz_game(counts=[(1, 1)]) | {'categories': [{'category_id': 'a b', 'answered': 1, 'correct': 1}]},
        }
        for name, data in cases.items():
            with self.subTest(name):
                self.assertEqual(client.post('/api/games/', data, format='json').status_code, 400)
        self.assertFalse(GameRecord.objects.exists())

    def test_the_owner_is_always_the_signed_in_user(self):
        ana = self.signed_in('ana@example.org')
        self.signed_in('luis@example.org')
        luis_id = User.objects.get(email='luis@example.org').pk
        ana.post('/api/games/', quiz_game(user=luis_id), format='json')
        self.assertEqual(GameRecord.objects.get().user.email, 'ana@example.org')


class RecentGamesTests(ApiTestCase):
    def test_lists_the_most_recent_first_with_a_limit(self):
        client = self.signed_in()
        ids = [client.post('/api/games/', quiz_game(), format='json').json()['id'] for _ in range(7)]
        self.assertEqual([g['id'] for g in client.get('/api/games/').json()], ids[::-1][:5])
        self.assertEqual(len(client.get('/api/games/?limit=2').json()), 2)
        self.assertEqual(len(client.get('/api/games/?limit=999').json()), 7)
        self.assertEqual(len(client.get('/api/games/?limit=nonsense').json()), 5)

    def test_a_user_never_sees_another_users_games(self):
        ana = self.signed_in('ana@example.org')
        luis = self.signed_in('luis@example.org')
        ana.post('/api/games/', trivia_game(), format='json')
        self.assertEqual(luis.get('/api/games/').json(), [])
        self.assertEqual(len(ana.get('/api/games/').json()), 1)


class DatabaseConstraintTests(TestCase):
    """The rules hold in the database itself, not only in the API."""

    def setUp(self):
        user = User.objects.create_user('ana@example.org', 'a-long-test-passphrase')
        self.game = GameRecord.objects.create(
            user=user, game_type='quiz', play_mode='single', player_count=1, difficulty='basic'
        )

    def assert_refused(self, **fields):
        with self.assertRaises(IntegrityError), transaction.atomic():
            GameCategoryResult.objects.create(game=self.game, **fields)

    def test_counts_cannot_be_negative_or_correct_above_answered(self):
        self.assert_refused(category_id='a', answered=-1, correct=0)
        self.assert_refused(category_id='b', answered=1, correct=-1)
        self.assert_refused(category_id='c', answered=1, correct=2)

    def test_a_category_appears_once_per_game(self):
        GameCategoryResult.objects.create(game=self.game, category_id='a', answered=1, correct=1)
        self.assert_refused(category_id='a', answered=2, correct=1)

    def test_player_count_and_parts_per_piece_match_the_game(self):
        for fields in [
            {'play_mode': 'single', 'player_count': 2},
            {'play_mode': 'one_device', 'player_count': 5},
            {'game_type': 'trivia', 'parts_per_piece': None},
            {'game_type': 'quiz', 'parts_per_piece': 2},
        ]:
            with self.subTest(fields=fields), self.assertRaises(IntegrityError), transaction.atomic():
                GameRecord.objects.filter(pk=self.game.pk).update(**fields)
