import { useEffect, useState } from 'react'
import { useAccessibility } from '@/accessibility/accessibilityContext'
import { speech } from '@/accessibility/speech'
import { useAccount } from '@/account/accountContext'
import { documentTitle, screenTitle } from '@/app/pageTitle'
import { useAppDialogs } from '@/app/useAppDialogs'
import { useFinishedGame } from '@/app/useFinishedGame'
import { useLocalGameTiming } from '@/app/useLocalGameTiming'
import { AccountAnnouncer } from '@/components/account/AccountEntry'
import { PlayerIdentity, PlayerLastGame, PlayerStatistics } from '@/components/home/PlayerSummary'
import EmailLinkPanel from '@/components/account/EmailLinkPanel'
import ProfilePanel, { type ProfileOpenTo } from '@/components/account/ProfilePanel'
import SaveNotice from '@/components/account/SaveNotice'
import SignInPanel from '@/components/account/SignInPanel'
import WelcomeEntryScreen from '@/components/account/WelcomeEntryScreen'
import type { SetupGameMode } from '@/components/game/GameModePicker'
import GameMenu from '@/components/game/GameMenu'
import LeaveGameDialog from '@/components/game/LeaveGameDialog'
import WelcomeMenu from '@/components/game/WelcomeMenu'
import AboutPanel from '@/components/info/AboutPanel'
import PrivacyPanel from '@/components/info/PrivacyPanel'
import HowToPlayPanel from '@/components/info/HowToPlayPanel'
import AppShell from '@/components/layout/AppShell'
import TriviaGame from '@/components/trivia/TriviaGame'
import { Button } from '@/components/ui/button'
import JoinRoomView from '@/components/views/JoinRoomView'
import QuizFlow, { type SetupVariant } from '@/components/views/QuizFlow'
import RoomView from '@/components/views/RoomView'
import { useWakeLock } from '@/hooks/useWakeLock'
import { useQuizSession } from '@/hooks/useQuizSession'
import { useTriviaSession } from '@/hooks/useTriviaSession'
import { withFirstPlayerDrawn } from '@/core/random'
import { useRoomFlow } from '@/multiplayer/useRoomFlow'
import type { QuizConfig } from '@/types/quiz'
import type { RoomMembership } from '@/types/room'
import { APP_TEXT, COMMON_TEXT } from '@/app/appText'
import UpdateNotice from '@/pwa/UpdateNotice'
import { ROLL_AUTO_CONTINUE_SECONDS } from '@/core/feedbackTiming'

