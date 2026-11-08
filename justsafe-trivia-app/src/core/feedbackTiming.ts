// How long the learning state after an answer stays before the game goes on by itself
// (Single Player and One device; several devices use the server's own value, see
// backend/play/rooms.py FEEDBACK_SECONDS). A design starting point (PO, 2026-11-08): one
// value to adjust after testing with players.
export const FEEDBACK_AUTO_ADVANCE_SECONDS = 15
