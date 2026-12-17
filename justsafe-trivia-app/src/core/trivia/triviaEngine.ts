// Trivia rules: roll, choose, answer, and the end of the game. Pure: content and
// randomness are passed in, so the same logic can later run on a host or a server.
import { checkQuizAvailability } from '@/core/quiz/questionPlan'
import type { Random } from '@/core/random'
import { dieFaces, finalDieFaces, rollDie } from '@/core/trivia/die'
import { drawTriviaQuestion } from '@/core/trivia/questionDraw'
import { hasWon, isKitComplete } from '@/core/trivia/triviaProgress'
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
  const first = config.firstPlayerIndex ?? 0
  if (!Number.isInteger(first) || first < 0 || first >= config.players.length) {
    throw new Error('The first player must be one of the players.')
  }
  return { config, turnIndex: 0, playerIndex: first, phase: 'roll', answers: [] }
}

export function getCurrentPlayer(session: TriviaSession): Player {
  return session.config.players[session.playerIndex]
}

// The turn rule: a correct answer keeps the turn (the same player rolls again); a wrong
// answer passes it to the next player, in setup order. Shared with the server's rules
// (shared/rule-scenarios/trivia.json).
export function nextPlayerIndex(current: number, playerCount: number, lastAnswerCorrect: boolean): number {
  return lastAnswerCorrect ? current : (current + 1) % playerCount
}

function playerIndexAfter(session: TriviaSession, lastAnswerCorrect: boolean): number {
  return nextPlayerIndex(session.playerIndex, session.config.players.length, lastAnswerCorrect)
}

// During the learning state: who plays next (the same player after a correct answer,
// the next one after a wrong answer), or undefined when this answer ends the game.
export function getNextPlayer(session: TriviaSession): Player | undefined {
  const last = session.answers.at(-1)
  if (session.phase !== 'feedback' || !last) return undefined
  if (hasWon(session, getCurrentPlayer(session).id)) return undefined
  return session.config.players[playerIndexAfter(session, last.isCorrect)]
}

// While the learning state of an answer is shown: the player whose final question that
// answer got right (their Kit is complete; the game is over and ends on Continue), or
// undefined. The interface celebrates it; the learning state stays available until the
// player goes on to the results.
export function getKitCompletedBy(session: TriviaSession): Player | undefined {
  const last = session.answers.at(-1)
  if (session.phase !== 'feedback' || !last?.final || !last.isCorrect) return undefined
  return getCurrentPlayer(session)
}

export function getCurrentTriviaQuestion(session: TriviaSession, questions: Question[]): Question | undefined {
  const id = session.turn?.questionId
  return id === undefined ? undefined : questions.find((q) => q.id === id)
}

// Every question asked so far in the game, to any player: none comes twice in a game
// until its category runs out (server: trivia_game.asked_in_game).
export function askedInGame(session: TriviaSession): string[] {
  return session.answers.map((a) => a.questionId)
}

// The category is known: draw its question for the current player.
function toQuestion(
  session: TriviaSession,
  categoryId: CategoryId,
  questions: Question[],
  random: Random,
): TriviaSession {
  const questionId = drawTriviaQuestion(questions, session.config, categoryId, askedInGame(session), random)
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
      // With the four pieces: the final die (categories only) for the final question.
      if (isKitComplete(session, getCurrentPlayer(session).id)) {
        const roll = rollDie(finalDieFaces(session.config.categoryIds), random)
        return { ...session, phase: 'rolled', turn: { roll, final: true } }
      }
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
            ...(session.turn?.final && { final: true as const }),
          },
        ],
      }
    }
    case 'TIMEOUT': {
      // An option selected but not confirmed is the answer, exactly as if confirmed.
      if (action.selectedOptionId) {
        const answer = { type: 'ANSWER', optionId: action.selectedOptionId } as const
        const answered = triviaTransition(session, answer, questions, random)
        if (answered !== session) return answered
      }
      // Otherwise only an open question runs out of time: it counts as a wrong answer, then
      // its learning state (the correct answer is shown), like any wrong answer.
      if (session.phase !== 'question' || !session.turn?.questionId || !session.turn.categoryId) return session
      return {
        ...session,
        phase: 'feedback',
        answers: [
          ...session.answers,
          {
            playerId: getCurrentPlayer(session).id,
            questionId: session.turn.questionId,
            categoryId: session.turn.categoryId,
            selectedOptionId: null,
            isCorrect: false,
            timedOut: true,
            ...(session.turn.final && { final: true as const }),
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
      const last = session.answers.at(-1)
      if (session.phase !== 'feedback' || !last) return session
      // The game ends as soon as the player who just answered got their final question
      // right (no further roll). A missed final question keeps the four pieces: the turn
      // rule applies, and that player's next turn rolls the final die again.
      if (hasWon(session, getCurrentPlayer(session).id)) return { ...session, phase: 'completed' }
      return {
        ...session,
        phase: 'roll',
        turn: undefined,
        turnIndex: session.turnIndex + 1,
        playerIndex: playerIndexAfter(session, last.isCorrect),
      }
    }
  }
}
