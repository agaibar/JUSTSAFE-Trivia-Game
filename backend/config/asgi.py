"""
ASGI entry point: HTTP (the existing Django views and REST API) and WebSockets (Channels).

Run in development with `python manage.py runserver` (Daphne serves it, because `daphne`
is first in INSTALLED_APPS). WebSockets only accept browsers from the allowed hosts
(Origin check) and know the signed-in user from the session cookie, like the REST API.
"""

import os

from django.core.asgi import get_asgi_application

os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'config.settings')

# Django must be set up before anything that imports models.
django_asgi_app = get_asgi_application()

from channels.auth import AuthMiddlewareStack  # noqa: E402
from channels.routing import ProtocolTypeRouter, URLRouter  # noqa: E402
from channels.security.websocket import AllowedHostsOriginValidator  # noqa: E402

from play.routing import websocket_urlpatterns  # noqa: E402

application = ProtocolTypeRouter(
    {
        'http': django_asgi_app,
        'websocket': AllowedHostsOriginValidator(AuthMiddlewareStack(URLRouter(websocket_urlpatterns))),
    }
)
