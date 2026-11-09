from accounts.tests.helpers import ApiTestCase
from games.tests.helpers import quiz_game, trivia_game

NO_BREAKDOWN = {
    'games_by_mode': {'single': 0, 'one_device': 0, 'multi_device': 0},
    'answered_by_category': {},
    'correct_by_category': {},
}
ZERO = {
    'trivia': {'games_played': 0, 'games_won': 0, 'questions_answered': 0, 'correct_answers': 0, **NO_BREAKDOWN},
    'quiz': {'games_played': 0, 'questions_answered': 0, 'correct_answers': 0, **NO_BREAKDOWN},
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
        stats = client.get('/api/stats/').json()
        self.assertEqual(
            {k: v for k, v in stats['trivia'].items() if not isinstance(v, dict)},
            {'games_played': 2, 'games_won': 1, 'questions_answered': 17, 'correct_answers': 11},
        )
        self.assertEqual(
            {k: v for k, v in stats['quiz'].items() if not isinstance(v, dict)},
            {'games_played': 1, 'questions_answered': 5, 'correct_answers': 3},
        )

    def test_breakdowns_by_mode_and_category_add_up_to_the_totals(self):
        client = self.signed_in()
        client.post('/api/games/', trivia_game(), format='json')  # single: (3,2) (2,2) (4,2) (2,2)
        client.post(
            '/api/games/',
            trivia_game(play_mode='one_device', player_count=2, counts=[(2, 2), (3, 1), (1, 0), (0, 0)]),
            format='json',
        )
        client.post('/api/games/', quiz_game(), format='json')  # (3,2) (2,1)
        trivia = client.get('/api/stats/').json()['trivia']
        self.assertEqual(trivia['games_by_mode'], {'single': 1, 'one_device': 1, 'multi_device': 0})
        self.assertEqual(
            trivia['answered_by_category'],
            {'climate-science': 5, 'extreme-weather': 5, 'climate-justice': 5, 'disinformation': 2},
        )
        self.assertEqual(
            trivia['correct_by_category'],
            {'climate-science': 4, 'extreme-weather': 3, 'climate-justice': 2, 'disinformation': 2},
        )
        self.assertEqual(sum(trivia['answered_by_category'].values()), trivia['questions_answered'])
        self.assertEqual(sum(trivia['correct_by_category'].values()), trivia['correct_answers'])
        quiz = client.get('/api/stats/').json()['quiz']
        self.assertEqual(quiz['games_by_mode'], {'single': 1, 'one_device': 0, 'multi_device': 0})
        self.assertEqual(quiz['answered_by_category'], {'climate-science': 3, 'extreme-weather': 2})

    def test_only_absolute_counts_never_percentages(self):
        client = self.signed_in()
        client.post('/api/games/', quiz_game(), format='json')
        def counts(value):
            return [n for v in value.values() for n in counts(v)] if isinstance(value, dict) else [value]

        for value in counts(client.get('/api/stats/').json()):
            self.assertIsInstance(value, int)
            self.assertGreaterEqual(value, 0)

    def test_each_user_sees_only_their_own_statistics(self):
        ana = self.signed_in('ana@example.org')
        luis = self.signed_in('luis@example.org')
        ana.post('/api/games/', trivia_game(), format='json')
        self.assertEqual(luis.get('/api/stats/').json(), ZERO)
        self.assertEqual(ana.get('/api/stats/').json()['trivia']['games_played'], 1)
