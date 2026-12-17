// The wording of a question and its learning state, shared by both games (Trivia and the
// Quiz) and every mode, in one place (interface text: see src/i18n/).

export const QUESTION_TEXT = {
  // Says that choosing is not answering: only Confirm answers.
  instruction: 'Choose one answer, then press Confirm answer.',
  confirm: 'Confirm answer',
  chooseFirst: 'Choose an answer first',
  selected: 'Selected',
} as const

export const LEARNING_TEXT = {
  correct: 'Correct!',
  notQuite: 'Not quite.',
  // The resilience connection's heading: with a Kit (Trivia), or without (the Quiz).
  buildingResilience: 'Building resilience',
  inPractice: 'In practice',
  yourAnswer: 'Your answer',
  correctAnswer: 'Correct answer',
  remember: 'Remember',
  why: 'Why',
  // The full explanation, in a dialog over the game opened under the key message
  // (2026-11-23).
  readMore: 'Read more',
  // The explanation panel's name for screen readers (its top bar shows the category).
  explanationTitle: 'Explanation',
  // Where the explanation comes from (Read more, 2026-11-30).
  source: 'Source',
  opensInNewTab: '(opens in a new tab)',
  // Closes Read more: back to the short explanation (Remember) on the result (2026-12-17).
  readLess: 'Read less',
  nextQuestion: 'Next question',
  seeResults: 'See results',
} as const

export const GAME_MODE_TEXT = {
  legend: 'Game mode',
  trivia: 'Trivia',
  quiz: 'Quiz',
} as const

export const KIT_ELEMENTS_LABEL = 'Resilience Kit elements'
export const collectedText = (collected: number, total: number) => `${collected} of ${total} collected`

// The question's place in the round (the path above it).
export const questionPositionText = (current: number, total?: number) =>
  total === undefined ? `Question ${current}` : `Question ${current} of ${total}`
export const UNLOCKED_LABEL = 'Unlocked'
export const LOCKED_LABEL = 'Locked'
