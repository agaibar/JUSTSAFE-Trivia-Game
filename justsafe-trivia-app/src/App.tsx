import { useCallback, useEffect, useRef, useState, useSyncExternalStore, type ReactNode } from 'react'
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
import WelcomeEntryScreen from '@/components/account/WelcomeEntryScreen'
import type { AutoContinue } from '@/components/game/autoContinueText'
import GameMenu from '@/components/game/GameMenu'
import LeaveGameDialog from '@/components/game/LeaveGameDialog'
import WelcomeMenu from '@/components/game/WelcomeMenu'
import AboutPanel from '@/components/info/AboutPanel'
import HowToPlayPanel from '@/components/info/HowToPlayPanel'
import AppShell from '@/components/layout/AppShell'
import PlayersOverview from '@/components/quiz/PlayersOverview'
import { nextTurnLabel, progressText, turnLabel } from '@/components/quiz/quizText'
import TriviaGame from '@/components/trivia/TriviaGame'
import { TIMED_OUT_VERDICT } from '@/components/trivia/triviaText'
import { Button } from '@/components/ui/button'
import JoinRoomView from '@/components/views/JoinRoomView'
import MultiplayerView from '@/components/views/MultiplayerView'
import QuestionView from '@/components/views/QuestionView'
import QuizResultView from '@/components/views/QuizResultView'
import type { SetupGameMode } from '@/components/game/GameModePicker'
import QuizSetupView from '@/components/views/QuizSetupView'
import RoomSetupView from '@/components/views/RoomSetupView'
import RoomView from '@/components/views/RoomView'
import WelcomeView from '@/components/views/WelcomeView'
import { getCurrentQuizQuestion, getCurrentTurn, getNextTurn, isLastTurn } from '@/core/quiz/quizEngine'
import { getCurrentPlayer, getKitCompletedBy } from '@/core/trivia/triviaEngine'
import { kitPieces, playerScore } from '@/core/quiz/quizProgress'
import type { Random } from '@/core/random'
import { useGameRecording, useLocalProfile, useProfileOwner } from '@/history/useLocalProfile'
import { useFeedbackAutoAdvance } from '@/hooks/useFeedbackAutoAdvance'
import { localTimerPaused, useLocalQuestionTimer } from '@/hooks/useLocalQuestionTimer'
import { usePageVisible } from '@/hooks/usePageVisible'
import { useWakeLock } from '@/hooks/useWakeLock'
import { useQuizSession, type QuizState } from '@/hooks/useQuizSession'
import { useTriviaSession } from '@/hooks/useTriviaSession'
import { rememberTicket, ticketFor, type RoomTicket } from '@/multiplayer/deviceTokens'
import { parseJoinLink } from '@/multiplayer/roomCode'
import { isDevelopmentContent } from '@/services/contentService'
import type { GameRecord } from '@/types/gameRecord'
import type { RoomMembership, RoomSnapshot } from '@/types/room'
import type { TriviaSession } from '@/types/trivia'

