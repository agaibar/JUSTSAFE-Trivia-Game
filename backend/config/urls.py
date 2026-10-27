"""Root URLs: every endpoint lives under /api/."""

import mimetypes

from django.conf import settings
from django.conf.urls.static import static
from django.urls import include, path

urlpatterns = [
    path('api/', include('api.urls')),
    path('api/', include('accounts.urls')),
    path('api/', include('games.urls')),
    path('api/', include('play.urls')),
]

# Development only: Django serves the uploaded photos (static() does nothing when debug is
# off; a deployment serves them from its storage).
# Photos are stored as WebP, which some systems' MIME tables (Windows) do not list.
mimetypes.add_type('image/webp', '.webp')
urlpatterns += static(settings.MEDIA_URL, document_root=settings.MEDIA_ROOT)
