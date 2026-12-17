"""
Accounts API. Session authentication (Django's session cookie, HttpOnly) with CSRF
protection on every request that changes something, signed in or not.

GET    /api/auth/session/   is someone signed in? Also sets the CSRF cookie.
POST   /api/auth/register/  create an account (+ profile) and sign in
POST   /api/auth/login/     sign in
POST   /api/auth/logout/    sign out
POST   /api/auth/verify-email/            verify an email from its link (public)
POST   /api/auth/resend-verification/     send the verification link again (signed in)
POST   /api/auth/password-reset/          ask for a reset link (always the same answer)
POST   /api/auth/password-reset/confirm/  set a new password from a reset link
DELETE /api/account/        delete the account and all its data (password required)
GET    /api/profile/        the profile          PATCH /api/profile/  update it
PUT    /api/profile/photo/  upload a photo       DELETE               remove it
"""

from django.contrib.auth import authenticate, login, logout
from django.core.exceptions import ValidationError as DjangoValidationError
from django.db import IntegrityError
from django.utils.decorators import method_decorator
from django.middleware.csrf import get_token, rotate_token
from django.views.decorators.cache import never_cache
from django.views.decorators.csrf import ensure_csrf_cookie
from rest_framework import permissions, serializers, status
from rest_framework.authentication import SessionAuthentication
from rest_framework.parsers import MultiPartParser
from rest_framework.response import Response
from rest_framework.views import APIView

from accounts import services
from accounts.serializers import (
    DUPLICATE_EMAIL,
    EMAIL_REGISTERED,
    LinkSerializer,
    LoginSerializer,
    PasswordResetConfirmSerializer,
    PasswordResetRequestSerializer,
    PasswordConfirmationSerializer,
    PhotoUploadSerializer,
    ProfileSerializer,
    RegisterSerializer,
    account_data,
)

INVALID_CREDENTIALS = 'Email or password is incorrect.'
INVALID_LINK = 'This link is not valid any more. It may have expired or been used already.'
RESET_REQUESTED = 'If an account exists for this email, we have sent you a password reset link.'


class CsrfAlwaysMixin:
    """
    DRF checks CSRF only for signed-in requests; signing in and registering must be
    protected too (login CSRF). Answers 403 in JSON like the rest of the API.
    """

    def initial(self, request, *args, **kwargs):
        super().initial(request, *args, **kwargs)
        if request.method not in permissions.SAFE_METHODS:
            SessionAuthentication().enforce_csrf(request)


# The response header that gives the frontend the current CSRF token, to send back in
# X-CSRFToken. The frontend never reads it from the cookie: another application on the same
# host may set a cookie of the same name (settings: CSRF_COOKIE_NAME). Given by the session
# check and by every change of who is signed in (signing in renews the token).
CSRF_TOKEN_HEADER = 'X-CSRFToken'


def with_csrf_token(request, response: Response) -> Response:
    response[CSRF_TOKEN_HEADER] = get_token(request)
    return response


@method_decorator(ensure_csrf_cookie, name='dispatch')
# Who is signed in changes with every sign-in and sign-out: never kept by a browser or a
# proxy (2026-12-15), so an old "signed in" can never come back after signing out.
@method_decorator(never_cache, name='dispatch')
class SessionView(APIView):
    permission_classes = [permissions.AllowAny]

    def get(self, request):
        if request.user.is_authenticated:
            return with_csrf_token(request, Response({'authenticated': True, 'account': account_data(request.user)}))
        return with_csrf_token(request, Response({'authenticated': False, 'account': None}))


class RegisterView(CsrfAlwaysMixin, APIView):
    permission_classes = [permissions.AllowAny]
    throttle_scope = 'auth'

    def post(self, request):
        serializer = RegisterSerializer(data=request.data)
        if not serializer.is_valid():
            errors = dict(serializer.errors)
            # An already registered email also carries its code (see EMAIL_REGISTERED).
            if any(getattr(e, 'code', None) == EMAIL_REGISTERED for e in serializer.errors.get('email', [])):
                errors['code'] = [EMAIL_REGISTERED]
            return Response(errors, status=status.HTTP_400_BAD_REQUEST)
        data = serializer.validated_data
        try:
            user = services.create_account(data['email'], data['password'], data.get('display_name', ''))
        except IntegrityError:
            # The same email registered at the same moment by another request.
            raise serializers.ValidationError({'email': [DUPLICATE_EMAIL], 'code': [EMAIL_REGISTERED]})
        login(request, user, backend='django.contrib.auth.backends.ModelBackend')
        return with_csrf_token(request, Response(account_data(user), status=status.HTTP_201_CREATED))


