"""
Django settings for the JUSTSAFE Trivia backend.

Development and testing only: SQLite as the local database, accounts with fictitious data
(no real pilot before the personal-data review, MVP_DECISIONS.md §9). Values that change
between machines or environments come from environment variables (see .env.example); the
defaults are safe for local development only.
"""

import os
from pathlib import Path

from django.core.exceptions import ImproperlyConfigured

BASE_DIR = Path(__file__).resolve().parent.parent


def env_bool(name: str, default: bool) -> bool:
    value = os.environ.get(name)
    return default if value is None else value.strip().lower() in {'1', 'true', 'yes', 'on'}


def env_list(name: str, default: list[str]) -> list[str]:
    value = os.environ.get(name)
    return default if value is None else [item.strip() for item in value.split(',') if item.strip()]


# Development defaults. Any shared or deployed environment must set DJANGO_SECRET_KEY,
# DJANGO_DEBUG=false and DJANGO_ALLOWED_HOSTS (deployment is a later phase).
DEVELOPMENT_SECRET_KEY = 'django-insecure-local-development-only'
SECRET_KEY = os.environ.get('DJANGO_SECRET_KEY', DEVELOPMENT_SECRET_KEY)
DEBUG = env_bool('DJANGO_DEBUG', True)
# Debug off means a shared or deployed environment: it must bring its own secret key.
if not DEBUG and SECRET_KEY == DEVELOPMENT_SECRET_KEY:
    raise ImproperlyConfigured('Set DJANGO_SECRET_KEY when DJANGO_DEBUG is off.')
ALLOWED_HOSTS = env_list('DJANGO_ALLOWED_HOSTS', ['localhost', '127.0.0.1'])
# Origins allowed to send changes besides the API's own (the frontend normally reaches the
# API on the same origin: the Vite proxy in development, a reverse proxy when deployed).
CSRF_TRUSTED_ORIGINS = env_list('DJANGO_CSRF_TRUSTED_ORIGINS', [])


INSTALLED_APPS = [
    # ASGI server: first, so `runserver` serves HTTP and WebSockets (Channels).
    'daphne',
    'django.contrib.contenttypes',
    'django.contrib.auth',
    'django.contrib.sessions',
    'rest_framework',
    # Shared endpoints (health).
    'api',
    # Identity: email accounts and their profile.
    'accounts',
    # Saved games and the statistics derived from them.
    'games',
    # Multiplayer (multiple devices): realtime transport and the server's game rules.
    'play',
]

MIDDLEWARE = [
    'django.middleware.security.SecurityMiddleware',
    'django.contrib.sessions.middleware.SessionMiddleware',
    'django.middleware.common.CommonMiddleware',
    'django.middleware.csrf.CsrfViewMiddleware',
    'django.contrib.auth.middleware.AuthenticationMiddleware',
]

ROOT_URLCONF = 'config.urls'

WSGI_APPLICATION = 'config.wsgi.application'
ASGI_APPLICATION = 'config.asgi.application'

# Channels: how WebSocket events reach every connected device. In memory by default
# (one server process: development, LAN tests, automated tests). With REDIS_URL set, Redis
# carries them between processes (production, or a multi-process test) — it then needs
# `pip install channels-redis`. Redis only delivers events: the game state is stored in
# the database (MULTIPLAYER_TECHNICAL_DESIGN.md §5).
REDIS_URL = os.environ.get('REDIS_URL', '')
CHANNEL_LAYERS = {
    'default': (
        {'BACKEND': 'channels_redis.core.RedisChannelLayer', 'CONFIG': {'hosts': [REDIS_URL]}}
        if REDIS_URL
        else {'BACKEND': 'channels.layers.InMemoryChannelLayer'}
    )
}


# Database: SQLite, for local development and tests only. The file lives in the backend
# folder and is never committed (.gitignore). PostgreSQL is planned for any shared or
# deployed environment (later phase).
DATABASES = {
    'default': {
        'ENGINE': 'django.db.backends.sqlite3',
        'NAME': Path(os.environ.get('DJANGO_SQLITE_PATH', BASE_DIR / 'db.sqlite3')),
        # Several devices change a room at once (multiplayer): a write waits for another
        # instead of failing, and a transaction takes the write lock at its start, so two
        # transactions never deadlock upgrading their locks (MULTIPLAYER_TECHNICAL_DESIGN.md
        # §5, C1-13).
        'OPTIONS': {'timeout': 20, 'transaction_mode': 'IMMEDIATE'},
    }
}


# Internationalization
LANGUAGE_CODE = 'en'
TIME_ZONE = 'UTC'
USE_I18N = True
USE_TZ = True


DEFAULT_AUTO_FIELD = 'django.db.models.BigAutoField'


# Accounts: the email is the login (accounts.User). Django's password hashing and the
# standard password rules.
AUTH_USER_MODEL = 'accounts.User'
AUTH_PASSWORD_VALIDATORS = [
    {'NAME': 'django.contrib.auth.password_validation.UserAttributeSimilarityValidator'},
    {'NAME': 'django.contrib.auth.password_validation.MinimumLengthValidator'},
    {'NAME': 'django.contrib.auth.password_validation.CommonPasswordValidator'},
    {'NAME': 'django.contrib.auth.password_validation.NumericPasswordValidator'},
]

