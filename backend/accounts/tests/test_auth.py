from accounts.models import Profile, User
from accounts.services import PRIVACY_NOTICE_VERSION
from accounts.tests.helpers import PASSWORD, ApiTestCase, BrowserClient


class RegistrationTests(ApiTestCase):
    def test_creates_the_account_with_its_profile_and_signs_in(self):
        client = BrowserClient()
        response = client.register(email='Ana@Example.org', display_name='  Ana  ')
        self.assertEqual(response.status_code, 201)
        self.assertEqual(response.json()['email'], 'ana@example.org')
        self.assertEqual(response.json()['profile']['display_name'], 'Ana')
        user = User.objects.get(email='ana@example.org')
        self.assertTrue(Profile.objects.filter(user=user).exists())
        self.assertNotEqual(user.password, PASSWORD)  # hashed
        session = client.get('/api/auth/session/').json()
        self.assertEqual(session, {'authenticated': True, 'account': response.json()})

    def test_display_name_is_optional(self):
        response = BrowserClient().register()
        self.assertEqual(response.status_code, 201)
        self.assertEqual(response.json()['profile']['display_name'], '')

    def test_rejects_a_duplicate_email_whatever_its_case(self):
        BrowserClient().register(email='ana@example.org')
        response = BrowserClient().register(email='ANA@example.org')
        self.assertEqual(response.status_code, 400)
        # Said plainly, with a code the frontend uses to offer Sign in / Forgot your password?
        self.assertEqual(response.json(), {'email': ['This email is already registered.'], 'code': ['email_registered']})
        self.assertEqual(User.objects.count(), 1)

    def test_applies_the_password_rules(self):
        response = BrowserClient().register(password='12345678')
        self.assertEqual(response.status_code, 400)
        self.assertIn('password', response.json())
        self.assertNotIn('code', response.json())  # only for an already registered email
        self.assertFalse(User.objects.exists())

    def test_requires_a_valid_email(self):
        response = BrowserClient().register(email='not-an-email')
        self.assertEqual(response.status_code, 400)

    def test_requires_the_csrf_token(self):
        client = BrowserClient()
        client.get('/api/auth/session/')
        response = client.post(
            '/api/auth/register/', {'email': 'a@example.org', 'password': PASSWORD}, format='json', HTTP_X_CSRFTOKEN='x'
        )
        self.assertEqual(response.status_code, 403)
        self.assertFalse(User.objects.exists())

    def test_the_user_model_stores_no_username_or_names(self):
        fields = {f.name for f in User._meta.get_fields()}
        self.assertFalse({'username', 'first_name', 'last_name'} & fields)


class LoginLogoutTests(ApiTestCase):
    def setUp(self):
        super().setUp()
        BrowserClient().register()

    def test_signs_in_with_email_and_password(self):
        client = BrowserClient()
        response = client.login(email='ANA@example.org')
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.json()['email'], 'ana@example.org')
        self.assertTrue(client.get('/api/auth/session/').json()['authenticated'])

    def test_one_message_for_a_wrong_password_or_an_unknown_email(self):
        wrong_password = BrowserClient().login(password='wrong-passphrase')
        unknown = BrowserClient().login(email='nobody@example.org')
        self.assertEqual(wrong_password.status_code, 400)
        self.assertEqual(wrong_password.json(), unknown.json())

    def test_a_deactivated_account_cannot_sign_in(self):
        User.objects.update(is_active=False)
        self.assertEqual(BrowserClient().login().status_code, 400)

    def test_signs_out(self):
        client = BrowserClient()
        client.login()
        self.assertEqual(client.post('/api/auth/logout/').status_code, 204)
        self.assertEqual(client.get('/api/auth/session/').json(), {'authenticated': False, 'account': None})
        self.assertEqual(client.get('/api/profile/').status_code, 403)

    def test_signs_in_again_after_signing_out(self):
        client = BrowserClient()
        client.login()
        self.assertEqual(client.post('/api/auth/logout/').status_code, 204)
        self.assertFalse(client.get('/api/auth/session/').json()['authenticated'])
        self.assertEqual(client.login().status_code, 200)
        self.assertTrue(client.get('/api/auth/session/').json()['authenticated'])

    def test_the_session_answer_is_never_cached(self):
        # 2026-12-15: a browser or a proxy must never give back an old "signed in".
        client = BrowserClient()
        for response in (client.get('/api/auth/session/'), (client.login(), client.get('/api/auth/session/'))[1]):
            cache = response['Cache-Control']
            for directive in ('no-cache', 'no-store', 'must-revalidate', 'private'):
                self.assertIn(directive, cache)

    def test_login_attempts_are_limited(self):
        client = BrowserClient()
        statuses = [client.login(password='wrong-passphrase').status_code for _ in range(11)]
        self.assertEqual(statuses[-1], 429)


