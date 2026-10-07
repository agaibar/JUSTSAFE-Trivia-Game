import { useEffect, useRef, useState } from 'react'
import { useAccessibility } from '@/accessibility/accessibilityContext'
import { speech } from '@/accessibility/speech'
import GameMenu from '@/components/game/GameMenu'
import WelcomeMenu from '@/components/game/WelcomeMenu'
import AboutPanel from '@/components/info/AboutPanel'
import HowToPlayPanel from '@/components/info/HowToPlayPanel'
import AppShell from '@/components/layout/AppShell'
import { Button } from '@/components/ui/button'
import FeedbackView from '@/components/views/FeedbackView'
import ProgressView from '@/components/views/ProgressView'
import QuestionView from '@/components/views/QuestionView'
import ResultView from '@/components/views/ResultView'
import WelcomeView from '@/components/views/WelcomeView'
import { getCurrentQuestion, getLastAnswer, isLastQuestion } from '@/core/gameEngine'
import { calculateCategoryProgress } from '@/core/resilienceKit'
import { useGameSession, type GameState } from '@/hooks/useGameSession'
import type { SessionConfig } from '@/types/game'

// MVP vertical slice: one category, one short session. Future modes and category
// selection only need to produce a different SessionConfig.
const MVP_SESSION_CONFIG: SessionConfig = {
  mode: 'quiz',
  categoryIds: ['extreme-weather'],
  questionCount: 5,
}

function App() {
  const { state, start, dispatch, exit } = useGameSession()
  const { settings, isPanelOpen, setPanelOpen } = useAccessibility()
  // One menu at a time: the Welcome menu outside a round, the pause menu inside it.
  const [isMenuOpen, setMenuOpen] = useState(false)
  // Information panels, opened from either menu and stacked over it.
  const [infoPanel, setInfoPanel] = useState<'how-to-play' | 'about' | null>(null)

  // Opening the menu or Accessibility interrupts any reading. When the last dialog
  // closes, the current screen may read again from the beginning (see useAutoRead).
  // Contextual tab title (helps screen-reader and multi-tab users).
  const screenTitle = pageTitle(state)
  useEffect(() => {
    document.title = screenTitle ? `${screenTitle} – JUSTSAFE Trivia` : 'JUSTSAFE Trivia'
  }, [screenTitle])

  const dialogOpen = isMenuOpen || isPanelOpen || infoPanel !== null
  const wasDialogOpen = useRef(false)
  useEffect(() => {
    if (dialogOpen) speech.interrupt()
    else if (wasDialogOpen.current) speech.resume()
    wasDialogOpen.current = dialogOpen
  }, [dialogOpen])

  // An active round is where the game menu applies (not Welcome, not Result).
  const inRound = state.status === 'playing' && state.session.phase !== 'completed'
  const onWelcome = state.status === 'idle'
  // Pause model: any dialog over an active round pauses it (the modal blocks the
  // game). A future timer derives isPaused = inRound && dialogOpen; the engine stays
  // unaware.

  return (
    <AppShell onOpenMenu={inRound || onWelcome ? () => setMenuOpen(true) : undefined}>
      <GameScreen
        state={state}
        onStart={() => {
          // Inside the tap, so iOS allows the first question's automatic reading.
          if (settings.autoReadQuestions) speech.prime()
          start(MVP_SESSION_CONFIG)
        }}
        onOpenAccessibility={() => setPanelOpen(true)}
        onAnswer={(optionId) => dispatch({ type: 'ANSWER', optionId })}
        onContinue={() => dispatch({ type: 'CONTINUE' })}
        onRestart={() => dispatch({ type: 'RESTART' })}
        onExit={exit}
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
            exit()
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

function pageTitle(state: GameState): string | null {
  if (state.status !== 'playing') return null
  const { session } = state
  const position = `Question ${session.currentIndex + 1} of ${session.questionIds.length}`
  switch (session.phase) {
    case 'question':
      return position
    case 'feedback':
      return `Feedback · ${position}`
    case 'progress':
      return 'Your Resilience Progress'
    case 'completed':
      return 'Round complete'
  }
}

type GameScreenProps = {
  state: GameState
  onStart: () => void
  onOpenAccessibility: () => void
  onAnswer: (optionId: string) => void
  onContinue: () => void
  onRestart: () => void
  onExit: () => void
}

function GameScreen({
  state,
  onStart,
  onOpenAccessibility,
  onAnswer,
  onContinue,
  onRestart,
  onExit,
}: GameScreenProps) {
  switch (state.status) {
    case 'idle':
      return <WelcomeView onStart={onStart} onOpenAccessibility={onOpenAccessibility} />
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
  }

  const { session, content, categories } = state
  const categoryProgress = categories.map((category) => ({
    category,
    progress: calculateCategoryProgress(session, content.questions, category.id),
  }))

  switch (session.phase) {
    case 'question': {
      const question = getCurrentQuestion(session, content)
      if (!question) return null
      return (
        // key remounts the view so focus moves to each new question.
        <QuestionView
          key={question.id}
          question={question}
          category={categories.find((c) => c.id === question.categoryId)}
          questionNumber={session.currentIndex + 1}
          totalQuestions={session.questionIds.length}
          onAnswer={onAnswer}
        />
      )
    }
    case 'feedback': {
      const question = getCurrentQuestion(session, content)
      const answer = getLastAnswer(session)
      if (!question || !answer) return null
      return <FeedbackView question={question} answer={answer} onContinue={onContinue} />
    }
    case 'progress':
      return (
        <ProgressView
          categoryProgress={categoryProgress}
          kitElements={content.elements}
          unlockedIds={session.unlockedElementIds}
          newlyUnlocked={content.elements.filter((e) =>
            session.lastNewlyUnlockedIds.includes(e.id),
          )}
          isLastQuestion={isLastQuestion(session)}
          onContinue={onContinue}
        />
      )
    case 'completed':
      return (
        <ResultView
          categoryProgress={categoryProgress}
          kitElements={content.elements}
          unlockedIds={session.unlockedElementIds}
          onPlayAgain={onRestart}
          onExit={onExit}
        />
      )
  }
}

export default App
