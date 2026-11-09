from django.contrib.auth.password_validation import validate_password
from django.core.exceptions import ValidationError as DjangoValidationError
from rest_framework import serializers

from accounts.models import DISPLAY_NAME_MAX_LENGTH, Profile, User
from accounts.validators import validate_country_code

# Registration says so when an email already has an account, with a stable code the
# frontend uses to offer Sign in / Forgot your password? (a conscious MVP decision for
# usability: it lets anyone check whether an address is registered; see backend/README.md).
DUPLICATE_EMAIL = 'This email is already registered.'
PRIVACY_NOTICE_REQUIRED = 'To create an account, confirm that you have read the Privacy Notice.'
EMAIL_REGISTERED = 'email_registered'


class ProfileSerializer(serializers.ModelSerializer):
    """The editable profile. The photo has its own endpoint (upload / remove)."""

    photo_url = serializers.SerializerMethodField()
    # Declared here so a lowercase code ("es") is accepted and stored as "ES".
    country = serializers.CharField(max_length=2, required=False, allow_blank=True)

    class Meta:
        model = Profile
        fields = ['display_name', 'country', 'birth_year', 'photo_url']

    def get_photo_url(self, profile):
        return profile.photo.url if profile.photo else None

    def validate_display_name(self, value):
        return value.strip()

    def validate_country(self, value):
        code = value.strip().upper()
        try:
            validate_country_code(code)
        except DjangoValidationError as error:
            raise serializers.ValidationError(error.messages)
        return code


def account_data(user: User) -> dict:
    """What the frontend needs to know about the signed-in account."""
    profile = getattr(user, 'profile', None) or Profile(user=user)
    return {'email': user.email, 'email_verified': user.email_verified, 'profile': ProfileSerializer(profile).data}


class RegisterSerializer(serializers.Serializer):
    email = serializers.EmailField(max_length=254)
    password = serializers.CharField(write_only=True, trim_whitespace=False, max_length=128)
    display_name = serializers.CharField(max_length=DISPLAY_NAME_MAX_LENGTH, required=False, allow_blank=True)
    # The person has read the Privacy Notice (a required, unticked box in the form).
    privacy_notice_accepted = serializers.BooleanField(required=True)

    def validate_privacy_notice_accepted(self, value):
        if value is not True:
            raise serializers.ValidationError(PRIVACY_NOTICE_REQUIRED)
        return value

    def validate_email(self, value):
        email = value.strip().lower()
        if User.objects.filter(email__iexact=email).exists():
            raise serializers.ValidationError(DUPLICATE_EMAIL, code=EMAIL_REGISTERED)
        return email

    def validate(self, data):
        try:
            validate_password(data['password'], user=User(email=data['email']))
        except DjangoValidationError as error:
            raise serializers.ValidationError({'password': error.messages})
        return data


class LoginSerializer(serializers.Serializer):
    email = serializers.EmailField(max_length=254)
    password = serializers.CharField(write_only=True, trim_whitespace=False, max_length=128)


class PasswordConfirmationSerializer(serializers.Serializer):
    password = serializers.CharField(write_only=True, trim_whitespace=False, max_length=128)


class LinkSerializer(serializers.Serializer):
    # From a verification or reset link: the encoded user id and the token.
    uid = serializers.CharField(max_length=64)
    token = serializers.CharField(max_length=128)


class PasswordResetRequestSerializer(serializers.Serializer):
    email = serializers.EmailField(max_length=254)


class PasswordResetConfirmSerializer(LinkSerializer):
    new_password = serializers.CharField(write_only=True, trim_whitespace=False, max_length=128)


class PhotoUploadSerializer(serializers.Serializer):
    photo = serializers.FileField()
