import type { ReactNode } from 'react'
import type { SetupGameMode } from '@/components/game/GameModePicker'
import type { AutoContinue } from '@/components/game/autoContinueText'
import PlayersOverview from '@/components/quiz/PlayersOverview'
import { nextTurnLabel, progressText, turnLabel } from '@/components/quiz/quizText'
import { TIMED_OUT_VERDICT } from '@/components/trivia/triviaText'
import { Button } from '@/components/ui/button'
import MultiplayerView from '@/components/views/MultiplayerView'
import QuestionView from '@/components/views/QuestionView'
import QuizResultView from '@/components/views/QuizResultView'
import QuizSetupView from '@/components/views/QuizSetupView'
import RoomSetupView from '@/components/views/RoomSetupView'
import WelcomeView from '@/components/views/WelcomeView'
import { getCurrentQuizQuestion, getCurrentTurn, getNextTurn, isLastTurn } from '@/core/quiz/quizEngine'
import { kitPieces, playerScore } from '@/core/quiz/quizProgress'
import { turnOrder, type Random } from '@/core/random'
import type { QuizState } from '@/hooks/useQuizSession'
import type { GameRecord } from '@/types/gameRecord'
import type { RoomMembership } from '@/types/room'
import { APP_TEXT, COMMON_TEXT } from '@/app/appText'

// The set-up is shared by Single Player, One device and (creating a room) Multiple devices.
export type SetupVariant = 'single' | 'one-device' | 'multi-device'

// Outside Trivia and the rooms: Home or the Multiplayer screen, the set-up (Single Player,
// One device, or creating a room), and the Quiz — its questions with turns, then the
// result per player.
type QuizFlowProps = {
  state: QuizState
  lastConfig: Parameters<typeof QuizSetupView>[0]['initialConfig']
  random: Random
  homeScreen: 'home' | 'multiplayer'
  setupVariant: SetupVariant
  setupMode: SetupGameMode
  onPlayQuiz: (variant: SetupVariant) => void
  onJoinRoom: () => void
  onRoomCreated: (membership: RoomMembership) => void
  onHomeScreen: (screen: 'home' | 'multiplayer') => void
  // Home's links: the same How to play and About as the menu.
  onOpenHowToPlay: () => void
  onOpenAbout: () => void
  onOpenPrivacy: () => void
  // Home's player summary (who is playing; statistics, categories and last game): see WelcomeView.
  player: { identity: ReactNode; statistics: ReactNode; lastGame: ReactNode }
  accountName?: string
  signedIn: boolean
  // The finished Quiz as recorded on this device, for its questions and answers.
  review: GameRecord | null
  onStart: Parameters<typeof QuizSetupView>[0]['onStart']
  onStartTrivia: NonNullable<Parameters<typeof QuizSetupView>[0]['onStartTrivia']>
  onAnswer: (optionId: string) => void
  // The time per question: the whole seconds left (null: no limit).
  secondsLeft: number | null
  // When the learning state goes on by itself (absent: it waits for Next).
  autoContinue?: AutoContinue
  onContinue: () => void
  onPlayAgain: () => void
  onBackToSetup: () => void
  onExit: () => void
  onBackToMultiplayer: () => void
}

