// Spoken text is generated from the existing question content: no audio or extra
// fields in the content model. Kept independent from game modes and the Kit.
// Only educational content is narrated; controls are left to semantics and screen readers.
import type { AnswerRecord } from '@/types/game'
import type { Category, Question } from '@/types/question'
import type { ResilienceElement } from '@/types/resilienceKit'

// Letters follow display order, as on the question screen.
const LETTERS = ['A', 'B', 'C', 'D']

// Everything needed to answer without seeing the screen. The answering instruction
// (wording owned by the interface) is read on the first question of a round only,
// so it is not repeated before every question. Without a total (Trivia: the game lasts
// until the Kit is complete) only the number is read.
export function questionSpeech(
  question: Question,
  number: number,
  total: number | undefined,
  instruction?: string,
): string[] {
  return [
    total === undefined ? `Question ${number}.` : `Question ${number} of ${total}.`,
    question.prompt,
    ...question.options.map((option, index) => `Option ${LETTERS[index]}: ${option.text}`),
    ...(number === 1 && instruction ? [instruction] : []),
  ]
}

function optionSpeech(question: Question, optionId: string): string {
  const index = question.options.findIndex((o) => o.id === optionId)
  return index < 0 ? '' : `Option ${LETTERS[index]}: ${question.options[index].text}`
}

// The learning content of the feedback: the key message, then the explanation.
export function rememberSpeech(question: Question): string[] {
  return [`Remember: ${question.feedback.takeaway}`, `Why: ${question.feedback.explanation}`]
}

type CategoryProgressInput = { category: Category; progress: number }[]

function categoriesSpeech(categories: CategoryProgressInput): string[] {
  return categories.map(
    ({ category, progress }) =>
      `${category.resilienceArea}, ${category.name}: ${Math.round(progress)} percent.`,
  )
}

type ResultSpeechInput = {
  label: string
  title: string
  categories: CategoryProgressInput
  collectedElements: ResilienceElement[]
  total: number
  // Read instead of the element names when nothing was collected.
  encouragement: string
}

// End of round: what the player achieved. Collected elements by name; locked ones
// and the screen's controls are not read.
export function resultSpeech(input: ResultSpeechInput): string[] {
  const names = input.collectedElements.map((e) => e.name)
  return [
    `${input.label}.`,
    `${input.title}.`,
    ...categoriesSpeech(input.categories),
    `${input.collectedElements.length} of ${input.total} collected.`,
    names.length > 0 ? `Collected: ${names.join(', ')}.` : input.encouragement,
  ]
}

// The feedback for automatic reading: the verdict, the correct answer (never a
// repetition of the player's choice), then the learning content. The verdict wording
// comes from the interface, which owns it, as does the heading of the resilience
// connection ("Building resilience" in games with a Kit, "In practice" in the Quiz).
export function feedbackSpeech(
  question: Question,
  answer: AnswerRecord,
  verdict: string,
  connectionHeading = 'Building resilience',
): string[] {
  const correct = optionSpeech(question, question.correctOptionId)
  return [
    verdict,
    // After a correct answer the player has just chosen it: no need to repeat it.
    ...(answer.isCorrect ? [] : [`The correct answer is ${correct}`]),
    ...rememberSpeech(question),
    `${connectionHeading}: ${question.feedback.resilienceConnection}`,
  ]
}

// The learning state after "Confirm answer", most important first (PO, 2026-11-08): the
// verdict, then what the answer did in the game (the Kit reward lines, when it earned one;
// games without a Kit pass nothing), then what to learn. If the game goes on before the
// end, the explanation can still be reviewed in Questions and answers.
export function learningSpeech(
  question: Question,
  answer: AnswerRecord,
  verdict: string,
  reward: string[] = [],
  connectionHeading?: string,
): string[] {
  const [said, ...learning] = feedbackSpeech(question, answer, verdict, connectionHeading)
  return [said, ...reward, ...learning]
}
