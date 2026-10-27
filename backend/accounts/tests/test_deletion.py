from pathlib import Path

from django.conf import settings

from accounts.models import Profile, User
from accounts.tests.helpers import ApiTestCase, image_file
from games.models import GameCategoryResult, GameRecord
from games.tests.helpers import quiz_game


class AccountDeletionTests(ApiTestCase):
    def test_deletes_the_account_and_everything_that_belongs_to_it(self):
        ana = self.signed_in('ana@example.org')
        luis = self.signed_in('luis@example.org')
        with self.captureOnCommitCallbacks(execute=True):
            ana.put('/api/profile/photo/', {'photo': image_file()}, format='multipart')
        ana.post('/api/games/', quiz_game(), format='json')
        luis.post('/api/games/', quiz_game(), format='json')

        with self.captureOnCommitCallbacks(execute=True):
            response = ana.delete('/api/account/', {'password': 'a-long-test-passphrase'}, format='json')

        self.assertEqual(response.status_code, 204)
        self.assertFalse(User.objects.filter(email='ana@example.org').exists())
        self.assertEqual(Profile.objects.count(), 1)  # Luis's
        self.assertEqual(GameRecord.objects.count(), 1)  # Luis's
        self.assertFalse(GameCategoryResult.objects.exclude(game__user__email='luis@example.org').exists())
        photos = Path(settings.MEDIA_ROOT) / 'profile-photos'
        self.assertEqual(list(photos.iterdir()), [])
        # Signed out, and the other account is untouched.
        self.assertFalse(ana.get('/api/auth/session/').json()['authenticated'])
        self.assertEqual(luis.get('/api/stats/').json()['quiz']['games_played'], 1)

    def test_requires_the_password(self):
        client = self.signed_in()
        response = client.delete('/api/account/', {'password': 'wrong-passphrase'}, format='json')
        self.assertEqual(response.status_code, 400)
        self.assertTrue(User.objects.exists())

    def test_deleting_a_user_any_other_way_also_removes_the_photo_file(self):
        client = self.signed_in()
        with self.captureOnCommitCallbacks(execute=True):
            client.put('/api/profile/photo/', {'photo': image_file()}, format='multipart')
        with self.captureOnCommitCallbacks(execute=True):
            User.objects.get().delete()
        self.assertEqual(list((Path(settings.MEDIA_ROOT) / 'profile-photos').iterdir()), [])