class GuestTests(ApiTestCase):
    """A guest is simply not signed in: no account, nothing stored, public endpoints only."""

    def test_session_says_guest_and_sets_the_csrf_cookie(self):
        client = BrowserClient()
        response = client.get('/api/auth/session/')
        self.assertEqual(response.json(), {'authenticated': False, 'account': None})
        self.assertIn('justsafe_csrftoken', client.cookies)
        self.assertNotIn('csrftoken', client.cookies)
        self.assertTrue(response.has_header('X-CSRFToken'))
        self.assertFalse(User.objects.exists())

    def test_private_endpoints_refuse_a_guest(self):
        client = BrowserClient()
        for method, path in [
            ('get', '/api/profile/'),
            ('patch', '/api/profile/'),
            ('put', '/api/profile/photo/'),
            ('delete', '/api/account/'),
            ('get', '/api/games/'),
            ('post', '/api/games/'),
            ('get', '/api/stats/'),
        ]:
            with self.subTest(method=method, path=path):
                self.assertEqual(getattr(client, method)(path, {}, format='json').status_code, 403)

    def test_health_stays_public(self):
        self.assertEqual(BrowserClient().get('/api/health/').json(), {'status': 'ok', 'database': 'ok'})


class PrivacyNoticeTests(ApiTestCase):
    """An account is only created once the person confirms having read the Privacy Notice."""

    def test_without_the_confirmation_no_account_is_created(self):
        for value in (False, None):
            with self.subTest(value=value):
                extra = {} if value is None else {'privacy_notice_accepted': value}
                client = BrowserClient()
                response = client.post(
                    '/api/auth/register/',
                    {'email': 'ana@example.org', 'password': PASSWORD, **extra},
                    format='json',
                )
                self.assertEqual(response.status_code, 400)
                self.assertIn('privacy_notice_accepted', response.json())
        self.assertFalse(User.objects.exists())

    def test_the_confirmation_is_kept_with_the_notice_version(self):
        self.assertEqual(BrowserClient().register().status_code, 201)
        user = User.objects.get()
        self.assertIsNotNone(user.privacy_notice_accepted_at)
        self.assertEqual(user.privacy_notice_version, PRIVACY_NOTICE_VERSION)


