from django.db import DatabaseError, connection
from rest_framework import status
from rest_framework.permissions import AllowAny
from rest_framework.response import Response
from rest_framework.views import APIView


class HealthView(APIView):
    """
    GET /api/health/ — is the backend running, and can it reach its database?

    200 {"status": "ok", "database": "ok"}
    503 {"status": "error", "database": "unavailable"}

    Lets the frontend (later) and developers tell a frontend problem from a backend one,
    and gives deployment checks a simple target.
    """

    # Always public, whatever authentication the rest of the API adds later.
    authentication_classes = []
    permission_classes = [AllowAny]

    def get(self, request):
        try:
            connection.ensure_connection()
        except DatabaseError:
            return Response(
                {'status': 'error', 'database': 'unavailable'},
                status=status.HTTP_503_SERVICE_UNAVAILABLE,
            )
        return Response({'status': 'ok', 'database': 'ok'})
