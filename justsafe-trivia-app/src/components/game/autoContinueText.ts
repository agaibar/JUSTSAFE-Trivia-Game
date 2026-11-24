// The automatic continue of an answer's learning state, as the screen shows it.
export type AutoContinue = {
  // Whole seconds before the game goes on by itself.
  secondsLeft: number
  // The reading time before the countdown (this device only): nothing counts yet.
  inGrace?: boolean
  // Counting starts once the learning state has been read aloud (this device only).
  waitingForReading?: boolean
  // Stops it for this learning state ("Stay on this screen"). Absent where this device
  // cannot (another player's turn in a room).
  onStay?: () => void
}

export const STAY_LABEL = 'Stay on this screen'
export const AFTER_READING_TEXT = 'Continues automatically after the reading'
// The reading time before the countdown starts: no number, so it never looks like a
// stopped timer. Two short lines in the note.
export const GRACE_TITLE = 'Reading time'
export const GRACE_DETAIL = 'then continues by itself'
// Seen beside the hourglass, which says it is automatic: one line beside Next in the
// learning state's two columns (2026-11-20). Heard in full (continueAnnouncement).
export const continuesInText = (seconds: number) =>
  `Continues in ${seconds} ${seconds === 1 ? 'second' : 'seconds'}`
// Heard at the start and at 5 seconds, never every second.
export const continueAnnouncement = (seconds: number, first: boolean) =>
  first ? `The game continues automatically in ${seconds} seconds.` : `Continuing in ${seconds} seconds.`
