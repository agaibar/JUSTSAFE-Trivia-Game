// The automatic continue of an answer's learning state, as the screen shows it.
export type AutoContinue = {
  // Whole seconds before the game goes on by itself.
  secondsLeft: number
  // Counting starts once the learning state has been read aloud (this device only).
  waitingForReading?: boolean
  // Stops it for this learning state ("Stay on this screen"). Absent where this device
  // cannot (another player's turn in a room).
  onStay?: () => void
}

export const STAY_LABEL = 'Stay on this screen'
export const AFTER_READING_TEXT = 'Continues automatically after the reading'
export const continuesInText = (seconds: number) =>
  `Continues automatically in ${seconds} ${seconds === 1 ? 'second' : 'seconds'}`
// Heard at the start and at 5 seconds, never every second.
export const continueAnnouncement = (seconds: number, first: boolean) =>
  first ? `The game continues automatically in ${seconds} seconds.` : `Continuing in ${seconds} seconds.`
