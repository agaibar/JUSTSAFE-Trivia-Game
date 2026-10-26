// Trivia rules: roll, choose, answer, and the end of the game. Pure: content and
// randomness are passed in, so the same logic can later run on a host or a server.
import { checkQuizAvailability } from '@/core/quiz/questionPlan'
import type { Random } from '@/core/random'
import { dieFaces, rollDie } from '@/core/trivia/die'
import { drawTriviaQuestion } from '@/core/trivia/questionDraw'
import { isKitComplete } from '@/core/trivia/triviaProgress'
import type { CategoryId, Question } from '@/types/question'
import type { Player } from '@/types/quiz'
import type { TriviaAction, TriviaConfig, TriviaSession } from '@/types/trivia'

// The Kit can only be completed if every category has at least one question for the
// chosen difficulty (questions repeat when needed, as in the Quiz).
export function checkTriviaAvailability(questions: Question[], config: TriviaConfig) {
  return checkQuizAvailability(questions, config)
}

export function createTriviaSession(config: TriviaConfig, questions: Question[]): TriviaSession {
  if (!checkTriviaAvailability(questions, config).ok) {
    throw new Error('There are no questions for this Trivia configuration.')
  }
  return { config, turnIndex: 0, phase: 'roll', answers: [] }
}

// Local turn order: round-robin, one question per turn.
export function getCurrentPlayer(session: TriviaSession): Player {
  const { players } = session.config
  return players[session.turnIndex % players.length]
}

export function getCurrentTriviaQuestion(session: TriviaSession, questions: Question[]): Question | undefined {
  const id = session.turn?.questionId
  return id === undefined ? undefined : questions.find((q) => q.id === id)
}

// The category is known: draw its question for the current player.
function toQuestion(
  session: TriviaSession,
  categoryId: CategoryId,
  questions: Question[],
  random: Random,
): TriviaSession {
  const playerId = getCurrentPlayer(session).id
  const asked = session.answers.filter((a) => a.playerId === playerId).map((a) => a.questionId)
  const questionId = drawTriviaQuestion(questions, session.config, categoryId, asked, random)
  if (questionId === undefined || !session.turn) return session
  return { ...session, phase: 'question', turn: { ...session.turn, categoryId, questionId } }
}

// The only way to change a session. Actions that do not apply to the current phase
// (e.g. a double tap) are ignored and return the same session.
export function triviaTransition(
  session: TriviaSession,
  action: TriviaAction,
  questions: Question[],
  random: Random,
): TriviaSession {
  switch (action.type) {
    case 'ROLL': {
      if (session.phase !== 'roll') return session
      const roll = rollDie(dieFaces(session.config.categoryIds), random)
      return { ...session, phase: 'rolled', turn: { roll } }
    }
    case 'CHOOSE_CATEGORY': {
      // Normal: any category, including one whose piece is already complete.
      if (session.phase !== 'choose' || !session.config.categoryIds.includes(action.categoryId)) return session
      return toQuestion(session, action.categoryId, questions, random)
    }
    case 'ANSWER': {
      if (session.phase !== 'question') return session
      const question = getCurrentTriviaQuestion(session, questions)
      if (!question || !question.options.some((o) => o.id === action.optionId)) return session
      return {
        ...session,
        phase: 'feedback',
        answers: [
          ...session.answers,
          {
            playerId: getCurrentPlayer(session).id,
            questionId: question.id,
            categoryId: question.categoryId,
            selectedOptionId: action.optionId,
            isCorrect: question.correctOptionId === action.optionId,
          },
        ],
      }
    }
    case 'CONTINUE': {
      // From the die result: a category face goes to its question, "choose" to the choice.
      if (session.phase === 'rolled' && session.turn) {
        const { roll } = session.turn
        return roll.kind === 'category'
          ? toQuestion(session, roll.categoryId, questions, random)
          : { ...session, phase: 'choose' }
      }
      if (session.phase !== 'feedback') return session
      // The game ends when the player who just answered has completed their Kit.
      if (isKitComplete(session, getCurrentPlayer(session).id)) return { ...session, phase: 'completed' }
      return { ...session, phase: 'roll', turn: undefined, turnIndex: session.turnIndex + 1 }
    }
  }
}
