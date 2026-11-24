// The automatic continue after an answer is switched off for the MVP (PO, 2026-11-20):
// the learning state stays calm, without a countdown, until the player goes on. Everything
// below is kept for when it is switched back on (Single Player and One device; the
// Accessibility setting appears again with it).
export const FEEDBACK_AUTO_ADVANCE_ENABLED = false

// How long the learning state after an answer stays before the game goes on by itself
// (Single Player and One device; several devices use the server's own value, see
// backend/play/rooms.py FEEDBACK_SECONDS). A design starting point (PO, 2026-11-08): one
// value to adjust after testing with players.
export const FEEDBACK_AUTO_ADVANCE_SECONDS = 15

// Before that countdown starts: a moment to read the beginning of the learning state, with
// nothing counting yet (2026-11-20). Next and "Stay on this screen" work during it.
export const FEEDBACK_GRACE_SECONDS = 5
