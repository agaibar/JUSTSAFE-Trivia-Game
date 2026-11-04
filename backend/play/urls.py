from django.urls import path

from play.views import JoinRoomView, LeaveRoomView, RemovePlayerView, RoomsView, RoomView

app_name = 'play'

urlpatterns = [
    path('rooms/', RoomsView.as_view(), name='rooms'),
    path('rooms/<str:code>/', RoomView.as_view(), name='room'),
    path('rooms/<str:code>/join/', JoinRoomView.as_view(), name='join'),
    path('rooms/<str:code>/leave/', LeaveRoomView.as_view(), name='leave'),
    path('rooms/<str:code>/remove/', RemovePlayerView.as_view(), name='remove'),
]
