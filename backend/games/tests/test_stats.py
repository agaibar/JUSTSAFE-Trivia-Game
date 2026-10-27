from accounts.tests.helpers import ApiTestCase
from games.tests.helpers import quiz_game, trivia_game

ZERO = {
    'trivia': {'games_played': 0, 'games_won': 0, 'questions_answered': 0, 'correct_answers': 0},
    'quiz': {'games_played': 0, 'questions_answered': 0, 'correct_answers': 0},
}


class StatisticsTests(ApiTestCase):
    def test_a_new_account_has_zero_everywhere(self):
        self.assertEqual(self.signed_in().get('/api/stats/').json(), ZERO)

    def test_counts_are_derived_from_the_saved_games(self):
        client = self.signed_in()
        client.post('/api/games/', trivia_game(), format='json')  # won: 11 answered, 8 correct
        client.post(
            '/api/games/',
            trivia_game(play_mode='one_device', player_count=2, counts=[(2, 2), (3, 1), (1, 0), (0, 0)]),
            format='json',
        )  # not won: 6 answered, 3 correct
        client.post('/api/games/', quiz_game(), format='json')  # 5 answered, 3 correct
        self.assertEqual(
            client.get('/api/stats/').json(),
            {
                'trivia': {'games_played': 2, 'games_won': 1, 'questions_answered': 17, 'correct_answers': 11},
                'quiz': {'games_played': 1, 'questions_answered': 5, 'correct_answers': 3},
            },
        )

    def test_only_absolute_counts_never_percentages(self):
        client = self.signed_in()
        client.post('/api/games/', quiz_game(), format='json')
        for section in client.get('/api/stats/').json().values():
            for value in section.values():
                self.assertIsInstance(value, int)
                self.assertGreaterEqual(value, 0)

    def test_each_user_sees_only_their_own_statistics(self):
        ana = self.signed_in('ana@example.org')
        luis = self.signed_in('luis@example.org')
        ana.post('/api/games/', trivia_game(), format='json')
        self.assertEqual(luis.get('/api/stats/').json(), ZERO)
        self.assertEqual(ana.get('/api/stats/').json()['trivia']['games_played'], 1)
