"""Test helpers: an API client that behaves like the browser frontend (CSRF included)."""

import shutil
import tempfile
from io import BytesIO

from django.core.cache import cache
from django.test import TestCase, override_settings
from PIL import Image
from rest_framework.test import APIClient

PASSWORD = 'a-long-test-passphrase'


class BrowserClient(APIClient):
    """
    Like the frontend (src/services/apiClient.ts): keeps the CSRF token the API gives in its
    X-CSRFToken response header (asking /api/auth/session/ for one when it has none) and
    sends it back on every change. It never reads the CSRF cookie.
    """

    def __init__(self, **kwargs):
        super().__init__(enforce_csrf_checks=True, **kwargs)
        self.token = None

    def csrf_token(self):
        if self.token is None:
            self.get('/api/auth/session/')
        return self.token

    def generic(self, method, path, *args, **kwargs):
        if method not in ('GET', 'HEAD', 'OPTIONS'):
            kwargs.setdefault('HTTP_X_CSRFTOKEN', self.csrf_token())
        response = super().generic(method, path, *args, **kwargs)
        if response.has_header('X-CSRFToken'):
            self.token = response['X-CSRFToken']
        return response

    def register(self, email='ana@example.org', password=PASSWORD, **extra):
        data = {'email': email, 'password': password, 'privacy_notice_accepted': True, **extra}
        return self.post('/api/auth/register/', data, format='json')

    def login(self, email='ana@example.org', password=PASSWORD):
        return self.post('/api/auth/login/', {'email': email, 'password': password}, format='json')


class ApiTestCase(TestCase):
    """Fresh throttling counters, a temporary media folder, a fast password hasher, inline emails."""

    def setUp(self):
        cache.clear()
        self._media = tempfile.mkdtemp()
        # A fast hasher keeps the tests quick; real accounts use Django's default.
        self._overrides = override_settings(
            MEDIA_ROOT=self._media,
            PASSWORD_HASHERS=['django.contrib.auth.hashers.MD5PasswordHasher'],
            # Emails go to django.core.mail.outbox, sent inline so tests can read them.
            ACCOUNT_EMAILS_IN_BACKGROUND=False,
            FRONTEND_URL='http://frontend.test',
        )
        self._overrides.enable()
        self.addCleanup(self._overrides.disable)
        self.addCleanup(shutil.rmtree, self._media, ignore_errors=True)

    def signed_in(self, email='ana@example.org', **extra) -> BrowserClient:
        client = BrowserClient()
        response = client.register(email=email, **extra)
        assert response.status_code == 201, response.content
        return client


def image_file(fmt='PNG', size=(800, 600), name='photo.png', exif=None) -> BytesIO:
    data = BytesIO()
    image = Image.new('RGB', size, (36, 86, 166))
    if exif is not None:
        image.save(data, format=fmt, exif=exif)
    else:
        image.save(data, format=fmt)
    data.name = name
    data.seek(0)
    return data
