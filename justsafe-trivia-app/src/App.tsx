import { useEffect, useRef, useState, type ReactNode } from 'react'
import { useAccessibility } from '@/accessibility/accessibilityContext'
import { speech } from '@/accessibility/speech'
import { useAccount } from '@/account/accountContext'
import { holderName } from '@/account/accountState'
import { useGameSaving, type FinishedSession } from '@/account/useGameSaving'
import { AccountAnnouncer, WelcomeAccountLine } from '@/components/account/AccountEntry'
import EmailLinkPanel from '@/components/account/EmailLinkPanel'
import ProfilePanel from '@/components/account/ProfilePanel'
import SaveNotice from '@/components/account/SaveNotice'
import SignInPanel from '@/components/account/SignInPanel'
import GameMenu from '@/components/game/GameMenu'
import LeaveGameDialog from '@/components/game/LeaveGameDialog'
import WelcomeMenu from '@/components/game/WelcomeMenu'
import AboutPanel from '@/components/info/AboutPanel'
import HowToPlayPanel from '@/components/info/HowToPlayPanel'
import AppShell from '@/components/layout/AppShell'
import PlayersOverview from '@/components/quiz/PlayersOverview'
import { nextTurnLabel, progressText, rewardLines, turnLabel } from '@/components/quiz/quizText'
import TriviaGame from '@/components/trivia/TriviaGame'
import { Button } from '@/components/ui/button'
import MultiplayerView from '@/components/views/MultiplayerView'
import QuestionView from '@/components/views/QuestionView'
import QuizResultView from '@/components/views/QuizResultView'
import type { SetupGameMode } from '@/components/game/GameModePicker'
import QuizSetupView from '@/components/views/QuizSetupView'
import WelcomeView from '@/components/views/WelcomeView'
import { getCurrentQuizQuestion, getCurrentTurn, getNextTurn, isLastTurn } from '@/core/quiz/quizEngine'
import { getCurrentPlayer } from '@/core/trivia/triviaEngine'
import { kitPieces, playerScore, rewardForLastAnswer } from '@/core/quiz/quizProgress'
import type { Random } from '@/core/random'
import { useQuizSession, type QuizState } from '@/hooks/useQuizSession'
import { useTriviaSession } from '@/hooks/useTriviaSession'
import { isDevelopmentContent } from '@/services/contentService'
import type { TriviaSession } from '@/types/trivia'

