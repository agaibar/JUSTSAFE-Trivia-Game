"""
Accounts: who saves games. A registered person has a User (identity: email + password,
Django's authentication) and a Profile (optional, non-sensitive presentation data).

Guests have nothing here: playing as a guest is a frontend state, never a fake account.

Personal data is kept to what has a purpose (see MVP_DECISIONS.md §9): the email to sign
in; optionally a display name, a photo, a country and a birth year (never a full date of
birth). Deleting a User deletes everything that belongs to it (profile, photo file, saved
games): see accounts/services.py delete_account.
"""

import uuid
from pathlib import Path

from django.contrib.auth.base_user import AbstractBaseUser, BaseUserManager
from django.contrib.auth.models import PermissionsMixin
from django.core.validators import MinValueValidator
from django.db import models
from django.utils import timezone

from accounts.countries import COUNTRY_CODES
from accounts.validators import validate_birth_year, validate_country_code

MIN_BIRTH_YEAR = 1900
DISPLAY_NAME_MAX_LENGTH = 40


class UserManager(BaseUserManager):
    use_in_migrations = True

    def create_user(self, email, password=None, **extra_fields):
        if not email:
            raise ValueError('An email address is required.')
        user = self.model(email=self.normalize_email(email).lower(), **extra_fields)
        user.set_password(password)
        user.save(using=self._db)
        return user

    def create_superuser(self, email, password=None, **extra_fields):
        extra_fields.update(is_staff=True, is_superuser=True)
        return self.create_user(email, password, **extra_fields)


class User(AbstractBaseUser, PermissionsMixin):
    """The account: the email is the login (no username); no names are stored here."""

    email = models.EmailField(unique=True)
    # Set when the person opens the verification link (or a password reset link, which
    # proves the same). An unverified account can still sign in and play (MVP policy).
    email_verified = models.BooleanField(default=False)
    is_active = models.BooleanField(default=True)
    is_staff = models.BooleanField(default=False)
    date_joined = models.DateTimeField(default=timezone.now)
    # When the person confirmed, creating the account, that they had read the Privacy
    # Notice, and which version of it (PRIVACY_NOTICE_VERSION): a later version can be
    # shown again to those who read an earlier one. Not a consent to any processing (its
    # legal basis is decided in the data protection review).
    privacy_notice_accepted_at = models.DateTimeField(null=True, blank=True)
    privacy_notice_version = models.CharField(max_length=40, blank=True)

    objects = UserManager()

    USERNAME_FIELD = 'email'
    EMAIL_FIELD = 'email'
    REQUIRED_FIELDS = []

    def __str__(self):
        return self.email


def profile_photo_path(instance, filename):
    # A random name: the file name never carries the email, a user id or the original name.
    return f'profile-photos/{uuid.uuid4().hex}{Path(filename).suffix.lower()}'


class Profile(models.Model):
    """
    How a person appears in the game. Every field is optional. Extensible later (avatar,
    language, synced accessibility preferences) without touching the User.
    """

    user = models.OneToOneField(User, on_delete=models.CASCADE, related_name='profile')
    display_name = models.CharField(max_length=DISPLAY_NAME_MAX_LENGTH, blank=True)
    # Stored through Django's storage API (local media/ in development); swapping in an
    # external object storage later changes settings.STORAGES, not this model.
    photo = models.ImageField(upload_to=profile_photo_path, blank=True)
    country = models.CharField(max_length=2, blank=True, validators=[validate_country_code])
    birth_year = models.PositiveSmallIntegerField(
        null=True, blank=True, validators=[MinValueValidator(MIN_BIRTH_YEAR), validate_birth_year]
    )
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        constraints = [
            models.CheckConstraint(
                condition=models.Q(birth_year__isnull=True) | models.Q(birth_year__gte=MIN_BIRTH_YEAR),
                name='profile_birth_year_from_1900',
            ),
            models.CheckConstraint(
                condition=models.Q(country='') | models.Q(country__in=sorted(COUNTRY_CODES)),
                name='profile_country_iso_code',
            ),
        ]

    def __str__(self):
        return self.display_name or f'Profile {self.pk}'
