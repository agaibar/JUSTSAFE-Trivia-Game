// All Trivia wording in one place: whole sentences built from templates, so a future
// translation can reorder them without touching components.
import { nextTurnLabel, progressText } from '@/components/quiz/quizText'
import type { QuizAvailability } from '@/core/quiz/questionPlan'
import type { TriviaPiece, TriviaReward } from '@/core/trivia/triviaProgress'
import type { QuizDifficulty } from '@/types/quiz'

const DIFFICULTY_SUMMARY: Record<QuizDifficulty, string> = {
  basic: 'Basic',
  challenge: 'Challenge',
  both: 'Basic + Challenge',
}

// The set-up's Game mode cards: one sentence for the choice (2026-11-20). The full
// description and the turn rule are said on the pre-game screen, just before playing.
export const TRIVIA_SETUP_DESCRIPTION = 'Roll the die and build your Resilience Kit.'
export const TRIVIA_SETUP_DESCRIPTION_ONE_DEVICE = 'Take turns. The first to complete their Kit wins.'
// Create room (no pre-game screen there): the whole turn rule, said before the room is
// created, in as few words as keep it whole (2026-11-20).
export const TRIVIA_DESCRIPTION_ONE_DEVICE =
  'Take turns rolling the die. A correct answer rolls again; a wrong one passes the turn. The first to complete their Resilience Kit wins.'

type SummaryInput = { players: number; difficulty: QuizDifficulty; totalCategories: number; partsPerPiece: number }

// One player:  "Trivia · Basic · All 4 categories" / "Complete your Resilience Kit: 2 correct answers in each category"
// Multiplayer: "Trivia · 3 players · Basic · All 4 categories" / "Each player builds their own Resilience Kit: …"
// No duration: a Trivia game lasts until a Kit is complete.
export function triviaSummaryLines(input: SummaryInput): { main: string; detail: string } {
  const several = input.players > 1
  return {
    main: [
      'Trivia',
      ...(several ? [`${input.players} players`] : []),
      DIFFICULTY_SUMMARY[input.difficulty],
      `All ${input.totalCategories} categories`,
    ].join(' · '),
    detail: several
      ? `Each player builds their own Resilience Kit: ${input.partsPerPiece} correct answers in each category`
      : `Complete your Resilience Kit: ${input.partsPerPiece} correct answers in each category`,
  }
}

// Trivia always plays every category, so only the difficulty can be changed.
export function triviaAvailabilityMessage(availability: QuizAvailability): string | null {
  if (availability.ok) return null
  return 'There are no questions for one of the categories at this difficulty. Choose another difficulty.'
}

// --- Die ---

// A game screen, not an explanation: before the roll the heading says whose turn it is
// (One device: "Ana's turn", from turnLabel) and the button says "Roll".
export const YOUR_TURN_TITLE = 'Your turn'
// One device: shown and said before the roll when a correct answer kept the turn.
export const ROLL_AGAIN_ANNOUNCEMENT = 'Correct! Roll again.'
export const ROLL_BUTTON = 'Roll'
// While the die spins (the result is not shown or read until it stops).
export const ROLLING_TITLE = 'Rolling…'
export const CONTINUE_BUTTON = 'Continue'
export const CHOOSE_FACE_LABEL = 'Choose'

// The die result: a small "You rolled" over the category in large type, or the
// instruction to choose one. Said once, in one heading (screen readers hear "You rolled:
// Climate Justice").
export const ROLLED_LABEL = 'You rolled'
export const rolledHeading = (categoryName: string | null) => categoryName ?? CHOOSE_FACE_LABEL
// `by`: the player who rolled, when it is seen on another device.
export const rolledSpeech = (categoryName: string | null, by?: string) =>
  categoryName ? `${by ? rolledByLabel(by) : ROLLED_LABEL}: ${categoryName}.` : rolledChooseSpeech(by)

// --- Choose a category ---

export const CHOOSE_TITLE = 'Choose a category'
export const CHOOSE_BUTTON = 'Confirm category'
export const CHOOSE_MISSING = 'Choose a category first.'

// The progress of one Kit piece, e.g. "1 of 2 parts" or "Complete".
export function pieceProgressText({ parts, partsPerPiece, state }: TriviaPiece): string {
  return state === 'complete' ? 'Complete' : `${parts} of ${partsPerPiece} parts`
}

