from unittest import mock

from django.db import DatabaseError
from django.test import TestCase
from django.urls import reverse
from rest_framework.permissions import AllowAny

from api.views import HealthView


class HealthEndpointTests(TestCase):
    url = '/api/health/'

    def test_is_routed_under_api(self):
        self.assertEqual(reverse('api:health'), self.url)

    def test_returns_ok_as_json(self):
        response = self.client.get(self.url)
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response['Content-Type'], 'application/json')
        self.assertEqual(response.json(), {'status': 'ok', 'database': 'ok'})

    def test_reports_an_unreachable_database_as_unavailable(self):
        with mock.patch('api.views.connection.ensure_connection', side_effect=DatabaseError):
            response = self.client.get(self.url)
        self.assertEqual(response.status_code, 503)
        self.assertEqual(response.json(), {'status': 'error', 'database': 'unavailable'})

    def test_only_reads(self):
        for method in ('post', 'put', 'patch', 'delete'):
            with self.subTest(method=method):
                response = getattr(self.client, method)(self.url, {}, content_type='application/json')
                self.assertEqual(response.status_code, 405)
                self.assertEqual(response['Content-Type'], 'application/json')

    def test_is_public_whatever_authentication_is_added_later(self):
        self.assertEqual(HealthView.authentication_classes, [])
        self.assertEqual(HealthView.permission_classes, [AllowAny])