export default function QuizFlow({
  state,
  lastConfig,
  random,
  homeScreen,
  setupVariant,
  setupMode,
  onPlayQuiz,
  onJoinRoom,
  onRoomCreated,
  onHomeScreen,
  onOpenHowToPlay,
  onOpenAbout,
  onOpenPrivacy,
  player,
  accountName,
  signedIn,
  review,
  onStart,
  onStartTrivia,
  onAnswer,
  secondsLeft,
  autoContinue,
  onContinue,
  onPlayAgain,
  onBackToSetup,
  onExit,
  onBackToMultiplayer,
}: QuizFlowProps) {
  switch (state.status) {
    case 'idle':
      return homeScreen === 'multiplayer' ? (
        <MultiplayerView
          onOneDevice={() => onPlayQuiz('one-device')}
          onCreateRoom={() => onPlayQuiz('multi-device')}
          onJoinRoom={onJoinRoom}
          onBack={() => onHomeScreen('home')}
        />
      ) : (
        <WelcomeView
          onSinglePlayer={() => onPlayQuiz('single')}
          onMultiplayer={() => onHomeScreen('multiplayer')}
          onOpenHowToPlay={onOpenHowToPlay}
          onOpenAbout={onOpenAbout}
          onOpenPrivacy={onOpenPrivacy}
          player={player}
        />
      )
    case 'loading':
      return (
        <p role="status" className="text-muted-foreground">
          {APP_TEXT.loadingQuestions}
        </p>
      )
    case 'error':
      return (
        <div role="alert" className="flex flex-col items-start gap-4">
          <p>{APP_TEXT.loadFailed}</p>
          <p className="text-sm text-muted-foreground">{state.message}</p>
          <Button variant="outline" size="touch" onClick={onExit}>
            {COMMON_TEXT.backToStart}
          </Button>
        </div>
      )
    case 'setup':
      if (setupVariant === 'multi-device') {
        return (
          <RoomSetupView
            categories={state.categories}
            bank={state.bank}
            accountName={accountName}
            onCreated={onRoomCreated}
            onBack={onBackToMultiplayer}
          />
        )
      }
      return (
        <QuizSetupView
          categories={state.categories}
          bank={state.bank}
          initialConfig={lastConfig}
          initialMode={setupMode}
          variant={setupVariant}
          onStart={onStart}
          onStartTrivia={onStartTrivia}
          // Single Player is one level below Home; One device is below Multiplayer.
          // (One device's own "Back to start" was removed on 2026-11-23: Back and the header's
          // Home already lead there.)
          onBack={setupVariant === 'single' ? onExit : onBackToMultiplayer}
          accountName={accountName}
          signedIn={signedIn}
        />
      )
  }

  const { session, bank, categories } = state
  const { players } = session.config
  if (session.phase === 'completed') {
    return (
      <QuizResultView
        players={players.map((player) => ({
          ...player,
          score: playerScore(session, player.id),
          pieces: kitPieces(
            session,
            bank,
            player.id,
            categories.map((c) => c.id),
          ),
        }))}
        categories={categories}
        random={random}
        review={review}
        onPlayAgain={onPlayAgain}
        onChangeSettings={onBackToSetup}
        onExit={onExit}
      />
    )
  }

  const question = getCurrentQuizQuestion(session, bank)
  if (!question) return null
  const turn = getCurrentTurn(session)
  const multiplayer = players.length > 1
  const next = getNextTurn(session)
  const answer = session.phase === 'feedback' ? session.answers.at(-1) : undefined
  const score = playerScore(session, turn.player.id)
  return (
    // key remounts the view so focus and reading start over for each turn.
    // Confirming keeps the same view: the question turns into its learning state.
    <QuestionView
      key={`${session.turnIndex}-${question.id}`}
      question={question}
      category={categories.find((c) => c.id === question.categoryId)}
      questionNumber={turn.questionNumber}
      totalQuestions={session.config.questionsPerPlayer}
      turnLabel={multiplayer ? turnLabel(turn.player.name) : undefined}
      overview={
        multiplayer && (
          <PlayersOverview
            // The player whose turn it is first, then the order they play in (the engine's
            // rotation, as the pre-game's Turn order).
            players={turnOrder(
              players.map((p, i) => ({ ...p, number: i + 1, score: playerScore(session, p.id) })),
              players.findIndex((p) => p.id === turn.player.id),
            )}
            activePlayerId={turn.player.id}
          />
        )
      }
      progress={score.answered > 0 ? progressText(score) : undefined}
      hidePathProgress={multiplayer}
      // The Quiz is a climate literacy quiz, not a Kit game: no Kit reward after an answer.
      withKit={false}
      confirmed={
        answer && {
          answer,
          isLastQuestion: isLastTurn(session),
          nextLabel: multiplayer && next ? nextTurnLabel(next.player.name) : undefined,
          // On One device too: the active player is addressed.
          verdict: answer.timedOut ? TIMED_OUT_VERDICT : undefined,
          autoContinue,
        }
      }
      secondsLeft={secondsLeft}
      onAnswer={onAnswer}
      onNext={onContinue}
    />
  )
}
