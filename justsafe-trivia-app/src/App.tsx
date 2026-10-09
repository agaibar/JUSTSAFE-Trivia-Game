import { useEffect, useRef, useState } from 'react'
import { useAccessibility } from '@/accessibility/accessibilityContext'
import { speech } from '@/accessibility/speech'
import GameMenu from '@/components/game/GameMenu'
import WelcomeMenu from '@/components/game/WelcomeMenu'
import AboutPanel from '@/components/info/AboutPanel'
import HowToPlayPanel from '@/components/info/HowToPlayPanel'
import AppShell from '@/components/layout/AppShell'
import { progressText, rewardLines, turnLabel } from '@/components/quiz/quizText'
import { Button } from '@/components/ui/button'
import MultiplayerView from '@/components/views/MultiplayerView'
import QuestionView from '@/components/views/QuestionView'
import QuizResultView from '@/components/views/QuizResultView'
import QuizSetupView from '@/components/views/QuizSetupView'
import WelcomeView from '@/components/views/WelcomeView'
import { getCurrentQuizQuestion, getCurrentTurn, isLastTurn } from '@/core/quiz/quizEngine'
import { kitPieces, playerScore, rewardForLastAnswer } from '@/core/quiz/quizProgress'
import type { Random } from '@/core/random'
import { useQuizSession, type QuizState } from '@/hooks/useQuizSession'
import { isDevelopmentContent } from '@/services/contentService'

// Home (Single Player / Multiplayer) → Single Player set-up → Quiz → Result.
// Multiplayer only shows what is coming; it has no behaviour yet. The previous
// single-category flow (useGameSession, gameEngine, ResultView) is kept in the code,
// unreachable, until a dedicated cleanup removes it.
function App() {
  const quiz = useQuizSession()
  const { state } = quiz
  const { settings, isPanelOpen, setPanelOpen } = useAccessibility()
  // One menu at a time: the Welcome menu outside a round, the pause menu inside it.
  const [isMenuOpen, setMenuOpen] = useState(false)
  // Information panels, opened from either menu and stacked over it.
  const [infoPanel, setInfoPanel] = useState<'how-to-play' | 'about' | null>(null)
  // Outside a game: the home screen or the (not yet available) Multiplayer screen.
  const [homeScreen, setHomeScreen] = useState<'home' | 'multiplayer'>('home')

  // Contextual tab title (helps screen-reader and multi-tab users).
  const screenTitle = state.status === 'idle' && homeScreen === 'multiplayer' ? 'Multiplayer' : pageTitle(state)
  useEffect(() => {
    document.title = screenTitle ? `${screenTitle} – JUSTSAFE Trivia` : 'JUSTSAFE Trivia'
  }, [screenTitle])

  // Opening the menu or Accessibility interrupts any reading. When the last dialog
  // closes, the current screen may read again from the beginning (see useAutoRead).
  const dialogOpen = isMenuOpen || isPanelOpen || infoPanel !== null
  const wasDialogOpen = useRef(false)
  useEffect(() => {
    if (dialogOpen) speech.interrupt()
    else if (wasDialogOpen.current) speech.resume()
    wasDialogOpen.current = dialogOpen
  }, [dialogOpen])

  // An active round is where the game menu applies (not Welcome, set-up or the end).
  const inRound = state.status === 'playing' && state.session.phase !== 'completed'
  const onWelcome = state.status === 'idle'
  // Pause model: any dialog over an active round pauses it (the modal blocks the
  // game). A future timer derives isPaused = inRound && dialogOpen; the rules stay
  // unaware.

  return (
    <AppShell onOpenMenu={inRound || onWelcome ? () => setMenuOpen(true) : undefined}>
      <GameScreen
        state={state}
        lastConfig={quiz.lastConfig}
        random={quiz.random}
        homeScreen={homeScreen}
        onPlayQuiz={quiz.openSetup}
        onHomeScreen={setHomeScreen}
        onOpenAccessibility={() => setPanelOpen(true)}
        onStart={(config) => {
          // Inside the tap, so iOS allows the first question's automatic reading.
          if (settings.autoReadQuestions) speech.prime()
          quiz.start(config)
        }}
        onAnswer={(optionId) => quiz.dispatch({ type: 'ANSWER', optionId })}
        onContinue={() => quiz.dispatch({ type: 'CONTINUE' })}
        onPlayAgain={() => {
          if (state.status !== 'playing') return
          if (settings.autoReadQuestions) speech.prime()
          quiz.start(state.session.config)
        }}
        onBackToSetup={quiz.backToSetup}
        onExit={() => {
          setHomeScreen('home')
          quiz.exit()
        }}
      />
      {onWelcome && (
        <WelcomeMenu
          open={isMenuOpen}
          onOpenChange={setMenuOpen}
          onOpenHowToPlay={() => setInfoPanel('how-to-play')}
          onOpenAbout={() => setInfoPanel('about')}
        />
      )}
      {inRound && (
        <GameMenu
          open={isMenuOpen}
          onOpenChange={setMenuOpen}
          onOpenAccessibility={() => setPanelOpen(true)}
          onOpenHowToPlay={() => setInfoPanel('how-to-play')}
          onExit={() => {
            setMenuOpen(false)
            quiz.exit()
          }}
        />
      )}
      <HowToPlayPanel
        open={infoPanel === 'how-to-play'}
        onOpenChange={(open) => !open && setInfoPanel(null)}
      />
      <AboutPanel open={infoPanel === 'about'} onOpenChange={(open) => !open && setInfoPanel(null)} />
    </AppShell>
  )
}

