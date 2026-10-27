import re

from django.core import mail
from django.test import override_settings

from accounts.models import User
from accounts.tests.helpers import PASSWORD, ApiTestCase, BrowserClient
from accounts.tokens import password_reset_tokens, uid_of

LINK = re.compile(r'http://frontend\.test/#(verify-email|reset-password)/([^/\s]+)/([^/\s]+)')
GENERIC_RESET = 'If an account exists for this email, we have sent you a password reset link.'
NEW_PASSWORD = 'another-long-passphrase'


def link_in(message):
    kind, uid, token = LINK.search(message.body).groups()
    return kind, uid, token


class VerificationTests(ApiTestCase):
    def register(self, client=None, **extra):
        client = client or BrowserClient()
        with self.captureOnCommitCallbacks(execute=True):
            response = client.register(display_name='María', **extra)
        self.assertEqual(response.status_code, 201)
        return client, response

    def test_a_new_account_is_unverified_and_gets_one_verification_email(self):
        client, response = self.register()
        self.assertFalse(response.json()['email_verified'])
        self.assertEqual(len(mail.outbox), 1)
        message = mail.outbox[0]
        self.assertEqual(message.to, ['ana@example.org'])
        self.assertEqual(message.subject, 'Verify your email')
        self.assertIn('Please verify your email address to activate your JUSTSAFE Trivia account.', message.body)
        self.assertEqual(link_in(message)[0], 'verify-email')
        # A plain-text body and a minimal HTML alternative with the same link.
        html, mime = message.alternatives[0]
        self.assertEqual(mime, 'text/html')
        self.assertIn(link_in(message)[2], html)

    def test_the_email_carries_no_personal_data_beyond_the_link(self):
        self.register()
        message = mail.outbox[0]
        for personal in ['María', 'ana@example.org']:
            self.assertNotIn(personal, message.body)
            self.assertNotIn(personal, message.alternatives[0][0])

    def test_the_link_verifies_the_email_once(self):
        client, _ = self.register()
        _, uid, token = link_in(mail.outbox[0])
        other_device = BrowserClient()  # Opened anywhere, signed in or not.
        response = other_device.post('/api/auth/verify-email/', {'uid': uid, 'token': token}, format='json')
        self.assertEqual(response.status_code, 200)
        self.assertTrue(User.objects.get().email_verified)
        self.assertTrue(client.get('/api/auth/session/').json()['account']['email_verified'])
        again = other_device.post('/api/auth/verify-email/', {'uid': uid, 'token': token}, format='json')
        self.assertEqual(again.status_code, 400)

    def test_invalid_expired_or_foreign_tokens_are_refused_without_details(self):
        self.register()
        _, uid, token = link_in(mail.outbox[0])
        client = BrowserClient()
        user = User.objects.get()
        reset_token = password_reset_tokens.make_token(user)
        for data in [
            {'uid': uid, 'token': 'wrong-token'},
            {'uid': 'bm9ib2R5', 'token': token},
            {'uid': '%%%', 'token': token},
            {'uid': uid_of(user), 'token': reset_token},  # a reset token cannot verify
        ]:
            with self.subTest(data=data):
                response = client.post('/api/auth/verify-email/', data, format='json')
                self.assertEqual(response.status_code, 400)
                self.assertIn('non_field_errors', response.json())
        with override_settings(PASSWORD_RESET_TIMEOUT=-1):
            expired = client.post('/api/auth/verify-email/', {'uid': uid, 'token': token}, format='json')
        self.assertEqual(expired.status_code, 400)
        self.assertFalse(User.objects.get().email_verified)

    def test_an_unverified_account_can_still_sign_in_and_play(self):
        self.register()
        client = BrowserClient()
        self.assertEqual(client.login().status_code, 200)
        self.assertEqual(client.get('/api/stats/').status_code, 200)
        self.assertEqual(client.patch('/api/profile/', {'country': 'GR'}, format='json').status_code, 200)

    def test_the_verification_email_can_be_sent_again(self):
        client, _ = self.register()
        self.assertEqual(client.post('/api/auth/resend-verification/').status_code, 204)
        self.assertEqual(len(mail.outbox), 2)
        # The newest link works.
        _, uid, token = link_in(mail.outbox[1])
        self.assertEqual(client.post('/api/auth/verify-email/', {'uid': uid, 'token': token}, format='json').status_code, 200)
        # Already verified: nothing more is sent.
        client.post('/api/auth/resend-verification/')
        self.assertEqual(len(mail.outbox), 2)

    def test_resending_needs_a_session_and_is_limited(self):
        self.assertEqual(BrowserClient().post('/api/auth/resend-verification/').status_code, 403)
        client, _ = self.register()
        statuses = [client.post('/api/auth/resend-verification/').status_code for _ in range(6)]
        self.assertEqual(statuses[:5], [204] * 5)
        self.assertEqual(statuses[5], 429)

    def test_verifying_requires_the_csrf_token(self):
        self.register()
        _, uid, token = link_in(mail.outbox[0])
        client = BrowserClient()
        client.get('/api/auth/session/')
        response = client.post(
            '/api/auth/verify-email/', {'uid': uid, 'token': token}, format='json', HTTP_X_CSRFTOKEN='wrong'
        )
        self.assertEqual(response.status_code, 403)