// Choose, read aloud: the roll once ("You rolled: Choose a category."), then what is still
// missing in the categories not complete yet, as words ("Pieces remaining: Climate
// Science: one. Disinformation: two."), instead of "0 of 2 parts" per tile; a complete
// category is not said at all. The tiles still show "0/2", "1 of 2 parts" and "Complete".
export const rolledChooseSpeech = (by?: string) => `${by ? rolledByLabel(by) : ROLLED_LABEL}: ${CHOOSE_TITLE}.`
export const PIECES_REMAINING_LABEL = 'Pieces remaining:'
const COUNT_WORDS = ['zero', 'one', 'two', 'three', 'four', 'five', 'six']
export const countWord = (n: number) => COUNT_WORDS[n] ?? String(n)
export const piecesRemainingChunks = (options: { name: string; piece: TriviaPiece }[]) => [
  PIECES_REMAINING_LABEL,
  ...options.flatMap(({ name, piece }) => {
    const remaining = piece.partsPerPiece - piece.parts
    return remaining > 0 ? [`${name}: ${countWord(remaining)}.`] : []
  }),
]

// --- Resilience Kit row (always visible during the game) ---

export const KIT_ROW_LABEL = 'Your Resilience Kit'
// One device: the row shows the active player's Kit, e.g. "Ana's Resilience Kit".
export const playerKitLabel = (name: string) => `${name}'s Resilience Kit`
export const PLAYING_NOW = 'Playing now'
export const TURN_TRACKER_LABEL = 'Players'
// A player's Kit progress as one figure, e.g. "3 of 8 Kit parts" (One device result).
export const kitPartsText = (parts: number, total: number) => `${parts} of ${total} Kit parts`

// Compact visible progress: "0/2", "1/2"; a complete piece shows "Complete" where it
// fits and a tick otherwise (its accessible name always says "Complete").
export const shortPieceProgress = ({ parts, partsPerPiece }: TriviaPiece) => `${parts}/${partsPerPiece}`

// Accessible name of a Kit piece, e.g. "Climate Justice: 1 of 2 parts".
export const kitPieceLabel = (name: string, piece: TriviaPiece) => `${name}: ${pieceProgressText(piece)}`

// --- Question ---

export const NEXT_TURN_BUTTON = 'Next turn'
export const QUESTION_CATEGORY_LABEL = 'Category'
// The reward that flies to the Kit (decorative; the learning state says it in words).
export const REWARD_FLIGHT_PART = '+1 part'
export const REWARD_FLIGHT_COMPLETE = 'Piece complete!'
// The final question answered right: the Kit's own centre piece.
export const REWARD_FLIGHT_KIT_NAME = 'Resilience Kit'
export const REWARD_FLIGHT_KIT = 'Final Kit piece!'
// One device, after a correct answer: the same player keeps the turn. (After a wrong
// answer the button says whose turn is next: nextTurnLabel in quizText.)
export const ROLL_AGAIN_BUTTON = 'Roll again'
// The same player, with the four pieces: the next screen is the final question.
export const GO_TO_FINAL_BUTTON = 'Go to final question'

// The button after an answer. One player always goes on ("Next turn"). On one device the
// turn rule decides: a correct answer keeps the turn ("Roll again"), a wrong one passes it
// ("Next: Luis's turn"). Undefined when the answer ends the game (the button then says
// "See results").
export function nextActionLabel(input: {
  multiplayer: boolean
  next: { name: string; samePlayer: boolean } | undefined
  // The same player goes on to their final question (the four pieces are in).
  toFinal?: boolean
}): string | undefined {
  if (!input.next) return undefined
  if (input.toFinal) return GO_TO_FINAL_BUTTON
  if (!input.multiplayer) return NEXT_TURN_BUTTON
  return input.next.samePlayer ? ROLL_AGAIN_BUTTON : nextTurnLabel(input.next.name)
}

// The reward in the learning state (shown and read after the feedback), or nothing
// after a wrong answer. A piece that was already complete is framed positively. The fourth
// piece announces the final question; a missed final question keeps the four pieces.
export function triviaRewardLines(
  reward: TriviaReward,
  category: { name: string; resilienceArea: string },
): { title: string; detail: string; complete: boolean } | undefined {
  const { name, resilienceArea: area } = category
  switch (reward.kind) {
    case 'none':
      return undefined
    case 'final':
      return reward.correct
        ? { title: FINAL_RIGHT_TITLE, detail: FINAL_RIGHT_DETAIL, complete: true }
        : { title: FINAL_MISSED_TITLE, detail: FINAL_MISSED_DETAIL, complete: false }
    case 'already-complete':
      return {
        title: `Your ${name} Kit piece is already complete`,
        detail: 'This question still helps you learn.',
        complete: false,
      }
    case 'part':
      if (!reward.pieceCompleted) {
        // Concise (2026-11-23): about a line shorter in the learning state's column.
        return {
          title: `${name} part earned!`,
          detail: `${pieceProgressText(reward.piece)} · builds your ${area}.`,
          complete: false,
        }
      }
      // The fourth piece (2026-11-23): one short line, so the final question's button stays
      // in view; the Kit's own animation celebrates it.
      if (reward.kitCompleted) {
        return { title: ALL_PIECES_TITLE, detail: `${name} complete · final question next.`, complete: true }
      }
      return { title: `${name} Kit piece complete!`, detail: `It builds your ${area}.`, complete: true }
  }
}

