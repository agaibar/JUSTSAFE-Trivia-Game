import { useAccessibility } from '@/accessibility/accessibilityContext'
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
  const { setPanelOpen } = useAccessibility()

  return (
    <AppShell>
      <GameScreen
        state={state}
        onStart={() => start(MVP_SESSION_CONFIG)}
        onOpenAccessibility={() => setPanelOpen(true)}
        onAnswer={(optionId) => dispatch({ type: 'ANSWER', optionId })}
        onContinue={() => dispatch({ type: 'CONTINUE' })}
        onRestart={() => dispatch({ type: 'RESTART' })}
        onExit={exit}
      />
    </AppShell>
  )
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
