// Rough duration of a Quiz, for the live set-up summary. Values are starting points
// to calibrate in the pilots.

// Answering plus the learning state, per question.
const SECONDS_PER_QUESTION = { min: 50, max: 80 }
// Automatic reading of the question and of the learning content.
const EXTRA_SECONDS_WITH_READING = { min: 30, max: 40 }

export type DurationEstimate = { min: number; max: number }

// Minutes, rounded to 5 and never below 5.
export function estimateQuizMinutes(totalQuestions: number, autoRead: boolean): DurationEstimate {
  const extra = autoRead ? EXTRA_SECONDS_WITH_READING : { min: 0, max: 0 }
  const toMinutes = (seconds: number) => Math.max(5, Math.round((totalQuestions * seconds) / 60 / 5) * 5)
  return {
    min: toMinutes(SECONDS_PER_QUESTION.min + extra.min),
    max: toMinutes(SECONDS_PER_QUESTION.max + extra.max),
  }
}
