// Multiplayer rooms (backend/play/views.py): create, preview, join and leave are REST; the
// room's live flow is the WebSocket (src/multiplayer/roomConnection.ts). Guests need no
// account; a signed-in player's session cookie links the participant to the account.
import { apiGet, apiRequest } from '@/services/apiClient'
import type { RoomConfigInput, RoomMembership, RoomPreview } from '@/types/room'

export const createRoom = (displayName: string, config: RoomConfigInput) =>
  apiRequest<RoomMembership>('POST', '/rooms/', { body: { display_name: displayName, config } })

export const previewRoom = (code: string) => apiGet<RoomPreview>(`/rooms/${encodeURIComponent(code)}/`)

// With this device's token for the room, the server resumes the same participant.
export const joinRoom = (code: string, displayName: string, token?: string) =>
  apiRequest<RoomMembership>('POST', `/rooms/${encodeURIComponent(code)}/join/`, {
    body: { display_name: displayName, ...(token ? { token } : {}) },
  })

export const leaveRoom = (code: string, token: string) =>
  apiRequest<{ status: string }>('POST', `/rooms/${encodeURIComponent(code)}/leave/`, { body: { token } })

// The host removes a player from the lobby (B9): the host's token, and who.
export const removePlayer = (code: string, token: string, participantId: number) =>
  apiRequest<{ status: string }>('POST', `/rooms/${encodeURIComponent(code)}/remove/`, {
    body: { token, participant_id: participantId },
  })
