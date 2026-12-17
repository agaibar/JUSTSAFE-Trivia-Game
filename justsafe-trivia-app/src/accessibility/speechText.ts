// Spoken text is generated from the existing question content: no audio or extra
// fields in the content model. Kept independent from game modes and the Kit.
// Only educational content is narrated; controls are left to semantics and screen readers.
import { whyText } from '@/services/feedbackText'
import type { AnswerRecord } from '@/types/game'
import { OPTION_LETTERS, type Category, type Question } from '@/types/question'
import type { ResilienceElement } from '@/types/resilienceKit'

// The spoken wording (interface text: see src/i18n/); the content itself comes from the
// question bank.
const SPOKEN = {
  question: (number: number, total: number | undefined) =>
    total === undefined ? `Question ${number}.` : `Question ${number} of ${total}.`,
  option: (letter: string, text: string) => `Option ${letter}: ${text}`,
  remember: (takeaway: string) => `Remember: ${takeaway}`,
  why: (explanation: string) => `Why: ${explanation}`,
  categoryProgress: (area: string, name: string, percent: number) => `${area}, ${name}: ${percent} percent.`,
  collectedCount: (collected: number, total: number) => `${collected} of ${total} collected.`,
  collected: (names: string[]) => `Collected: ${names.join(', ')}.`,
  correctAnswer: (option: string) => `The correct answer is ${option}`,
  heading: (heading: string, text: string) => `${heading}: ${text}`,
  buildingResilience: 'Building resilience',
}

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
    SPOKEN.question(number, total),
    question.prompt,
    ...question.options.map((option, index) => SPOKEN.option(OPTION_LETTERS[index], option.text)),
    ...(number === 1 && instruction ? [instruction] : []),
  ]
}

function optionSpeech(question: Question, optionId: string): string {
  const index = question.options.findIndex((o) => o.id === optionId)
  return index < 0 ? '' : SPOKEN.option(OPTION_LETTERS[index], question.options[index].text)
}

// The learning content of the feedback: the key message, then why — as in Read more, the
// explanation without the key message's own sentence, so nothing is read twice; no "Why"
// when the explanation is only that sentence.
export function rememberSpeech(question: Question): string[] {
  const why = whyText(question.feedback)
  return why ? [SPOKEN.remember(question.feedback.takeaway), SPOKEN.why(why)] : [SPOKEN.remember(question.feedback.takeaway)]
}

// How it builds resilience (in practice, in the Quiz): only when the question has it.
function connectionSpeech(question: Question, connectionHeading: string): string[] {
  const connection = question.feedback.resilienceConnection
  return connection ? [SPOKEN.heading(connectionHeading, connection)] : []
}

// The full explanation (the learning state's "Read more"): the key message, why, and how
// it builds resilience (in practice, in the Quiz).
export function explanationSpeech(question: Question, connectionHeading = SPOKEN.buildingResilience): string[] {
  return [...rememberSpeech(question), ...connectionSpeech(question, connectionHeading)]
}

type CategoryProgressInput = { category: Category; progress: number }[]

function categoriesSpeech(categories: CategoryProgressInput): string[] {
  return categories.map(
    ({ category, progress }) => SPOKEN.categoryProgress(category.resilienceArea, category.name, Math.round(progress)),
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
    SPOKEN.collectedCount(input.collectedElements.length, input.total),
    names.length > 0 ? SPOKEN.collected(names) : input.encouragement,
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
  connectionHeading = SPOKEN.buildingResilience,
): string[] {
  const correct = optionSpeech(question, question.correctOptionId)
  return [
    verdict,
    // After a correct answer the player has just chosen it: no need to repeat it.
    ...(answer.isCorrect ? [] : [SPOKEN.correctAnswer(correct)]),
    ...rememberSpeech(question),
    ...connectionSpeech(question, connectionHeading),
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

// What the speech engine is given in place of a few written forms it reads badly
// (2026-12-15): "CO2" / "CO₂" is said letter by letter, "C O 2" (engines say "cotwo").
// Only the spoken text changes, never what is shown. Deliberately narrow: a general
// pronunciation layer for chemistry or acronyms is out of scope.
export function speakable(text: string): string {
  return text.replace(/\bCO(?:2|₂)(?![\w₂])/g, 'C O 2')
}
