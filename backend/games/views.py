from rest_framework import status
from rest_framework.response import Response
from rest_framework.views import APIView

from games import services
from games.serializers import GameInputSerializer, GameSerializer

DEFAULT_RECENT = 5
MAX_RECENT = 20


class GamesView(APIView):
    """
    GET  /api/games/?limit=5  the account holder's most recent saved games (newest first)
    POST /api/games/          save a finished game (201; 200 if it was already saved)

    Only the signed-in user's own games: there is no way to read another account's.
    """

    def get(self, request):
        try:
            limit = min(max(int(request.query_params.get('limit', DEFAULT_RECENT)), 1), MAX_RECENT)
        except ValueError:
            limit = DEFAULT_RECENT
        games = services.recent_games(request.user, limit)
        return Response(GameSerializer(games, many=True).data)

    def post(self, request):
        serializer = GameInputSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        game, created = services.record_game(request.user, serializer.validated_data)
        return Response(GameSerializer(game).data, status=status.HTTP_201_CREATED if created else status.HTTP_200_OK)


class StatsView(APIView):
    """GET /api/stats/ — the account holder's statistics, derived from their saved games."""

    def get(self, request):
        return Response(services.statistics(request.user))