class PasswordResetTests(ApiTestCase):
    def setUp(self):
        super().setUp()
        with self.captureOnCommitCallbacks(execute=True):
            BrowserClient().register()
        mail.outbox.clear()

    def request_reset(self, email='ana@example.org', client=None):
        return (client or BrowserClient()).post('/api/auth/password-reset/', {'email': email}, format='json')

    def test_the_answer_never_says_whether_an_account_exists(self):
        known = self.request_reset('ANA@example.org')
        unknown = self.request_reset('nobody@example.org')
        self.assertEqual((known.status_code, known.json()), (unknown.status_code, unknown.json()))
        self.assertEqual(known.json(), {'detail': GENERIC_RESET})
        self.assertEqual(len(mail.outbox), 1)
        self.assertEqual(mail.outbox[0].to, ['ana@example.org'])
        self.assertEqual(mail.outbox[0].subject, 'Reset your password')
        self.assertNotIn('ana@example.org', mail.outbox[0].body)

    def test_a_new_password_from_the_link_works_once(self):
        self.request_reset()
        kind, uid, token = link_in(mail.outbox[0])
        self.assertEqual(kind, 'reset-password')
        client = BrowserClient()
        data = {'uid': uid, 'token': token, 'new_password': NEW_PASSWORD}
        self.assertEqual(client.post('/api/auth/password-reset/confirm/', data, format='json').status_code, 204)
        self.assertEqual(BrowserClient().login(password=PASSWORD).status_code, 400)
        self.assertEqual(BrowserClient().login(password=NEW_PASSWORD).status_code, 200)
        # Used: the link no longer works.
        again = client.post('/api/auth/password-reset/confirm/', {**data, 'new_password': 'yet-another-passphrase'}, format='json')
        self.assertEqual(again.status_code, 400)

    def test_resetting_proves_the_email_and_signs_out_other_sessions(self):
        signed_in = BrowserClient()
        signed_in.login()
        self.request_reset()
        _, uid, token = link_in(mail.outbox[0])
        BrowserClient().post(
            '/api/auth/password-reset/confirm/', {'uid': uid, 'token': token, 'new_password': NEW_PASSWORD}, format='json'
        )
        self.assertTrue(User.objects.get().email_verified)
        self.assertFalse(signed_in.get('/api/auth/session/').json()['authenticated'])

    def test_the_new_password_follows_the_password_rules(self):
        self.request_reset()
        _, uid, token = link_in(mail.outbox[0])
        response = BrowserClient().post(
            '/api/auth/password-reset/confirm/', {'uid': uid, 'token': token, 'new_password': '12345678'}, format='json'
        )
        self.assertEqual(response.status_code, 400)
        self.assertIn('new_password', response.json())
        self.assertEqual(BrowserClient().login(password=PASSWORD).status_code, 200)

    def test_invalid_or_expired_reset_links_are_refused(self):
        self.request_reset()
        _, uid, token = link_in(mail.outbox[0])
        client = BrowserClient()
        bad = client.post(
            '/api/auth/password-reset/confirm/', {'uid': uid, 'token': 'nope', 'new_password': NEW_PASSWORD}, format='json'
        )
        self.assertEqual(bad.status_code, 400)
        with override_settings(PASSWORD_RESET_TIMEOUT=-1):
            expired = client.post(
                '/api/auth/password-reset/confirm/',
                {'uid': uid, 'token': token, 'new_password': NEW_PASSWORD},
                format='json',
            )
        self.assertEqual(expired.status_code, 400)

    def test_one_address_gets_at_most_one_email_in_ten_minutes(self):
        for _ in range(3):
            self.assertEqual(self.request_reset().json(), {'detail': GENERIC_RESET})
        self.assertEqual(len(mail.outbox), 1)

    def test_requests_are_limited_per_client(self):
        client = BrowserClient()
        statuses = [self.request_reset(f'person{i}@example.org', client).status_code for i in range(6)]
        self.assertEqual(statuses[5], 429)

    def test_a_deactivated_account_gets_no_reset_email(self):
        User.objects.update(is_active=False)
        self.request_reset()
        self.assertEqual(len(mail.outbox), 0)
