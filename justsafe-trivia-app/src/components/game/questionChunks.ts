import { questionSpeech } from '@/accessibility/speechText'
import { QUESTION_TEXT } from '@/components/game/gameText'
import { waitingToAnswerText } from '@/components/trivia/triviaText'
import type { Question } from '@/types/question'

// What Listen reads on an open question (AnswerChoices; on phones and tablets the same
// Listen sits on the question card, 2026-11-24): who plays, if said, then the question,
// its options and the instruction.
export function answerChoicesSpeech(
  question: Question,
  questionNumber: number,
  totalQuestions: number | undefined,
  intro: string | undefined,
): string[] {
  return [...(intro ? [intro] : []), ...questionSpeech(question, questionNumber, totalQuestions, QUESTION_TEXT.instruction)]
}

// What Listen reads while another player answers (several devices): the question, then who
// is answering.
export function watchedSpeech(question: Question, questionNumber: number, waitingFor: string): string[] {
  return [...questionSpeech(question, questionNumber, undefined), waitingToAnswerText(waitingFor)]
}
