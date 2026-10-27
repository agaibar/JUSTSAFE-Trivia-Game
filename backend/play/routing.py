from django.urls import path

from play.consumers import HealthConsumer

# Every WebSocket lives under /ws/ (the frontend's dev server forwards it, like /api/).
websocket_urlpatterns = [
    path('ws/health/', HealthConsumer.as_asgi()),
]