// Home → Single Player → set-up → Quiz → Result, or Home → Multiplayer → One device →
// set-up (2–4 players) → the same Quiz with turns → Result per player. Multiple
// devices is not available yet. Single Player → set-up (Game mode: Trivia) → Trivia:
// while a Trivia game is on, its screens replace the Quiz flow. The previous
// single-category flow (useGameSession, gameEngine, ResultView) is kept in the code,
// unreachable, until a dedicated cleanup removes it.
function App() {
  const quiz = useQuizSession()
  const { state } = quiz
  const trivia = useTriviaSession()
  const triviaSession = trivia.state.status === 'playing' ? trivia.state.session : null
  const { settings, isPanelOpen, setPanelOpen } = useAccessibility()
  // One menu at a time: the Welcome menu outside a round, the pause menu inside it.
  const [isMenuOpen, setMenuOpen] = useState(false)
  // Information panels, opened from either menu and stacked over it.
  const [infoPanel, setInfoPanel] = useState<'how-to-play' | 'about' | null>(null)
  // Outside a game: the home screen or the Multiplayer screen.
  const [homeScreen, setHomeScreen] = useState<'home' | 'multiplayer'>('home')
  // Which set-up the Quiz uses: Single Player or Multiplayer · One device.
  const [setupVariant, setSetupVariant] = useState<SetupVariant>('single')
  // The game mode the set-up opens with: Trivia (the main game), or the Quiz again when
  // coming back from a Quiz's "Change settings".
  const [setupMode, setSetupMode] = useState<SetupGameMode>('trivia')
  // The logo pressed during a game: confirm before leaving it.
  const [isLeaveOpen, setLeaveOpen] = useState(false)
  // The account (optional): Sign in / Create account / Profile, and saving finished games
  // of a signed-in player. The game itself never waits for it.
  const account = useAccount()
  const finished: FinishedSession | null =
    triviaSession?.phase === 'completed'
      ? { kind: 'trivia', session: triviaSession }
      : state.status === 'playing' && state.session.phase === 'completed'
        ? { kind: 'quiz', session: state.session }
        : null
  const saving = useGameSaving(finished)

  // Contextual tab title (helps screen-reader and multi-tab users).
  const screenTitle = triviaSession
    ? triviaPageTitle(triviaSession)
    : state.status === 'idle' && homeScreen === 'multiplayer'
      ? 'Multiplayer'
      : pageTitle(state, setupVariant)
  useEffect(() => {
    document.title = screenTitle ? `${screenTitle} – JUSTSAFE Trivia` : 'JUSTSAFE Trivia'
  }, [screenTitle])

  // Opening the menu or Accessibility interrupts any reading. When the last dialog
  // closes, the current screen may read again from the beginning (see useAutoRead).
  const dialogOpen = isMenuOpen || isPanelOpen || infoPanel !== null || isLeaveOpen || account.screen !== null
  const wasDialogOpen = useRef(false)
  useEffect(() => {
    if (dialogOpen) speech.interrupt()
    else if (wasDialogOpen.current) speech.resume()
    wasDialogOpen.current = dialogOpen
  }, [dialogOpen])

  // An active round is where the game menu applies (not Welcome, set-up or the end).
  const inRound = triviaSession
    ? triviaSession.phase !== 'completed'
    : state.status === 'playing' && state.session.phase !== 'completed'
  const onWelcome = state.status === 'idle' && trivia.state.status === 'idle'
  // Leaving Trivia also leaves the set-up it was started from: back to Home.
  const exitTrivia = () => {
    trivia.exit()
    quiz.exit()
    setHomeScreen('home')
  }
  // Home, from anywhere: the game (if any) ends and every panel closes.
  const goHome = () => {
    setLeaveOpen(false)
    setMenuOpen(false)
    setInfoPanel(null)
    setPanelOpen(false)
    account.openScreen(null)
    trivia.exit()
    quiz.exit()
    setHomeScreen('home')
  }
  // The logo: straight home outside a game; during one, ask first (nothing is lost
  // until the player confirms).
  const onLogo = () => (inRound ? setLeaveOpen(true) : goHome())

  // Pause model: any dialog over an active round pauses it (the modal blocks the
  // game). A future timer derives isPaused = inRound && dialogOpen; the rules stay
  // unaware.

  return (
    <AppShell
      onOpenMenu={inRound || onWelcome ? () => setMenuOpen(true) : undefined}
      // Full-screen app layout: Welcome, Multiplayer, set-up and Trivia (also for
      // projection). The Quiz's question and result screens keep their reading column.
      wide={
        trivia.state.status !== 'idle' ||
        state.status === 'idle' ||
        state.status === 'setup' ||
        state.status === 'loading'
      }
      onHome={onLogo}
      showAccount={!inRound}
    >
      {trivia.state.status === 'playing' ? (
        <TriviaGame
          session={trivia.state.session}
          bank={trivia.state.bank}
          categories={trivia.state.categories}
          onRoll={() => trivia.dispatch({ type: 'ROLL' })}
          onContinue={() => trivia.dispatch({ type: 'CONTINUE' })}
          onChoose={(categoryId) => trivia.dispatch({ type: 'CHOOSE_CATEGORY', categoryId })}
          onAnswer={(optionId) => trivia.dispatch({ type: 'ANSWER', optionId })}
          onPlayAgain={() => {
            if (trivia.state.status !== 'playing') return
            if (settings.autoReadQuestions) speech.prime()
            saving.gameStarted()
            trivia.start(trivia.state.session.config, trivia.state)
          }}
          onExit={exitTrivia}
        />
      ) : trivia.state.status === 'error' ? (
        <div role="alert" className="flex flex-col items-start gap-4">
          <p>Sorry, the game could not be started.</p>
          <p className="text-sm text-muted-foreground">{trivia.state.message}</p>
          <Button variant="outline" size="touch" onClick={exitTrivia}>
            Back to start
          </Button>
        </div>
      ) : (
        <GameScreen
          state={state}
          lastConfig={quiz.lastConfig}
          random={quiz.random}
          homeScreen={homeScreen}
          setupVariant={setupVariant}
          setupMode={setupMode}
          onPlayQuiz={(variant) => {
            setSetupVariant(variant)
            setSetupMode('trivia')
            quiz.openSetup()
          }}
          onHomeScreen={setHomeScreen}
          account={<WelcomeAccountLine />}
          accountName={holderName(account.state)}
          signedIn={account.state.status === 'authenticated'}
          onStart={(config) => {
            // Inside the tap, so iOS allows the first question's automatic reading.
            if (settings.autoReadQuestions) speech.prime()
            saving.gameStarted()
            quiz.start(config)
          }}
          onStartTrivia={(config) => {
            if (state.status !== 'setup') return
            if (settings.autoReadQuestions) speech.prime()
            saving.gameStarted()
            trivia.start(config, state)
          }}
          onAnswer={(optionId) => quiz.dispatch({ type: 'ANSWER', optionId })}
          onContinue={() => quiz.dispatch({ type: 'CONTINUE' })}
          onPlayAgain={() => {
            if (state.status !== 'playing') return
            if (settings.autoReadQuestions) speech.prime()
            saving.gameStarted()
            quiz.start(state.session.config)
          }}
          onBackToSetup={() => {
            setSetupMode('quiz')
            quiz.backToSetup()
          }}
          onExit={() => {
            setHomeScreen('home')
            quiz.exit()
          }}
          onBackToMultiplayer={() => {
            setHomeScreen('multiplayer')
            quiz.exit()
          }}
        />
      )}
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
            if (triviaSession) exitTrivia()
            else quiz.exit()
          }}
        />
      )}
      <LeaveGameDialog open={isLeaveOpen} onOpenChange={setLeaveOpen} onExit={goHome} />
      <HowToPlayPanel open={infoPanel === 'how-to-play'} onOpenChange={(open) => !open && setInfoPanel(null)} />
      <AboutPanel open={infoPanel === 'about'} onOpenChange={(open) => !open && setInfoPanel(null)} />
      <SignInPanel />
      <ProfilePanel onSignedOut={goHome} />
      <EmailLinkPanel />
      <AccountAnnouncer />
      {saving.saveFailed && <SaveNotice onRetry={saving.retrySave} onDismiss={saving.dismissSaveFailure} />}
    </AppShell>
  )
}

