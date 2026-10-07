// Spoken text is generated from the existing question content: no audio or extra
// fields in the content model. Kept independent from game modes and the Kit.
// Only educational content is narrated; controls are left to semantics and screen readers.
import type { AnswerRecord } from '@/types/game'
import type { Category, Question } from '@/types/question'
import type { ResilienceElement } from '@/types/resilienceKit'

// Letters follow display order, as on the question screen.
const LETTERS = ['A', 'B', 'C', 'D']

// Everything needed to answer without seeing the screen.
export function questionSpeech(question: Question, number: number, total: number): string[] {
  return [
    `Question ${number} of ${total}.`,
    question.prompt,
    ...question.options.map((option, index) => `Option ${LETTERS[index]}: ${option.text}`),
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

function collectedSpeech(collected: number, total: number): string {
  return `Your Resilience Kit: ${collected} of ${total} collected.`
}

type ProgressSpeechInput = {
  title: string
  categories: CategoryProgressInput
  newlyUnlocked: ResilienceElement[]
  // Shown instead of an unlock when nothing new was unlocked.
  encouragement: string
  collected: number
  total: number
}

// What changed as a result of the answer: progress, the new kit element by name (and
// why it matters), kit status. Locked elements are not listed.
export function progressSpeech(input: ProgressSpeechInput): string[] {
  return [
    `${input.title}.`,
    ...categoriesSpeech(input.categories),
    ...(input.newlyUnlocked.length > 0
      ? input.newlyUnlocked.map(
          (e) => `You've unlocked ${e.name} for your Resilience Kit. ${e.whyItMatters}`,
        )
      : [input.encouragement]),
    collectedSpeech(input.collected, input.total),
  ]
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