class LoginView(CsrfAlwaysMixin, APIView):
    permission_classes = [permissions.AllowAny]
    throttle_scope = 'auth'

    def post(self, request):
        serializer = LoginSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        data = serializer.validated_data
        user = authenticate(request, email=data['email'].strip().lower(), password=data['password'])
        if user is None:
            # One message for an unknown email and a wrong password.
            raise serializers.ValidationError({'non_field_errors': [INVALID_CREDENTIALS]})
        login(request, user)
        return with_csrf_token(request, Response(account_data(user)))


class LogoutView(CsrfAlwaysMixin, APIView):
    permission_classes = [permissions.AllowAny]

    def post(self, request):
        # The session ends on the server (its row is deleted), and the CSRF token is
        # renewed too: nothing of this session is left on the device for the next person
        # (a shared computer, 2026-12-09). The new token comes in the response header.
        logout(request)
        rotate_token(request)
        return with_csrf_token(request, Response(status=status.HTTP_204_NO_CONTENT))


class VerifyEmailView(CsrfAlwaysMixin, APIView):
    # Public: the link may be opened on another device, signed in or not.
    permission_classes = [permissions.AllowAny]
    throttle_scope = 'auth'

    def post(self, request):
        serializer = LinkSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        if services.verify_email(**serializer.validated_data) is None:
            raise serializers.ValidationError({'non_field_errors': [INVALID_LINK]})
        return Response({'email_verified': True})


class ResendVerificationView(APIView):
    throttle_scope = 'email'

    def post(self, request):
        services.resend_verification(request.user)
        return Response(status=status.HTTP_204_NO_CONTENT)


class PasswordResetRequestView(CsrfAlwaysMixin, APIView):
    permission_classes = [permissions.AllowAny]
    throttle_scope = 'email'

    def post(self, request):
        serializer = PasswordResetRequestSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        services.request_password_reset(serializer.validated_data['email'])
        # The same answer whether or not the address has an account.
        return Response({'detail': RESET_REQUESTED})


class PasswordResetConfirmView(CsrfAlwaysMixin, APIView):
    permission_classes = [permissions.AllowAny]
    throttle_scope = 'auth'

    def post(self, request):
        serializer = PasswordResetConfirmSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        data = serializer.validated_data
        try:
            user = services.reset_password(data['uid'], data['token'], data['new_password'])
        except DjangoValidationError as error:
            raise serializers.ValidationError({'new_password': error.messages})
        if user is None:
            raise serializers.ValidationError({'non_field_errors': [INVALID_LINK]})
        return Response(status=status.HTTP_204_NO_CONTENT)


class AccountView(APIView):
    def delete(self, request):
        serializer = PasswordConfirmationSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        if not request.user.check_password(serializer.validated_data['password']):
            raise serializers.ValidationError({'password': ['The password is incorrect.']})
        user = request.user
        # As when signing out: the session ends and the CSRF token is renewed (2026-12-09).
        logout(request)
        rotate_token(request)
        services.delete_account(user)
        return with_csrf_token(request, Response(status=status.HTTP_204_NO_CONTENT))


class ProfileView(APIView):
    def get(self, request):
        return Response(ProfileSerializer(services.profile_of(request.user)).data)

    def patch(self, request):
        serializer = ProfileSerializer(services.profile_of(request.user), data=request.data, partial=True)
        serializer.is_valid(raise_exception=True)
        serializer.save()
        return Response(serializer.data)


class ProfilePhotoView(APIView):
    parser_classes = [MultiPartParser]

    def put(self, request):
        serializer = PhotoUploadSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        profile = services.profile_of(request.user)
        try:
            services.set_profile_photo(profile, serializer.validated_data['photo'])
        except DjangoValidationError as error:
            raise serializers.ValidationError({'photo': error.messages})
        return Response(ProfileSerializer(profile).data)

    def delete(self, request):
        profile = services.remove_profile_photo(services.profile_of(request.user))
        return Response(ProfileSerializer(profile).data)
