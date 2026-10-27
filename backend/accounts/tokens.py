"""
One-time links, built on Django's own token mechanism (PasswordResetTokenGenerator): a
token is an HMAC of the user's current state and a timestamp, signed with SECRET_KEY.
Nothing is stored; a token expires after settings.PASSWORD_RESET_TIMEOUT, and stops
working as soon as the state it was made from changes.

- Password reset: Django's default_token_generator (invalid once the password changes or
  the user signs in).
- Email verification: the same mechanism with its own salt (a reset token cannot verify an
  email, nor the reverse) and the address and verification state in the hash (invalid once
  the email is verified or changed).
"""

from django.contrib.auth.tokens import PasswordResetTokenGenerator, default_token_generator
from django.utils.encoding import force_bytes, force_str
from django.utils.http import urlsafe_base64_decode, urlsafe_base64_encode

from accounts.models import User

password_reset_tokens = default_token_generator


class EmailVerificationTokenGenerator(PasswordResetTokenGenerator):
    key_salt = 'justsafe.accounts.EmailVerificationTokenGenerator'

    def _make_hash_value(self, user, timestamp):
        return f'{user.pk}{user.email}{user.email_verified}{timestamp}'


email_verification_tokens = EmailVerificationTokenGenerator()


def uid_of(user: User) -> str:
    return urlsafe_base64_encode(force_bytes(user.pk))


def user_from_link(uid: str, token: str, generator) -> User | None:
    """The active user a link was made for, if the token is valid; never says why not."""
    try:
        user = User.objects.get(pk=force_str(urlsafe_base64_decode(uid)), is_active=True)
    except (TypeError, ValueError, OverflowError, User.DoesNotExist):
        return None
    return user if generator.check_token(user, token) else None