// Home → Single Player → set-up → Quiz → Result, or Home → Multiplayer → One device →
// set-up (2–4 players) → the same Quiz with turns → Result per player. Multiplayer →
// Multiple devices → Create a room (set-up → lobby) or Join a room (code / link / QR →
// lobby); while in a room, its screens replace the rest. Single Player → set-up (Game mode: Trivia) → Trivia:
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
  // Multiple devices: joining a room, or in one. A join link (#join/<CODE>, from a QR or
  // a shared link) opens it, at start-up or in a tab where the app is already running.
  const [roomFlow, setRoomFlow] = useState<RoomFlow | null>(takeJoinLink)
  useEffect(() => {
    const onHashChange = () => {
      const flow = takeJoinLink()
      if (flow) setRoomFlow(flow)
    }
    window.addEventListener('hashchange', onHashChange)
    return () => window.removeEventListener('hashchange', onHashChange)
  }, [])
  // In a room, the address bar keeps its join link: a reload comes straight back (this
  // device's ticket resumes the same player), and the address can be shared as it is.
  const roomCode = roomFlow?.screen === 'room' ? roomFlow.ticket.code : null
  useEffect(() => {
    if (!roomCode) return
    const { pathname, search } = window.location
    window.history.replaceState(null, '', `${pathname}${search}#join/${roomCode}`)
    return () => window.history.replaceState(null, '', pathname + search)
  }, [roomCode])
  const enterRoom = (membership: RoomMembership) => {
    const ticket = { code: membership.room.code, token: membership.token, participantId: membership.participant_id }
    rememberTicket(ticket)
    quiz.exit()
    setRoomFlow({ screen: 'room', ticket, initial: membership.room })
  }
  // The account (optional): Sign in / Create account / Profile, and saving finished games
  // of a signed-in player. The game itself never waits for it.
  const account = useAccount()
  const finished: FinishedSession | null =
    trivia.state.status === 'playing' && trivia.state.session.phase === 'completed'
      ? { kind: 'trivia', session: trivia.state.session, content: trivia.state }
      : state.status === 'playing' && state.session.phase === 'completed'
        ? { kind: 'quiz', session: state.session, content: state }
        : null
  const saving = useGameSaving(finished)
  // Every finished game is also kept on this device (the local profile: no account
  // needed). The device's nickname suggests Player 1's name when nobody is signed in.
  // Whose recent games: the signed-in account's on this device, or the guest's.
  useProfileOwner(account.state.status === 'authenticated' ? account.state.account.email : null)
  const finishedRecord = useGameRecording(finished)
  const { nickname } = useLocalProfile()
  const playerOneName = holderName(account.state) ?? (nickname || undefined)

  // Contextual tab title (helps screen-reader and multi-tab users).
  const screenTitle = account.entry
    ? 'Welcome'
    : triviaSession
    ? triviaPageTitle(triviaSession)
    : roomFlow
      ? roomFlow.screen === 'join'
        ? 'Join a room'
        : `Room ${roomFlow.ticket.code}`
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
  const onWelcome = state.status === 'idle' && trivia.state.status === 'idle' && roomFlow === null
  // In a room (lobby or started): the logo asks before leaving it.
  const inRoom = roomFlow?.screen === 'room'
  // A game on several devices being played (RoomView says so; not the lobby or the
  // results): like a round here, the header has the Menu (with Leave the game) instead of
  // the account. Its Menu is not a pause: the game runs on the server.
  const [roomGameOn, setRoomGameOn] = useState(false)
  const roomGameActive = useCallback((active: boolean) => {
    setRoomGameOn(active)
    // The game ended (or this device left it) with the Menu open: nothing to return to.
    if (!active) setMenuOpen(false)
  }, [])
  const inRoomGame = inRoom && roomGameOn
  // The screen stays on while a game is played (here or in a room, also the facilitator's
  // device); never on Home, Profile, set-ups, the lobby or the results.
  useWakeLock(inRound || inRoomGame)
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
    setRoomFlow(null)
    setHomeScreen('home')
  }
  // The logo: straight home outside a game; during one, ask first (nothing is lost
  // until the player confirms).
  const onLogo = () => (inRound || inRoom ? setLeaveOpen(true) : goHome())

  // Pause model: the game's own dialogs over an active round pause it (the modal blocks
  // the game; account screens are not part of a round). The time per question (Single
  // Player, One device) also waits while the page is hidden — never for reading aloud;
  // the rules stay unaware.
  const pageVisible = usePageVisible()
  const timerPaused = localTimerPaused({
    gameDialogOpen: isMenuOpen || isPanelOpen || infoPanel !== null || isLeaveOpen,
    pageHidden: !pageVisible,
  })
  const quizSession = state.status === 'playing' ? state.session : null
  const triviaTimer = useLocalQuestionTimer(triviaSession, timerPaused, trivia.timeOut)
  const quizTimer = useLocalQuestionTimer(quizSession, timerPaused, quiz.timeOut)
  // After an answer, the game goes on by itself (Accessibility setting, on by default): the
  // same pauses, and it waits while the learning state is read aloud.
  const speaking = useSyncExternalStore(speech.subscribe, speech.getState)
  const readingFeedback = speaking.speaking && speaking.source === 'feedback'
  const triviaAutoContinue = useFeedbackAutoAdvance({
    game: triviaSession,
    enabled: settings.autoContinue,
    // The answer that completes a Kit ends the game: the result is the player's to open.
    isLast: (session) => getKitCompletedBy(session) !== undefined,
    reading: readingFeedback,
    paused: timerPaused,
    onContinue: trivia.continueFrom,
  })
  const quizAutoContinue = useFeedbackAutoAdvance({
    game: quizSession,
    enabled: settings.autoContinue,
    isLast: isLastTurn,
    reading: readingFeedback,
    paused: timerPaused,
    onContinue: quiz.continueFrom,
  })

  // How to play, About and the account's forms: the same dialogs over Home and over the
  // Welcome screen.
  const sharedDialogs = (
    <>
      <HowToPlayPanel open={infoPanel === 'how-to-play'} onOpenChange={(open) => !open && setInfoPanel(null)} />
      <AboutPanel open={infoPanel === 'about'} onOpenChange={(open) => !open && setInfoPanel(null)} />
      <SignInPanel />
      <EmailLinkPanel />
      <AccountAnnouncer />
    </>
  )

  // The first access: the Welcome screen, before (and instead of) Home. Someone who signed
  // in here before: nothing while the session is checked (signed in: straight to Home).
  if (account.entry) {
    // (Opening Sign in checks the session too: the Welcome stays under that dialog.)
    if (account.state.status === 'checking' && account.screen === null) return <div className="min-h-svh bg-background" />
    return (
      <WelcomeEntryScreen
        onOpenHowToPlay={() => setInfoPanel('how-to-play')}
        onOpenAbout={() => setInfoPanel('about')}
      >
        {sharedDialogs}
      </WelcomeEntryScreen>
    )
  }

  return (
    <AppShell
      onOpenMenu={inRound || onWelcome || inRoomGame ? () => setMenuOpen(true) : undefined}
      // Full-screen app layout: Welcome, Multiplayer, set-up and Trivia (also for
      // projection). The Quiz's question and result screens keep their reading column.
      wide={
        roomFlow !== null ||
        trivia.state.status !== 'idle' ||
        state.status === 'idle' ||
        state.status === 'setup' ||
        state.status === 'loading'
      }
      onHome={onLogo}
      showAccount={!inRound && !inRoomGame}
    >
      {roomFlow?.screen === 'room' ? (
        <RoomView
          key={roomFlow.ticket.code}
          ticket={roomFlow.ticket}
          initialRoom={roomFlow.initial}
          onExit={goHome}
          onRejoin={(code) => setRoomFlow({ screen: 'join', code })}
          menu={{
            open: isMenuOpen,
            onOpenChange: setMenuOpen,
            onOpenAccessibility: () => setPanelOpen(true),
            onOpenHowToPlay: () => setInfoPanel('how-to-play'),
          }}
          onGameActive={roomGameActive}
        />
      ) : roomFlow?.screen === 'join' ? (
        <JoinRoomView
          // A new link (another code) starts the screen over.
          key={roomFlow.code ?? ''}
          initialCode={roomFlow.code}
          accountName={playerOneName}
          onJoined={enterRoom}
          onBack={() => {
            setRoomFlow(null)
            setHomeScreen('multiplayer')
          }}
        />
      ) : trivia.state.status === 'playing' ? (
        <TriviaGame
          session={trivia.state.session}
          bank={trivia.state.bank}
          categories={trivia.state.categories}
          onRoll={() => trivia.dispatch({ type: 'ROLL' })}
          onContinue={() => trivia.dispatch({ type: 'CONTINUE' })}
          onChoose={(categoryId) => trivia.dispatch({ type: 'CHOOSE_CATEGORY', categoryId })}
          // At zero the time out is already on its way: a late Confirm is not an answer.
          onAnswer={(optionId) => {
            if (!triviaTimer.expired) trivia.dispatch({ type: 'ANSWER', optionId })
          }}
          secondsLeft={triviaTimer.secondsLeft}
          autoContinue={triviaAutoContinue}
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
          onJoinRoom={() => setRoomFlow({ screen: 'join', code: null })}
          onRoomCreated={enterRoom}
          onHomeScreen={setHomeScreen}
          onOpenHowToPlay={() => setInfoPanel('how-to-play')}
          onOpenAbout={() => setInfoPanel('about')}
          account={<WelcomeAccountLine />}
          accountName={playerOneName}
          signedIn={account.state.status === 'authenticated'}
          review={finishedRecord}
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
          onAnswer={(optionId) => {
            if (!quizTimer.expired) quiz.dispatch({ type: 'ANSWER', optionId })
          }}
          secondsLeft={quizTimer.secondsLeft}
          autoContinue={quizAutoContinue}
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
      {sharedDialogs}
      <ProfilePanel onSignedOut={goHome} />
      {saving.saveFailed && <SaveNotice onRetry={saving.retrySave} onDismiss={saving.dismissSaveFailure} />}
    </AppShell>
  )
}

// Multiple devices: the join screen, or this device in a room (its ticket, and the room
// as create / join returned it until the socket's first snapshot).
type RoomFlow =
  | { screen: 'join'; code: string | null }
  | { screen: 'room'; ticket: RoomTicket; initial: RoomSnapshot | null }

// A join link in the address bar (#join/<CODE>), removed from it once read. A device
// already in that room (it kept its ticket) goes straight back to the room.
function takeJoinLink(): RoomFlow | null {
  if (typeof window === 'undefined') return null
  const code = parseJoinLink(window.location.hash)
  if (!code) return null
  window.history.replaceState(null, '', window.location.pathname + window.location.search)
  const ticket = ticketFor(code)
  return ticket ? { screen: 'room', ticket, initial: null } : { screen: 'join', code }
}

// The set-up is shared by Single Player, One device and (creating a room) Multiple devices.
type SetupVariant = 'single' | 'one-device' | 'multi-device'

const SETUP_TITLES: Record<SetupVariant, string> = {
  single: 'Single Player',
  'one-device': 'One device',
  'multi-device': 'Create a room',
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

type GameScreenProps = {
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
  account: ReactNode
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

function GameScreen({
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
  account,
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
}: GameScreenProps) {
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
            players={players.map((p) => ({ ...p, score: playerScore(session, p.id) }))}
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

export default App
