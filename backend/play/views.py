"""
Rooms API (MULTIPLAYER_TECHNICAL_DESIGN.md §14.2, C1-10): joining and leaving are REST, so
they answer even when no socket is open. Open to guests: no account is needed to play.

POST /api/rooms/               create a room; the creator is its host (returns the token)
GET  /api/rooms/<code>/        can this room be joined? (anyone with the code)
POST /api/rooms/<code>/join/   join, or resume this device's / account's participant
POST /api/rooms/<code>/leave/  leave (the device's token)
POST /api/rooms/<code>/remove/ the host removes a player from the lobby (B9)

The room's flow (start, later the game) is on the WebSocket: play/consumers.py.
"""

from django.utils import timezone
from rest_framework import permissions, status
from rest_framework.response import Response
from rest_framework.views import APIView

from play import rooms
from play.events import broadcast
from play.serializers import (
    CreateRoomSerializer,
    JoinRoomSerializer,
    RemovePlayerSerializer,
    TokenSerializer,
    room_preview,
    room_snapshot,
)

ERROR_STATUS = {
    'not_found': status.HTTP_404_NOT_FOUND,
    'not_participant': status.HTTP_403_FORBIDDEN,
    'not_host': status.HTTP_403_FORBIDDEN,
    'not_in_room': status.HTTP_404_NOT_FOUND,
    'busy': status.HTTP_503_SERVICE_UNAVAILABLE,
}

# Plain words for the person (the frontend may show its own).
ERROR_TEXT = {
    'not_found': 'This room is no longer available.',
    'closed': 'This room is no longer available.',
    'started': 'This game has already started. New players cannot join.',
    'full': 'This room is full.',
    'left': 'You left this game.',
    'not_participant': 'You are not in this room.',
    'not_host': 'Only the host can do this.',
    'not_in_room': 'This player is no longer in the room.',
    'busy': 'Please try again.',
    'account_in_room': 'This account is already in this game. Use another account or join as a guest.',
}


def refused(error: rooms.RoomError) -> Response:
    return Response(
        {'code': error.code, 'detail': ERROR_TEXT.get(error.code, 'Not possible.')},
        status=ERROR_STATUS.get(error.code, status.HTTP_409_CONFLICT),
    )


def account(request):
    return request.user if request.user.is_authenticated else None


def prepared(code: str):
    """The room with its overdue deadlines applied and announced (rooms.find_room)."""
    found = rooms.find_room(code, timezone.now())
    broadcast(found)
    return found.room


def joined(room, participant, token, code=status.HTTP_200_OK) -> Response:
    room.refresh_from_db()
    return Response(
        {'room': room_snapshot(room), 'participant_id': participant.pk, 'token': token},
        status=code,
    )


class RoomsView(APIView):
    permission_classes = [permissions.AllowAny]
    throttle_scope = 'rooms'

    def post(self, request):
        serializer = CreateRoomSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        data = serializer.validated_data
        try:
            room, host, token = rooms.create_room(data['config'], data['display_name'], account(request), timezone.now())
        except rooms.RoomError as error:
            return refused(error)
        return joined(room, host, token, status.HTTP_201_CREATED)


class RoomView(APIView):
    permission_classes = [permissions.AllowAny]

    def get(self, request, code):
        try:
            return Response(room_preview(prepared(code)))
        except rooms.RoomError as error:
            return refused(error)


class JoinRoomView(APIView):
    permission_classes = [permissions.AllowAny]
    throttle_scope = 'rooms'

    def post(self, request, code):
        serializer = JoinRoomSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        data = serializer.validated_data
        try:
            prepared(code)
            change, participant, token = rooms.join_room(
                code, data['display_name'], account(request), data.get('token'), timezone.now()
            )
        except rooms.RoomError as error:
            return refused(error)
        broadcast(change, actor=participant.pk)
        return joined(change.room, participant, token)


class LeaveRoomView(APIView):
    permission_classes = [permissions.AllowAny]

    def post(self, request, code):
        serializer = TokenSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        try:
            prepared(code)
            change = rooms.leave_room(code, serializer.validated_data['token'], timezone.now())
        except rooms.RoomError as error:
            return refused(error)
        broadcast(change)
        return Response({'status': change.room.status})


class RemovePlayerView(APIView):
    permission_classes = [permissions.AllowAny]

    def post(self, request, code):
        serializer = RemovePlayerSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        data = serializer.validated_data
        try:
            prepared(code)
            change = rooms.remove_player(code, data['token'], data['participant_id'], timezone.now())
        except rooms.RoomError as error:
            return refused(error)
        broadcast(change)
        return Response({'status': change.room.status})