type SetupVariant = 'single' | 'one-device'

function pageTitle(state: QuizState, variant: SetupVariant): string | null {
  if (state.status === 'setup') return variant === 'single' ? 'Single Player' : 'One device'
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

type GameScreenProps = {
  state: QuizState
  lastConfig: Parameters<typeof QuizSetupView>[0]['initialConfig']
  random: Random
  homeScreen: 'home' | 'multiplayer'
  setupVariant: SetupVariant
  setupMode: SetupGameMode
  onPlayQuiz: (variant: SetupVariant) => void
  onHomeScreen: (screen: 'home' | 'multiplayer') => void
  account: ReactNode
  accountName?: string
  signedIn: boolean
  onStart: Parameters<typeof QuizSetupView>[0]['onStart']
  onStartTrivia: NonNullable<Parameters<typeof QuizSetupView>[0]['onStartTrivia']>
  onAnswer: (optionId: string) => void
  onContinue: () => void
  onPlayAgain: () => void
  onBackToSetup: () => void
  onExit: () => void
  onBackToMultiplayer: () => void
}

function GameScreen({
  state,
  lastConfig,
  random,
  homeScreen,
  setupVariant,
  setupMode,
  onPlayQuiz,
  onHomeScreen,
  account,
  accountName,
  signedIn,
  onStart,
  onStartTrivia,
  onAnswer,
  onContinue,
  onPlayAgain,
  onBackToSetup,
  onExit,
  onBackToMultiplayer,
}: GameScreenProps) {
  switch (state.status) {
    case 'idle':
      return homeScreen === 'multiplayer' ? (
        <MultiplayerView onOneDevice={() => onPlayQuiz('one-device')} onBack={() => onHomeScreen('home')} />
      ) : (
        <WelcomeView
          onSinglePlayer={() => onPlayQuiz('single')}
          onMultiplayer={() => onHomeScreen('multiplayer')}
          account={account}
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
          initialMode={setupMode}
          developmentContent={isDevelopmentContent}
          variant={setupVariant}
          onStart={onStart}
          onStartTrivia={onStartTrivia}
          // Single Player is one level below Home; One device is below Multiplayer.
          onBack={setupVariant === 'single' ? onExit : onBackToMultiplayer}
          onBackToStart={setupVariant === 'one-device' ? onExit : undefined}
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
      turnLabel={multiplayer ? turnLabel(turn.player.name) : undefined}
      overview={
        multiplayer && (
          <PlayersOverview
            players={players.map((p) => ({ ...p, score: playerScore(session, p.id) }))}
            activePlayerId={turn.player.id}
          />
        )
      }
      progress={score.answered > 0 ? progressText(score) : undefined}
      hidePathProgress={multiplayer}
      confirmed={
        answer && {
          answer,
          reward,
          isLastQuestion: isLastTurn(session),
          nextLabel: multiplayer && next ? nextTurnLabel(next.player.name) : undefined,
        }
      }
      onAnswer={onAnswer}
      onNext={onContinue}
    />
  )
}

export default App
