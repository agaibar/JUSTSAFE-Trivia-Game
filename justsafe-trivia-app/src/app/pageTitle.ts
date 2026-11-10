import { getCurrentTurn } from '@/core/quiz/quizEngine'
import { getCurrentPlayer } from '@/core/trivia/triviaEngine'
import type { QuizState } from '@/hooks/useQuizSession'
import type { SetupVariant } from '@/components/views/QuizFlow'
import type { RoomFlow } from '@/multiplayer/useRoomFlow'
import type { TriviaSession } from '@/types/trivia'

const SETUP_TITLES: Record<SetupVariant, string> = {
  single: 'Single Player',
  'one-device': 'One device',
  'multi-device': 'Create a room',
}

const APP_NAME = 'JUSTSAFE Trivia'

// Contextual tab title (helps screen-reader and multi-tab users): what the screen shows,
// then the app's name.
export function documentTitle(screenTitle: string | null): string {
  return screenTitle ? `${screenTitle} – ${APP_NAME}` : APP_NAME
}

// The current screen's own title, from the first that applies: the Welcome screen, a
// Trivia game, a room (joining or in it), the Multiplayer screen, the Quiz.
export function screenTitle(screen: {
  entry: boolean
  triviaSession: TriviaSession | null
  roomFlow: RoomFlow | null
  quiz: QuizState
  homeScreen: 'home' | 'multiplayer'
  setupVariant: SetupVariant
}): string | null {
  const { roomFlow, quiz } = screen
  if (screen.entry) return 'Welcome'
  if (screen.triviaSession) return triviaPageTitle(screen.triviaSession)
  if (roomFlow) return roomFlow.screen === 'join' ? 'Join a room' : `Room ${roomFlow.ticket.code}`
  if (quiz.status === 'idle' && screen.homeScreen === 'multiplayer') return 'Multiplayer'
  return pageTitle(quiz, screen.setupVariant)
}

function pageTitle(state: QuizState, variant: SetupVariant): string | null {
  if (state.status === 'setup') return SETUP_TITLES[variant]
  if (state.status !== 'playing') return null
  const { session } = state
  if (session.phase === 'completed') return 'Round complete'
  const turn = getCurrentTurn(session)
  const position = `Question ${turn.questionNumber} of ${session.config.questionsPerPlayer}`
  const who = session.config.players.length > 1 ? `${turn.player.name} · ` : ''
  return session.phase === 'feedback' ? `Feedback · ${who}${position}` : `${who}${position}`
}

// As in the Quiz: on One device the active player's name comes first, and the question
// number is the player's own.
function triviaPageTitle(session: TriviaSession): string {
  const player = getCurrentPlayer(session)
  const who = session.config.players.length > 1 ? `${player.name} · ` : ''
  const answered = session.answers.filter((a) => a.playerId === player.id).length
  const question = `Question ${answered + (session.phase === 'question' ? 1 : 0)}`
  switch (session.phase) {
    case 'roll':
      return `${who}Roll the die`
    case 'rolled':
      return `${who}Die result`
    case 'choose':
      return `${who}Choose a category`
    case 'question':
      return `${who}${question}`
    case 'feedback':
      return `Feedback · ${who}${question}`
    case 'completed':
      return 'Resilience Kit complete'
  }
}
