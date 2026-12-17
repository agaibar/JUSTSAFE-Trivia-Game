// Quiz rules: turns, answers and the end of the game. Pure: content and randomness
// are passed in, so the same logic can later run on a host or a server.
import { planQuizQuestions } from '@/core/quiz/questionPlan'
import type { Random } from '@/core/random'
import type { Question } from '@/types/question'
import type { Player, QuizAction, QuizConfig, QuizSession } from '@/types/quiz'

export function createQuizSession(
  config: QuizConfig,
  questions: Question[],
  random: Random,
): QuizSession {
  const first = config.firstPlayerIndex ?? 0
  if (!Number.isInteger(first) || first < 0 || first >= config.players.length) {
    throw new Error('The first player must be one of the players.')
  }
  return {
    config,
    questionIdsByPlayer: planQuizQuestions(questions, config, random),
    turnIndex: 0,
    phase: 'question',
    answers: [],
  }
}

export type QuizTurn = {
  player: Player
  // 1-based position of this question within the player's own questions.
  questionNumber: number
  questionId: string
}

// Local turn order: round-robin from the player drawn to go first, in setup order (e.g.
// P3 Q1 → P4 Q1 → P1 Q1 → P2 Q1 → P3 Q2 → …); every player answers the same number.
export function getCurrentTurn(session: QuizSession): QuizTurn {
  const { players, firstPlayerIndex = 0 } = session.config
  const player = players[(session.turnIndex + firstPlayerIndex) % players.length]
  const round = Math.floor(session.turnIndex / players.length)
  return {
    player,
    questionNumber: round + 1,
    questionId: session.questionIdsByPlayer[player.id][round],
  }
}

// The turn after the current one, if any (e.g. for "Next: Luis's turn").
export function getNextTurn(session: QuizSession): QuizTurn | undefined {
  return isLastTurn(session) ? undefined : getCurrentTurn({ ...session, turnIndex: session.turnIndex + 1 })
}

export function getTotalTurns(session: QuizSession): number {
  return session.config.players.length * session.config.questionsPerPlayer
}

export function isLastTurn(session: QuizSession): boolean {
  return session.turnIndex >= getTotalTurns(session) - 1
}

export function getCurrentQuizQuestion(
  session: QuizSession,
  questions: Question[],
): Question | undefined {
  const { questionId } = getCurrentTurn(session)
  return questions.find((q) => q.id === questionId)
}

// The only way to change a session. Actions that do not apply to the current phase
// (e.g. a double tap) are ignored and return the same session.
export function quizTransition(
  session: QuizSession,
  action: QuizAction,
  questions: Question[],
): QuizSession {
  switch (action.type) {
    case 'ANSWER': {
      if (session.phase !== 'question') return session
      const question = getCurrentQuizQuestion(session, questions)
      if (!question || !question.options.some((o) => o.id === action.optionId)) return session
      return {
        ...session,
        phase: 'feedback',
        answers: [
          ...session.answers,
          {
            playerId: getCurrentTurn(session).player.id,
            questionId: question.id,
            categoryId: question.categoryId,
            selectedOptionId: action.optionId,
            isCorrect: question.correctOptionId === action.optionId,
          },
        ],
      }
    }
    case 'TIMEOUT': {
      // An option selected but not confirmed is the answer, exactly as if confirmed.
      if (action.selectedOptionId) {
        const answered = quizTransition(session, { type: 'ANSWER', optionId: action.selectedOptionId }, questions)
        if (answered !== session) return answered
      }
      // Otherwise the question is not answered: no option, not correct; its learning state follows.
      if (session.phase !== 'question') return session
      const question = getCurrentQuizQuestion(session, questions)
      if (!question) return session
      return {
        ...session,
        phase: 'feedback',
        answers: [
          ...session.answers,
          {
            playerId: getCurrentTurn(session).player.id,
            questionId: question.id,
            categoryId: question.categoryId,
            selectedOptionId: null,
            isCorrect: false,
            timedOut: true,
          },
        ],
      }
    }
    case 'CONTINUE': {
      if (session.phase !== 'feedback') return session
      if (isLastTurn(session)) return { ...session, phase: 'completed' }
      return { ...session, phase: 'question', turnIndex: session.turnIndex + 1 }
    }
  }
}