// --- The final question (the four Kit pieces are in) ---

export const ALL_PIECES_TITLE = 'All four Kit pieces!'
export const FINAL_QUESTION_LABEL = 'Final question'
// The final die, before the roll: the final challenge (its faces hide the category until
// it lands), then what it is for.
export const FINAL_ROLL_TITLE = FINAL_QUESTION_LABEL
export const FINAL_ROLL_HINT = 'You have all four pieces. Roll for one last question and answer it correctly to complete your Kit.'
export const finalRollWaitingHint = (name: string) =>
  `${name} has all four pieces and rolls for one last question. A correct answer completes ${name}'s Kit.`
export const finalRolledText = (category: string) => `${FINAL_QUESTION_LABEL}: ${category}`
// Under a Kit with the four pieces (a word, not only the gold core).
export const FINAL_PENDING_STATUS = 'Final question to answer'
export const FINAL_RIGHT_TITLE = 'Final question answered!'
export const FINAL_RIGHT_DETAIL = 'Your Resilience Kit is complete.'
export const FINAL_MISSED_TITLE = 'Your four pieces stay in your Kit'
export const FINAL_MISSED_DETAIL = "Keep going: on your next turn, you'll get another final question."
// Results: four pieces, but the final question was not answered right before the end.
export const FINAL_NOT_ANSWERED = 'final question not answered'

// --- End of the game: the celebration over the last learning state ---

export const GAME_COMPLETE_LABEL = 'Game complete'
export const CELEBRATION_TITLE = 'Resilience Kit complete!'
export const SEE_RESULTS_BUTTON = 'See results'
// Closes the celebration: the button says where it goes (the final question's explanation).
export const CELEBRATION_OK_BUTTON = 'Back to the explanation'

// One player: the congratulation. One device: who completed the Kit first, then the
// congratulation to them. Never a rank.
export function celebrationLines(input: { firstName?: string; pieces: number }): string[] {
  const allPieces = `All ${input.pieces} pieces are complete.`
  return input.firstName
    ? [`${input.firstName} completed the Resilience Kit first!`, `Congratulations, ${input.firstName}! ${allPieces}`]
    : [`Congratulations! ${allPieces}`]
}

// Read in screen order: the game is over, who completed the Kit, what to do next.
export const celebrationSpeech = (input: { firstName?: string; pieces: number }) => [
  `${GAME_COMPLETE_LABEL}.`,
  CELEBRATION_TITLE,
  ...celebrationLines(input),
  `Choose ${SEE_RESULTS_BUTTON} to see how you did, or ${CELEBRATION_OK_BUTTON} to read the last question's explanation again.`,
]

// --- Result ---

export const RESULT_LABEL = 'Trivia complete'
export const RESULT_TITLE = 'Congratulations!'
export const RESULT_KIT_COMPLETE = 'Your Resilience Kit is complete.'
export const PLAY_AGAIN_BUTTON = 'Play again'
export const BACK_TO_START_BUTTON = 'Back to start'

export const resultSummary = (pieces: number, questions: number) =>
  `You completed all ${pieces} pieces in ${questions} ${questions === 1 ? 'question' : 'questions'}.`

type ResultSpeechInput = { questions: number; pieces: { name: string }[] }

// Read in screen order: the congratulation, the summary, then each piece (all complete).
// The question details are closed at first, so they are not read.
export function triviaResultSpeech({ questions, pieces }: ResultSpeechInput): string[] {
  return [
    RESULT_TITLE,
    RESULT_KIT_COMPLETE,
    resultSummary(pieces.length, questions),
    ...pieces.map((p) => `${p.name}. Complete.`),
  ]
}

// --- One device result: who completed the Kit first, then every player's Kit ---

// A shared, positive ending: the first Kit is celebrated, nobody is ranked.
export const firstToCompleteText = (name: string) => `${name} was the first to complete the Resilience Kit!`
// Several devices: everyone else left (or was away too long) before a Kit was complete.
export const NOBODY_COMPLETED_TEXT = 'The game ended before anyone completed the Resilience Kit.'
export const GROUP_CONGRATULATIONS = "Congratulations everyone! You've learned a lot!"
// On the card of the player who completed their Kit first (a label, not a rank).
export const FIRST_TO_COMPLETE_LABEL = 'First to complete the Kit'
export const PLAYERS_KITS_TITLE = "Everyone's Resilience Kit"
export const KIT_COMPLETE_STATUS = 'Resilience Kit complete'
// On a player's card, the pieces they completed, e.g. "2 of 4 Kit pieces".
export const kitPiecesText = (completed: number, total: number) =>
  `${completed} of ${total} Kit ${total === 1 ? 'piece' : 'pieces'}`
