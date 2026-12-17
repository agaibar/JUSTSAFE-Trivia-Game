import type { ReactNode } from 'react'
import type { SetupGameMode } from '@/components/game/GameModePicker'
import type { AutoContinue } from '@/components/game/autoContinueText'
import { QuizTurnScreen } from '@/components/quiz/QuizTurnScreen'
import { quizResultPlayers } from '@/components/quiz/quizResults'
import { Button } from '@/components/ui/button'
import MultiplayerView from '@/components/views/MultiplayerView'
import QuizResultView from '@/components/views/QuizResultView'
import QuizSetupView from '@/components/views/QuizSetupView'
import RoomSetupView from '@/components/views/RoomSetupView'
import WelcomeView from '@/components/views/WelcomeView'
import type { Random } from '@/core/random'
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
  // The finished Quiz as recorded on this device, for its questions and answers.
  review: GameRecord | null
  onStart: Parameters<typeof QuizSetupView>[0]['onStart']
  onStartTrivia: NonNullable<Parameters<typeof QuizSetupView>[0]['onStartTrivia']>
  onAnswer: (optionId: string) => void
  // Each choice before Confirm: the time running out confirms the last one.
  onSelect?: (optionId: string) => void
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
  review,
  onStart,
  onStartTrivia,
  onAnswer,
  onSelect,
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
        />
      )
  }

  const { session, bank, categories } = state
  if (session.phase === 'completed') {
    return (
      <QuizResultView
        players={quizResultPlayers(session, bank, categories)}
        categories={categories}
        random={random}
        review={review}
        onPlayAgain={onPlayAgain}
        onChangeSettings={onBackToSetup}
        onExit={onExit}
      />
    )
  }
  return (
    <QuizTurnScreen
      session={session}
      bank={bank}
      categories={categories}
      secondsLeft={secondsLeft}
      autoContinue={autoContinue}
      onAnswer={onAnswer}
      onSelect={onSelect}
      onContinue={onContinue}
    />
  )
}