class CsrfTokenTests(ApiTestCase):
    """
    The CSRF token reaches the frontend in the X-CSRFToken response header, never through
    a cookie it must read, under cookie names of JUSTSAFE's own (2026-12-09: on a shared
    host another application's "csrftoken" cookie made the check fail).
    """

    def test_the_session_check_gives_the_token_for_the_next_change(self):
        client = BrowserClient()
        token = client.get('/api/auth/session/')['X-CSRFToken']
        response = client.post(
            '/api/auth/login/', {'email': 'x@example.org', 'password': 'nope'}, format='json', HTTP_X_CSRFTOKEN=token
        )
        self.assertEqual(response.status_code, 400)  # past the CSRF check: wrong credentials

    def test_signing_in_renews_the_token_and_gives_the_new_one(self):
        BrowserClient().register()
        client = BrowserClient()
        before = client.csrf_token()
        response = client.login()
        self.assertEqual(response.status_code, 200)
        after = response['X-CSRFToken']
        # The token from before signing in no longer works; the one given does.
        stale = client.patch('/api/profile/', {'country': 'ES'}, format='json', HTTP_X_CSRFTOKEN=before)
        self.assertEqual(stale.status_code, 403)
        self.assertTrue(stale.json()['detail'].startswith('CSRF Failed'))
        fresh = client.patch('/api/profile/', {'country': 'ES'}, format='json', HTTP_X_CSRFTOKEN=after)
        self.assertEqual(fresh.status_code, 200)

    def test_registering_and_signing_out_give_a_token(self):
        client = BrowserClient()
        self.assertTrue(client.register().has_header('X-CSRFToken'))
        response = client.post('/api/auth/logout/')
        self.assertEqual(response.status_code, 204)
        self.assertTrue(response.has_header('X-CSRFToken'))

    def test_another_applications_csrftoken_cookie_changes_nothing(self):
        client = self.signed_in()
        # Set by some other Django application on the same host.
        client.cookies['csrftoken'] = 'x' * 32
        client.cookies['sessionid'] = 'not-ours'
        response = client.patch('/api/profile/', {'country': 'ES'}, format='json')
        self.assertEqual(response.status_code, 200, response.content)
        self.assertTrue(client.get('/api/auth/session/').json()['authenticated'])

    def test_signing_out_ends_the_session(self):
        client = self.signed_in()
        self.assertEqual(client.post('/api/auth/logout/').status_code, 204)
        self.assertFalse(client.get('/api/auth/session/').json()['authenticated'])

    def test_signing_out_without_a_valid_token_is_refused_and_keeps_the_session(self):
        client = self.signed_in()
        response = client.post('/api/auth/logout/', HTTP_X_CSRFTOKEN='y' * 32)
        self.assertEqual(response.status_code, 403)
        self.assertTrue(client.get('/api/auth/session/').json()['authenticated'])


class SharedComputerSignOutTests(ApiTestCase):
    """
    Signing out on a shared computer (2026-12-09): the session ends on the server, not only
    on the device, and nothing of it is left for the next person on the same browser.
    """

    def test_the_session_is_deleted_on_the_server_and_its_cookie_no_longer_works(self):
        ana = self.signed_in('ana@example.org')
        old_cookie = ana.cookies['justsafe_sessionid'].value
        self.assertEqual(ana.post('/api/auth/logout/').status_code, 204)
        # The very same cookie value, replayed by another client: nobody signed in.
        replay = BrowserClient()
        replay.cookies['justsafe_sessionid'] = old_cookie
        self.assertEqual(replay.get('/api/auth/session/').json(), {'authenticated': False, 'account': None})
        self.assertEqual(replay.get('/api/profile/').status_code, 403)

    def test_signing_out_renews_the_csrf_token(self):
        client = self.signed_in()
        before = client.token
        response = client.post('/api/auth/logout/')
        after = response['X-CSRFToken']
        self.assertNotEqual(before, after)
        # The token of the session that ended no longer works; the new one does.
        credentials = {'email': 'ana@example.org', 'password': PASSWORD}
        stale = client.post('/api/auth/login/', credentials, format='json', HTTP_X_CSRFTOKEN=before)
        self.assertEqual(stale.status_code, 403)
        self.assertEqual(client.post('/api/auth/login/', credentials, format='json', HTTP_X_CSRFTOKEN=after).status_code, 200)

    def test_the_next_person_on_the_same_browser_gets_only_their_own_account(self):
        BrowserClient().register(email='bea@example.org')
        browser = self.signed_in('ana@example.org', display_name='Ana')
        self.assertEqual(browser.post('/api/auth/logout/').status_code, 204)
        self.assertEqual(browser.login(email='bea@example.org').status_code, 200)
        session = browser.get('/api/auth/session/').json()
        self.assertEqual(session['account']['email'], 'bea@example.org')
        self.assertNotEqual(browser.get('/api/profile/').json()['display_name'], 'Ana')

    def test_a_refused_sign_out_leaves_the_session_as_it_was(self):
        client = self.signed_in()
        self.assertEqual(client.post('/api/auth/logout/', HTTP_X_CSRFTOKEN='z' * 32).status_code, 403)
        self.assertTrue(client.get('/api/auth/session/').json()['authenticated'])