// Home → Single Player → set-up → Quiz → Result, or Home → Multiplayer → One device →
// set-up (2–4 players) → the same Quiz with turns → Result per player. Multiplayer →
// Multiple devices → Create a room (set-up → lobby) or Join a room (code / link / QR →
// lobby); while in a room, its screens replace the rest. Single Player → set-up (Game mode: Trivia) → Trivia:
// while a Trivia game is on, its screens replace the Quiz flow. The previous
// single-category flow (useGameSession, gameEngine, ResultView) is kept in the code,
// unreachable, until a dedicated cleanup removes it.
//
// App decides which screen and which dialogs are shown; the rest is in its hooks: the
// dialogs and their pauses (useAppDialogs), the rooms (useRoomFlow), the local time
// (useLocalGameTiming), finished games (useFinishedGame), the tab title (pageTitle).
function App() {
  const quiz = useQuizSession()
  const { state } = quiz
  const trivia = useTriviaSession()
  const triviaSession = trivia.state.status === 'playing' ? trivia.state.session : null
  const { settings } = useAccessibility()
  const account = useAccount()
  const dialogs = useAppDialogs({ accountScreenOpen: account.screen !== null })
  // Outside a game: the home screen or the Multiplayer screen.
  const [homeScreen, setHomeScreen] = useState<'home' | 'multiplayer'>('home')
  // Home's last game, and its Last 10 games, open the Profile on them (cleared when the
  // Profile closes).
  const [profileOpenTo, setProfileOpenTo] = useState<ProfileOpenTo>(null)
  // Which set-up the Quiz uses: Single Player or Multiplayer · One device.
  const [setupVariant, setSetupVariant] = useState<SetupVariant>('single')
  // The game mode the set-up opens with: Trivia (the main game), or the Quiz again when
  // coming back from a Quiz's "Change settings".
  const [setupMode, setSetupMode] = useState<SetupGameMode>('trivia')
  // The settings of the Trivia just played, for its "Change settings" (2026-11-26).
  const [triviaSettings, setTriviaSettings] = useState<QuizConfig>()
  // The game ended (or this device left it) with the Menu open: nothing to return to.
  const room = useRoomFlow({ onGameEnded: dialogs.closeMenu })
  const { roomFlow, setRoomFlow, inRoom, inRoomGame } = room
  const enterRoom = (membership: RoomMembership) => {
    quiz.exit()
    room.enterRoom(membership)
  }
  const { saving, finishedRecord, playerOneName } = useFinishedGame({ trivia: trivia.state, quiz: state })

  const title = screenTitle({ entry: account.entry, triviaSession, roomFlow, quiz: state, homeScreen, setupVariant })
  useEffect(() => {
    document.title = documentTitle(title)
  }, [title])

  // An active round is where the game menu applies (not Welcome, set-up or the end).
  const inRound = triviaSession
    ? triviaSession.phase !== 'completed'
    : state.status === 'playing' && state.session.phase !== 'completed'
  const onWelcome = state.status === 'idle' && trivia.state.status === 'idle' && roomFlow === null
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
    dialogs.closeAll()
    account.openScreen(null)
    trivia.exit()
    quiz.exit()
    setRoomFlow(null)
    setHomeScreen('home')
  }
  // The logo: straight home outside a game; during one, ask first (nothing is lost
  // until the player confirms). In a room (lobby or started) too.
  const onLogo = () => (inRound || inRoom ? dialogs.setLeaveOpen(true) : goHome())
  // Every start and play again: inside the tap, so iOS allows the first question's
  // automatic reading; and the account that starts the game is the one it is saved to.
  const beginGame = () => {
    if (settings.autoReadQuestions) speech.prime()
    saving.gameStarted()
  }

  const quizSession = state.status === 'playing' ? state.session : null
  const { triviaTimer, quizTimer, triviaAutoContinue, quizAutoContinue } = useLocalGameTiming({
    trivia: { session: triviaSession, timeOut: trivia.timeOut, continueFrom: trivia.continueFrom },
    quiz: { session: quizSession, timeOut: quiz.timeOut, continueFrom: quiz.continueFrom },
    paused: dialogs.timerPaused,
  })

  // How to play, About and the account's forms: the same dialogs over Home and over the
  // Welcome screen.
  const sharedDialogs = (
    <>
      <HowToPlayPanel open={dialogs.infoPanel === 'how-to-play'} onOpenChange={(open) => !open && dialogs.closeInfoPanel()} />
      <AboutPanel open={dialogs.infoPanel === 'about'} onOpenChange={(open) => !open && dialogs.closeInfoPanel()} />
      <PrivacyPanel open={dialogs.infoPanel === 'privacy'} onOpenChange={(open) => !open && dialogs.closeInfoPanel()} />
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
        onOpenHowToPlay={dialogs.openHowToPlay}
        onOpenAbout={dialogs.openAbout}
        onOpenPrivacy={dialogs.openPrivacy}
      >
        {sharedDialogs}
      </WelcomeEntryScreen>
    )
  }

  return (
    <AppShell
      onOpenMenu={inRound || onWelcome || inRoomGame ? () => dialogs.setMenuOpen(true) : undefined}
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
            open: dialogs.isMenuOpen,
            onOpenChange: dialogs.setMenuOpen,
            onOpenAccessibility: dialogs.openAccessibility,
            onOpenHowToPlay: dialogs.openHowToPlay,
          }}
          // The room's Menu is not a pause: the game runs on the server.
          onGameActive={room.roomGameActive}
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
          // The time running out confirms the option selected (2026-12-15, replacing D9).
          onSelect={(optionId) => {
            if (trivia.state.status === 'playing') trivia.select(trivia.state.session, optionId)
          }}
          secondsLeft={triviaTimer.secondsLeft}
          autoContinue={triviaAutoContinue}
          rollAutoContinue={
            settings.rollAutoContinue ? { seconds: ROLL_AUTO_CONTINUE_SECONDS, paused: dialogs.timerPaused } : undefined
          }
          onPlayAgain={() => {
            if (trivia.state.status !== 'playing') return
            beginGame()
            // A new game: a new first player (the same players, order and numbers).
            trivia.start(withFirstPlayerDrawn(trivia.state.session.config, Math.random), trivia.state)
          }}
          // Back to the set-up this Trivia was started from, with its settings (2026-11-26).
          onChangeSettings={() => {
            if (trivia.state.status !== 'playing') return
            const { players, categoryIds, difficulty, timePerQuestion } = trivia.state.session.config
            setTriviaSettings({
              players,
              categoryIds,
              difficulty,
              timePerQuestion,
              questionsPerPlayer: quiz.lastConfig?.questionsPerPlayer ?? 5,
            })
            setSetupMode('trivia')
            trivia.exit()
          }}
          onExit={exitTrivia}
        />
      ) : trivia.state.status === 'error' ? (
        <div role="alert" className="flex flex-col items-start gap-4">
          <p>{APP_TEXT.startFailed}</p>
          <p className="text-sm text-muted-foreground">{trivia.state.message}</p>
          <Button variant="outline" size="touch" onClick={exitTrivia}>
            {COMMON_TEXT.backToStart}
          </Button>
        </div>
      ) : (
        <QuizFlow
          state={state}
          lastConfig={setupMode === 'trivia' && triviaSettings ? triviaSettings : quiz.lastConfig}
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
          onOpenHowToPlay={dialogs.openHowToPlay}
          onOpenAbout={dialogs.openAbout}
          onOpenPrivacy={dialogs.openPrivacy}
          player={{
            identity: <PlayerIdentity />,
            statistics: <PlayerStatistics />,
            lastGame: (
              <PlayerLastGame
                onOpenGame={(gameId) => {
                  setProfileOpenTo({ game: gameId })
                  account.openScreen('profile')
                }}
                onOpenRecent={() => {
                  setProfileOpenTo('recent')
                  account.openScreen('profile')
                }}
              />
            ),
          }}
          accountName={playerOneName}
          review={finishedRecord}
          onStart={(config) => {
            beginGame()
            quiz.start(config)
          }}
          onStartTrivia={(config) => {
            if (state.status !== 'setup') return
            beginGame()
            trivia.start(config, state)
          }}
          onAnswer={(optionId) => {
            if (!quizTimer.expired) quiz.dispatch({ type: 'ANSWER', optionId })
          }}
          onSelect={(optionId) => {
            if (state.status === 'playing') quiz.select(state.session, optionId)
          }}
          secondsLeft={quizTimer.secondsLeft}
          autoContinue={quizAutoContinue}
          onContinue={() => quiz.dispatch({ type: 'CONTINUE' })}
          onPlayAgain={() => {
            if (state.status !== 'playing') return
            beginGame()
            // A new game: a new first player (the same players, order and numbers).
            quiz.start(withFirstPlayerDrawn(state.session.config, Math.random))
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
          open={dialogs.isMenuOpen}
          onOpenChange={dialogs.setMenuOpen}
          onOpenHowToPlay={dialogs.openHowToPlay}
          onOpenAbout={dialogs.openAbout}
          onOpenPrivacy={dialogs.openPrivacy}
        />
      )}
      {inRound && (
        <GameMenu
          open={dialogs.isMenuOpen}
          onOpenChange={dialogs.setMenuOpen}
          onOpenAccessibility={dialogs.openAccessibility}
          onOpenHowToPlay={dialogs.openHowToPlay}
          onExit={() => {
            dialogs.setMenuOpen(false)
            if (triviaSession) exitTrivia()
            else quiz.exit()
          }}
        />
      )}
      <LeaveGameDialog open={dialogs.isLeaveOpen} onOpenChange={dialogs.setLeaveOpen} onExit={goHome} />
      {sharedDialogs}
      <ProfilePanel onSignedOut={goHome} openTo={profileOpenTo} onClosed={() => setProfileOpenTo(null)} />
      {saving.saveFailed && <SaveNotice onRetry={saving.retrySave} onDismiss={saving.dismissSaveFailure} />}
      {/* A new version of the app: offered on Home and Multiplayer only, never during a
          game, a set-up or in a room (nothing is ever reloaded under a game). */}
      {onWelcome && !saving.saveFailed && <UpdateNotice />}
    </AppShell>
  )
}

export default App
