import { calculateCategoryProgress, findNewlyUnlocked } from '@/core/resilienceKit'
import type {
  AnswerRecord,
  GameAction,
  GameSession,
  SessionConfig,
  SessionContent,
} from '@/types/game'
import type { Question } from '@/types/question'

export function evaluateAnswer(question: Question, optionId: string): boolean {
  return question.correctOptionId === optionId
}

// Questions in the selected categories, in the given order, up to `questionCount`.
export function selectSessionQuestions(questions: Question[], config: SessionConfig): string[] {
  return questions
    .filter((q) => config.categoryIds.includes(q.categoryId))
    .slice(0, Math.max(0, config.questionCount))
    .map((q) => q.id)
}

export function createSession(config: SessionConfig, questionIds: string[]): GameSession {
  if (questionIds.length === 0) {
    throw new Error('Cannot create a game session without questions.')
  }
  return {
    config,
    questionIds,
    currentIndex: 0,
    phase: 'question',
    answers: [],
    unlockedElementIds: [],
    lastNewlyUnlockedIds: [],
  }
}

// The only way to change a session. Actions that do not apply to the current
// phase (e.g. a double tap on an answer) are ignored and return the same session.
export function transition(
  session: GameSession,
  action: GameAction,
  content: SessionContent,
): GameSession {
  switch (action.type) {
    case 'ANSWER':
      return answer(session, action.optionId, content)
    case 'CONTINUE':
      return advance(session)
    case 'RESTART':
      return createSession(session.config, session.questionIds)
  }
}

function answer(session: GameSession, optionId: string, content: SessionContent): GameSession {
  if (session.phase !== 'question') return session

  const question = getCurrentQuestion(session, content)
  if (!question || !question.options.some((o) => o.id === optionId)) return session

  const record: AnswerRecord = {
    questionId: question.id,
    selectedOptionId: optionId,
    isCorrect: evaluateAnswer(question, optionId),
  }
  const answered: GameSession = { ...session, answers: [...session.answers, record] }

  // Incorrect answers give feedback but never unlock elements.
  const newlyUnlocked = record.isCorrect
    ? findNewlyUnlocked(
        content.elements,
        question.categoryId,
        calculateCategoryProgress(answered, content.questions, question.categoryId),
        session.unlockedElementIds,
      )
    : []

  return {
    ...answered,
    phase: 'feedback',
    unlockedElementIds: [...session.unlockedElementIds, ...newlyUnlocked],
    lastNewlyUnlockedIds: newlyUnlocked,
  }
}

function advance(session: GameSession): GameSession {
  switch (session.phase) {
    case 'feedback':
      return { ...session, phase: 'progress' }
    case 'progress':
      if (isLastQuestion(session)) return { ...session, phase: 'completed' }
      return {
        ...session,
        phase: 'question',
        currentIndex: session.currentIndex + 1,
        lastNewlyUnlockedIds: [],
      }
    default:
      return session
  }
}

export function getCurrentQuestion(
  session: GameSession,
  content: SessionContent,
): Question | undefined {
  const id = session.questionIds[session.currentIndex]
  return content.questions.find((q) => q.id === id)
}

export function getLastAnswer(session: GameSession): AnswerRecord | undefined {
  return session.answers.at(-1)
}

export function isLastQuestion(session: GameSession): boolean {
  return session.currentIndex >= session.questionIds.length - 1
}