export const questionsPlayedText = (count: number) => `${count} ${count === 1 ? 'question' : 'questions'} played`

// The group's achievement, e.g. "Together you completed 7 Kit pieces."
export const togetherText = (pieces: number) =>
  `Together you completed ${pieces} Kit ${pieces === 1 ? 'piece' : 'pieces'}.`

// A player whose Kit is not complete (the final question answered right): their parts,
// and with all of them, that the final question was not answered.
export const playerKitText = ({ parts, totalParts }: { parts: number; totalParts: number }) =>
  parts === totalParts ? `${kitPartsText(parts, totalParts)} · ${FINAL_NOT_ANSWERED}` : kitPartsText(parts, totalParts)

type PlayersResultSpeechInput = {
  // Absent when the game ended with nobody left to play (several devices).
  firstName?: string
  players: { name: string; complete: boolean; parts: number; totalParts: number }[]
  // Complete pieces across every player.
  piecesCompleted: number
}

// Read in screen order: the first Kit, the group message and achievement, then each
// player's Kit in setup order (the questions are closed at first, so they are not read).
export function playersResultSpeech({ firstName, players, piecesCompleted }: PlayersResultSpeechInput): string[] {
  return [
    `${RESULT_LABEL}.`,
    firstName ? firstToCompleteText(firstName) : NOBODY_COMPLETED_TEXT,
    GROUP_CONGRATULATIONS,
    togetherText(piecesCompleted),
    ...players.map((p) =>
      p.complete ? `${p.name}: ${KIT_COMPLETE_STATUS}.` : `${p.name}: ${playerKitText(p)}.`,
    ),
  ]
}

// --- Question details: each Kit piece on the result opens its category's questions ---

export const REVIEW_HINT = 'Select a piece to review its questions.'
export const FILTER_LEGEND = 'Show'
export const FILTER_ALL = 'All'
export const FILTER_INCORRECT = 'Incorrect only'
export const NO_INCORRECT = 'No incorrect answers in this category.'
export const NO_QUESTIONS = 'No questions from this category in this game.'
// Announced when the filter changes, e.g. "2 questions shown".
export const questionsShownText = (count: number) => `${count} ${count === 1 ? 'question' : 'questions'} shown`
export const YOUR_ANSWER_LABEL = 'Your answer'
export const CORRECT_ANSWER_LABEL = 'Correct answer'
// The key message of the question, as in the learning state.
export const REMEMBER_LABEL = 'Remember'
// The same verdicts as the learning state: a wrong answer is a learning moment.
export const answerVerdict = (isCorrect: boolean) => (isCorrect ? 'Correct' : 'Not quite')
// e.g. "2 correct of 3 questions".
export const categoryDetailsText = progressText
export const questionLabel = (number: number) => `Question ${number}`

// --- Several devices (Multiplayer, phase C2): the turn of a player on another device ---

// Instead of the controls, on every device but the active player's.
export const waitingForText = (name: string) => `Waiting for ${name}…`
export const waitingToRollText = (name: string) => `Waiting for ${name} to roll…`
export const waitingToChooseText = (name: string) => `Waiting for ${name} to choose a category…`
export const waitingToAnswerText = (name: string) => `Waiting for ${name} to answer…`
export const waitingToContinueText = (name: string) => `Waiting for ${name} to continue…`
// The die result, seen on another device: "Ana rolled: Climate Justice".
export const rolledByLabel = (name: string) => `${name} rolled`
export const answerOfLabel = (name: string) => `${name}'s answer`
// The active player's choice before Confirm, seen on the other devices (never an answer).
export const choiceOfLabel = (name: string) => `${name}'s choice`
// The turn tracker (several devices): a player who cannot act now, in words beside the
// name (never shown by the grey alone).
export const PLAYER_AWAY_TEXT = {
  disconnected: 'Connection lost',
  inactive: 'Away',
  left: 'Left the game',
} as const
// The verdict when the time to answer ran out (a wrong answer).
export const TIMED_OUT_VERDICT = 'You ran out of time.'
export const timedOutVerdict = (name: string) => `${name} ran out of time.`
// In the review, instead of the chosen answer when the time ran out.
export const TIMED_OUT_ANSWER = 'No answer — ran out of time.'

// A complete piece on wider screens (phones show the tick only).
export const PIECE_COMPLETE_SHORT = 'Complete'
// The heading of the Kit's review on the result screen.
export const RESULT_REVIEW_TITLE = 'Your Resilience Kit'