# Session authentication: an HttpOnly session cookie and a CSRF cookie. The frontend never
# reads the CSRF cookie: the API gives it the token in an X-CSRFToken response header
# (accounts/views.py) and it sends it back in X-CSRFToken. Cookies are Secure whenever
# debug is off (HTTPS).
# Cookie names of their own (2026-12-09): a shared server (development.ibercivis.es) hosts
# other applications whose Django sets the default "sessionid" and "csrftoken"; two CSRF
# cookies of one name on a page made the check fail ("CSRF token … incorrect").
SESSION_COOKIE_NAME = os.environ.get('DJANGO_SESSION_COOKIE_NAME', 'justsafe_sessionid')
CSRF_COOKIE_NAME = os.environ.get('DJANGO_CSRF_COOKIE_NAME', 'justsafe_csrftoken')
SESSION_COOKIE_SAMESITE = 'Lax'
CSRF_COOKIE_SAMESITE = 'Lax'
SESSION_COOKIE_SECURE = not DEBUG
CSRF_COOKIE_SECURE = not DEBUG


# Account emails (verification, password reset). The backend is chosen by
# DJANGO_EMAIL_BACKEND: "console" (default: printed in the terminal running Django),
# "file" (one .eml file per email in backend/sent-emails/, git-ignored) or "smtp" (a real
# mail server, configured only through environment variables — never in the code). See
# backend/README.md for local testing with a free SMTP catcher (Mailpit).
EMAIL_BACKENDS = {
    'console': 'django.core.mail.backends.console.EmailBackend',
    'file': 'django.core.mail.backends.filebased.EmailBackend',
    'smtp': 'django.core.mail.backends.smtp.EmailBackend',
}
EMAIL_BACKEND = EMAIL_BACKENDS[os.environ.get('DJANGO_EMAIL_BACKEND', 'console')]
EMAIL_FILE_PATH = Path(os.environ.get('DJANGO_EMAIL_FILE_PATH', BASE_DIR / 'sent-emails'))
EMAIL_HOST = os.environ.get('DJANGO_EMAIL_HOST', 'localhost')
EMAIL_PORT = int(os.environ.get('DJANGO_EMAIL_PORT', '25'))
EMAIL_HOST_USER = os.environ.get('DJANGO_EMAIL_HOST_USER', '')
EMAIL_HOST_PASSWORD = os.environ.get('DJANGO_EMAIL_HOST_PASSWORD', '')
EMAIL_USE_TLS = env_bool('DJANGO_EMAIL_USE_TLS', False)
EMAIL_USE_SSL = env_bool('DJANGO_EMAIL_USE_SSL', False)
EMAIL_TIMEOUT = 10
DEFAULT_FROM_EMAIL = os.environ.get('DJANGO_DEFAULT_FROM_EMAIL', 'JUSTSAFE Trivia <no-reply@localhost>')
# Where the links in the emails lead: the frontend (its #verify-email/… and
# #reset-password/… screens).
FRONTEND_URL = os.environ.get('DJANGO_FRONTEND_URL', 'http://localhost:5199')
# How long a verification or reset link works (Django's token mechanism), in seconds.
PASSWORD_RESET_TIMEOUT = int(os.environ.get('DJANGO_LINK_TIMEOUT_SECONDS', str(24 * 60 * 60)))
# Emails are sent off the request (see accounts/emails.py); tests send them inline.
ACCOUNT_EMAILS_IN_BACKGROUND = True

# Multiplayer question content (play/content.py): by default the frontend's own JSON, the
# real bank (src/content), with or without DEBUG (2026-11-30: no practice questions any
# more). A directory with categories.json and questions/*.json replaces it.
PLAY_CONTENT_DIR = os.environ.get('DJANGO_PLAY_CONTENT_DIR') or None


# Uploaded files (profile photos) through Django's storage API: the local media/ folder
# in development (git-ignored). An external object storage replaces it later in STORAGES,
# without changing the models. Under /api/ so one proxy rule serves the whole backend.
# A deployment whose API has another public address sets DJANGO_MEDIA_URL to match (e.g.
# /justsafe-api/media/), and serves MEDIA_ROOT there itself: Django serves it only in debug.
MEDIA_ROOT = Path(os.environ.get('DJANGO_MEDIA_ROOT', BASE_DIR / 'media'))
MEDIA_URL = os.environ.get('DJANGO_MEDIA_URL', '/api/media/')


# Django REST Framework: JSON, session authentication, and every endpoint private unless
# it says otherwise (health, session, register, login, logout are public). Sign-in and
# registration attempts, and requests that send an email, are limited per client.
REST_FRAMEWORK = {
    'DEFAULT_RENDERER_CLASSES': ['rest_framework.renderers.JSONRenderer'],
    'DEFAULT_PARSER_CLASSES': ['rest_framework.parsers.JSONParser'],
    'DEFAULT_AUTHENTICATION_CLASSES': ['rest_framework.authentication.SessionAuthentication'],
    'DEFAULT_PERMISSION_CLASSES': ['rest_framework.permissions.IsAuthenticated'],
    'DEFAULT_THROTTLE_CLASSES': ['rest_framework.throttling.ScopedRateThrottle'],
    # auth: sign-in, registration and links; email: requests that send an email; rooms:
    # creating and joining multiplayer rooms.
    'DEFAULT_THROTTLE_RATES': {'auth': '10/minute', 'email': '5/hour', 'rooms': '30/minute'},
}
