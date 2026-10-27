import os
import subprocess
import sys
from io import StringIO
from pathlib import Path

from django.conf import settings
from django.core.management import call_command
from django.test import TestCase


class FoundationTests(TestCase):
    def test_configuration_passes_the_system_checks(self):
        call_command('check', stdout=StringIO())

    def test_development_database_is_sqlite(self):
        self.assertEqual(settings.DATABASES['default']['ENGINE'], 'django.db.backends.sqlite3')

    def test_migrations_apply_and_none_are_missing(self):
        call_command('migrate', verbosity=0, stdout=StringIO())
        # Fails if a model change has no migration.
        call_command('makemigrations', '--check', '--dry-run', verbosity=0, stdout=StringIO())

    def test_rest_framework_answers_with_json_only(self):
        renderers = settings.REST_FRAMEWORK['DEFAULT_RENDERER_CLASSES']
        self.assertEqual(renderers, ['rest_framework.renderers.JSONRenderer'])

    def test_debug_off_requires_a_real_secret_key(self):
        # Settings are read once per process: check them in a fresh one.
        backend = Path(settings.BASE_DIR)
        env = {k: v for k, v in os.environ.items() if k != 'DJANGO_SECRET_KEY'}
        env.update(DJANGO_DEBUG='false', DJANGO_SETTINGS_MODULE='config.settings')
        command = [sys.executable, '-c', 'import django; django.setup()']
        refused = subprocess.run(command, cwd=backend, env=env, capture_output=True, text=True)
        self.assertNotEqual(refused.returncode, 0)
        self.assertIn('Set DJANGO_SECRET_KEY', refused.stderr)
        env['DJANGO_SECRET_KEY'] = 'a-test-only-secret'
        accepted = subprocess.run(command, cwd=backend, env=env, capture_output=True, text=True)
        self.assertEqual(accepted.returncode, 0, accepted.stderr)
