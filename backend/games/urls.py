from django.urls import path

from games.views import GamesView, StatsView

app_name = 'games'

urlpatterns = [
    path('games/', GamesView.as_view(), name='games'),
    path('stats/', StatsView.as_view(), name='stats'),
]
