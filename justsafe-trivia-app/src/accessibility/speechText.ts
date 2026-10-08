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
// so it is not repeated before every question.
export function questionSpeech(
  question: Question,
  number: number,
  total: number,
  instruction?: string,
): string[] {
  return [
    `Question ${number} of ${total}.`,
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
// comes from the interface, which owns it.
export function feedbackSpeech(question: Question, answer: AnswerRecord, verdict: string): string[] {
  const correct = optionSpeech(question, question.correctOptionId)
  return [
    verdict,
    answer.isCorrect ? `The answer is ${correct}` : `The correct answer is ${correct}`,
    ...rememberSpeech(question),
    `Building resilience: ${question.feedback.resilienceConnection}`,
  ]
}

export type KitUpdate = {
  newlyUnlocked: ResilienceElement[]
  collected: number
  total: number
}

// What the answer changed in the Resilience Kit: a new element by name (and why it
// matters), then the kit status. Nothing when the kit did not change, so an unchanged
// status is not repeated after every answer. Locked elements are not listed.
export function kitUpdateSpeech(kit: KitUpdate): string[] {
  if (kit.newlyUnlocked.length === 0) return []
  return [
    ...kit.newlyUnlocked.map((e) => `New for your kit: ${e.name}. ${e.whyItMatters}`),
    `Your Resilience Kit: ${kit.collected} of ${kit.total} collected.`,
  ]
}

// The learning state after "Confirm answer", in screen order: feedback, then the kit.
export function learningSpeech(
  question: Question,
  answer: AnswerRecord,
  verdict: string,
  kit: KitUpdate,
): string[] {
  return [...feedbackSpeech(question, answer, verdict), ...kitUpdateSpeech(kit)]
}
