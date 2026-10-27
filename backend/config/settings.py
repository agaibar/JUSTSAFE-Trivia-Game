"""
Django settings for the JUSTSAFE Trivia backend.

Development foundation only: SQLite as the local database, no accounts yet. Values that
change between machines or environments come from environment variables (see
.env.example); the defaults are safe for local development only.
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


INSTALLED_APPS = [
    # Required by Django REST Framework (and later by accounts).
    'django.contrib.contenttypes',
    'django.contrib.auth',
    'rest_framework',
    # The HTTP API: shared endpoints (health). Domain apps (accounts, games, players…)
    # will be added beside it in later phases.
    'api',
]

MIDDLEWARE = [
    'django.middleware.security.SecurityMiddleware',
    'django.middleware.common.CommonMiddleware',
]

ROOT_URLCONF = 'config.urls'

WSGI_APPLICATION = 'config.wsgi.application'


# Database: SQLite, for local development and tests only. The file lives in the backend
# folder and is never committed (.gitignore). PostgreSQL is planned for any shared or
# deployed environment (later phase).
DATABASES = {
    'default': {
        'ENGINE': 'django.db.backends.sqlite3',
        'NAME': Path(os.environ.get('DJANGO_SQLITE_PATH', BASE_DIR / 'db.sqlite3')),
    }
}


# Internationalization
LANGUAGE_CODE = 'en'
TIME_ZONE = 'UTC'
USE_I18N = True
USE_TZ = True


DEFAULT_AUTO_FIELD = 'django.db.models.BigAutoField'


# Django REST Framework: JSON only, no authentication yet (accounts are a later phase).
REST_FRAMEWORK = {
    'DEFAULT_RENDERER_CLASSES': ['rest_framework.renderers.JSONRenderer'],
    'DEFAULT_PARSER_CLASSES': ['rest_framework.parsers.JSONParser'],
    'DEFAULT_AUTHENTICATION_CLASSES': [],
    'DEFAULT_PERMISSION_CLASSES': ['rest_framework.permissions.AllowAny'],
    'UNAUTHENTICATED_USER': None,
}