function pageTitle(state: QuizState): string | null {
  if (state.status === 'setup') return 'Single Player'
  if (state.status !== 'playing') return null
  const { session } = state
  if (session.phase === 'completed') return 'Round complete'
  const turn = getCurrentTurn(session)
  const position = `Question ${turn.questionNumber} of ${session.config.questionsPerPlayer}`
  const who = session.config.players.length > 1 ? `${turn.player.name} · ` : ''
  return session.phase === 'feedback' ? `Feedback · ${who}${position}` : `${who}${position}`
}

type GameScreenProps = {
  state: QuizState
  lastConfig: Parameters<typeof QuizSetupView>[0]['initialConfig']
  random: Random
  homeScreen: 'home' | 'multiplayer'
  onPlayQuiz: () => void
  onHomeScreen: (screen: 'home' | 'multiplayer') => void
  onOpenAccessibility: () => void
  onStart: Parameters<typeof QuizSetupView>[0]['onStart']
  onAnswer: (optionId: string) => void
  onContinue: () => void
  onPlayAgain: () => void
  onBackToSetup: () => void
  onExit: () => void
}

function GameScreen({
  state,
  lastConfig,
  random,
  homeScreen,
  onPlayQuiz,
  onHomeScreen,
  onOpenAccessibility,
  onStart,
  onAnswer,
  onContinue,
  onPlayAgain,
  onBackToSetup,
  onExit,
}: GameScreenProps) {
  switch (state.status) {
    case 'idle':
      return homeScreen === 'multiplayer' ? (
        <MultiplayerView onBack={() => onHomeScreen('home')} />
      ) : (
        <WelcomeView
          onSinglePlayer={onPlayQuiz}
          onMultiplayer={() => onHomeScreen('multiplayer')}
          onOpenAccessibility={onOpenAccessibility}
        />
      )
    case 'loading':
      return (
        <p role="status" className="text-muted-foreground">
          Loading questions…
        </p>
      )
    case 'error':
      return (
        <div role="alert" className="flex flex-col items-start gap-4">
          <p>Sorry, the game could not be loaded.</p>
          <p className="text-sm text-muted-foreground">{state.message}</p>
          <Button variant="outline" size="touch" onClick={onExit}>
            Back to start
          </Button>
        </div>
      )
    case 'setup':
      return (
        <QuizSetupView
          categories={state.categories}
          bank={state.bank}
          initialConfig={lastConfig}
          developmentContent={isDevelopmentContent}
          onStart={onStart}
          onBack={onExit}
        />
      )
  }

  const { session, bank, categories } = state
  if (session.phase === 'completed') {
    // Single player for now: the result of the only player.
    const player = session.config.players[0]
    return (
      <QuizResultView
        key={session.answers.length}
        score={playerScore(session, player.id)}
        pieces={kitPieces(session, bank, player.id, categories.map((c) => c.id))}
        categories={categories}
        random={random}
        onPlayAgain={onPlayAgain}
        onChangeSettings={onBackToSetup}
        onExit={onExit}
      />
    )
  }

  const question = getCurrentQuizQuestion(session, bank)
  if (!question) return null
  const turn = getCurrentTurn(session)
  const answer = session.phase === 'feedback' ? session.answers.at(-1) : undefined
  const score = playerScore(session, turn.player.id)
  // Correct answer → progress on (or completion of) this category's Kit piece.
  const piece = answer && rewardForLastAnswer(session, bank, turn.player.id)
  const pieceCategory = piece && categories.find((c) => c.id === piece.categoryId)
  const reward =
    piece && pieceCategory
      ? {
          ...rewardLines({ ...piece, name: pieceCategory.name, area: pieceCategory.resilienceArea }),
          complete: piece.state === 'complete',
        }
      : undefined
  return (
    // key remounts the view so focus and reading start over for each turn.
    // Confirming keeps the same view: the question turns into its learning state.
    <QuestionView
      key={`${session.turnIndex}-${question.id}`}
      question={question}
      category={categories.find((c) => c.id === question.categoryId)}
      questionNumber={turn.questionNumber}
      totalQuestions={session.config.questionsPerPlayer}
      turnLabel={session.config.players.length > 1 ? turnLabel(turn.player.name) : undefined}
      progress={score.answered > 0 ? progressText(score) : undefined}
      confirmed={answer && { answer, reward, isLastQuestion: isLastTurn(session) }}
      onAnswer={onAnswer}
      onNext={onContinue}
    />
  )
}

export default App
