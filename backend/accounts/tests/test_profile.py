from pathlib import Path

from django.conf import settings
from django.utils import timezone
from PIL import Image

from accounts.models import Profile
from accounts.tests.helpers import ApiTestCase, image_file


class ProfileTests(ApiTestCase):
    def test_starts_empty_except_what_was_given(self):
        client = self.signed_in(display_name='Adrián')
        self.assertEqual(
            client.get('/api/profile/').json(),
            {'display_name': 'Adrián', 'country': '', 'birth_year': None, 'photo_url': None},
        )

    def test_updates_any_field_alone(self):
        client = self.signed_in()
        response = client.patch('/api/profile/', {'country': 'es', 'birth_year': 1990}, format='json')
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.json()['country'], 'ES')
        self.assertEqual(response.json()['birth_year'], 1990)
        response = client.patch('/api/profile/', {'display_name': 'Ana'}, format='json')
        self.assertEqual(response.json()['country'], 'ES')
        self.assertEqual(response.json()['display_name'], 'Ana')

    def test_every_field_can_be_cleared(self):
        client = self.signed_in(display_name='Ana')
        client.patch('/api/profile/', {'country': 'PT', 'birth_year': 1990}, format='json')
        response = client.patch('/api/profile/', {'display_name': '', 'country': '', 'birth_year': None}, format='json')
        self.assertEqual(response.json(), {'display_name': '', 'country': '', 'birth_year': None, 'photo_url': None})

    def test_rejects_invalid_values(self):
        client = self.signed_in()
        next_year = timezone.now().year + 1
        for data in [
            {'country': 'XX'},
            {'country': 'ESP'},
            {'birth_year': 1899},
            {'birth_year': next_year},
            {'birth_year': -5},
            {'display_name': 'x' * 41},
        ]:
            with self.subTest(data=data):
                self.assertEqual(client.patch('/api/profile/', data, format='json').status_code, 400)

    def test_the_email_cannot_be_changed_through_the_profile(self):
        client = self.signed_in()
        client.patch('/api/profile/', {'email': 'other@example.org'}, format='json')
        self.assertEqual(client.get('/api/auth/session/').json()['account']['email'], 'ana@example.org')

    def test_each_user_sees_and_edits_only_their_own_profile(self):
        ana = self.signed_in('ana@example.org', display_name='Ana')
        luis = self.signed_in('luis@example.org', display_name='Luis')
        luis.patch('/api/profile/', {'country': 'FR'}, format='json')
        self.assertEqual(ana.get('/api/profile/').json()['display_name'], 'Ana')
        self.assertEqual(ana.get('/api/profile/').json()['country'], '')


class ProfilePhotoTests(ApiTestCase):
    def stored_files(self):
        folder = Path(settings.MEDIA_ROOT) / 'profile-photos'
        return sorted(folder.iterdir()) if folder.exists() else []

    def test_stores_a_small_webp_without_metadata_under_a_random_name(self):
        client = self.signed_in()
        exif = Image.Exif()
        exif[0x010F] = 'Camera maker'  # Make
        response = client.put(
            '/api/profile/photo/', {'photo': image_file('JPEG', (2000, 1500), 'me.jpg', exif=exif)}, format='multipart'
        )
        self.assertEqual(response.status_code, 200)
        url = response.json()['photo_url']
        self.assertTrue(url.startswith('/api/media/profile-photos/') and url.endswith('.webp'))
        self.assertNotIn('me', Path(url).stem)
        [stored] = self.stored_files()
        with Image.open(stored) as image:
            self.assertEqual(image.format, 'WEBP')
            self.assertLessEqual(max(image.size), 512)
            self.assertEqual(len(image.getexif()), 0)

    def test_accepts_png_and_webp(self):
        client = self.signed_in()
        for fmt, name in [('PNG', 'a.png'), ('WEBP', 'a.webp')]:
            with self.subTest(fmt=fmt):
                response = client.put('/api/profile/photo/', {'photo': image_file(fmt, name=name)}, format='multipart')
                self.assertEqual(response.status_code, 200)

    def test_rejects_files_that_are_not_accepted_images(self):
        client = self.signed_in()
        gif = image_file('GIF', name='a.gif')
        text = image_file()
        text.seek(0)
        text.truncate()
        text.write(b'not an image')
        text.seek(0)
        for upload in [gif, text]:
            with self.subTest(upload=upload.name):
                response = client.put('/api/profile/photo/', {'photo': upload}, format='multipart')
                self.assertEqual(response.status_code, 400)
                self.assertIn('photo', response.json())
        self.assertEqual(self.stored_files(), [])

    def test_rejects_a_photo_over_5_mb(self):
        client = self.signed_in()
        big = image_file()
        big.seek(0, 2)
        big.write(b'\0' * (5 * 1024 * 1024))
        big.seek(0)
        self.assertEqual(client.put('/api/profile/photo/', {'photo': big}, format='multipart').status_code, 400)

    def test_replacing_or_removing_the_photo_deletes_the_old_file(self):
        client = self.signed_in()
        with self.captureOnCommitCallbacks(execute=True):
            client.put('/api/profile/photo/', {'photo': image_file()}, format='multipart')
        with self.captureOnCommitCallbacks(execute=True):
            client.put('/api/profile/photo/', {'photo': image_file()}, format='multipart')
        self.assertEqual(len(self.stored_files()), 1)
        with self.captureOnCommitCallbacks(execute=True):
            response = client.delete('/api/profile/photo/')
        self.assertIsNone(response.json()['photo_url'])
        self.assertEqual(self.stored_files(), [])
        self.assertFalse(Profile.objects.get().photo)
