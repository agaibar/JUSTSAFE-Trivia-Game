"""
Account operations, kept out of the views so the API stays thin and the rules are
testable on their own.
"""

import hashlib

from django.contrib.auth.password_validation import validate_password
from django.core.cache import cache
from django.db import transaction
from django.utils import timezone

from accounts.emails import send_password_reset_email, send_verification_email
from accounts.models import Profile, User
from accounts.photos import prepare_profile_photo
from accounts.tokens import email_verification_tokens, password_reset_tokens, user_from_link

# The same address gets at most one reset email in this time, whoever asks (on top of the
# per-client request limit), so nobody can flood someone's inbox.
RESET_EMAIL_COOLDOWN_SECONDS = 10 * 60


# The Privacy Notice shown at account creation. 'draft': a placeholder until the data
# protection review provides the definitive text (then a new version string).
PRIVACY_NOTICE_VERSION = 'mvp-draft-2026-11-19'


@transaction.atomic
def create_account(email: str, password: str, display_name: str = '') -> User:
    """
    A new account always comes with its profile. Created only once the person has confirmed
    reading the Privacy Notice (RegisterSerializer): when, and which version, are kept.
    """
    user = User.objects.create_user(
        email=email,
        password=password,
        privacy_notice_accepted_at=timezone.now(),
        privacy_notice_version=PRIVACY_NOTICE_VERSION,
    )
    Profile.objects.create(user=user, display_name=display_name.strip())
    # Once the account really exists (never for a rolled-back registration).
    transaction.on_commit(lambda: send_verification_email(user))
    return user


# --- Email verification ------------------------------------------------------------------


def resend_verification(user: User) -> bool:
    """Sends a new verification link; False if the email is already verified."""
    if user.email_verified:
        return False
    send_verification_email(user)
    return True


def verify_email(uid: str, token: str) -> User | None:
    """Marks the email of a valid link as verified. The link then stops working."""
    user = user_from_link(uid, token, email_verification_tokens)
    if user is None:
        return None
    user.email_verified = True
    user.save(update_fields=['email_verified'])
    return user


# --- Password reset (Django's tokens) -----------------------------------------------------------


def request_password_reset(email: str) -> None:
    """
    Sends a reset link if an active account has this email. The caller always answers the
    same, so nobody learns whether an address has an account.
    """
    address = email.strip().lower()
    key = 'password-reset:' + hashlib.sha256(address.encode()).hexdigest()
    if not cache.add(key, True, RESET_EMAIL_COOLDOWN_SECONDS):
        return
    user = User.objects.filter(email__iexact=address, is_active=True).first()
    if user is not None:
        send_password_reset_email(user)


def reset_password(uid: str, token: str, new_password: str) -> User | None:
    """
    Sets a new password from a valid reset link (Django's password rules apply; raises
    ValidationError). The link then stops working, and the email counts as verified: the
    person has just proved they receive it.
    """
    user = user_from_link(uid, token, password_reset_tokens)
    if user is None:
        return None
    validate_password(new_password, user=user)
    user.set_password(new_password)
    user.email_verified = True
    user.save(update_fields=['password', 'email_verified'])
    return user


def profile_of(user: User) -> Profile:
    profile, _ = Profile.objects.get_or_create(user=user)
    return profile


def set_profile_photo(profile: Profile, upload) -> Profile:
    """Validates and re-encodes the upload; the previous photo file is removed."""
    photo = prepare_profile_photo(upload)
    previous = profile.photo.name
    profile.photo.save(photo.name, photo, save=True)
    if previous:
        delete_file_after_commit(profile.photo.storage, previous)
    return profile


def remove_profile_photo(profile: Profile) -> Profile:
    if profile.photo:
        name, storage = profile.photo.name, profile.photo.storage
        profile.photo = ''
        profile.save(update_fields=['photo', 'updated_at'])
        delete_file_after_commit(storage, name)
    return profile


@transaction.atomic
def delete_account(user: User) -> None:
    """
    Deletes the account and everything that belongs to it: the profile, every saved game
    with its category results (database cascade), and the photo file (accounts/signals.py,
    so it also happens when a user is deleted any other way). Nothing personal is left.
    """
    user.delete()


def delete_file_after_commit(storage, name: str) -> None:
    # Only once the database change is final, so a failed transaction never loses a file
    # that is still referenced.
    transaction.on_commit(lambda: storage.delete(name))
