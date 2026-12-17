import { useEffect, useMemo, useState } from 'react'
import { useNow } from '@/hooks/useNow'
import { usePageVisible } from '@/hooks/usePageVisible'
import { useAccessibility } from '@/accessibility/accessibilityContext'
import { ROLL_AUTO_CONTINUE_SECONDS } from '@/core/feedbackTiming'
import { Info } from 'lucide-react'
import LeaveRoomDialog from '@/components/multiplayer/LeaveRoomDialog'
import RoomGameMenu from '@/components/multiplayer/RoomGameMenu'
import TriviaGame from '@/components/trivia/TriviaGame'
import { useRoomRecording } from '@/history/useLocalProfile'
import { BACK_FROM_AWAY_TEXT, refusalText, ROOM_TEXT } from '@/multiplayer/lobbyText'
import { secondsLeft, triviaViewFrom } from '@/multiplayer/roomGame'
import { getCategories } from '@/services/contentService'
import type { Category, CategoryId } from '@/types/question'
import type { RoomSnapshot } from '@/types/room'

export type RoomGameProps = {
  room: RoomSnapshot
  you: number
  // The server's clock minus this device's (ms), for the time left to answer.
  clockOffset: number
  // The latest change in the room, for screen readers.
  announcement: string
  // The server's refusal of this device's last command, if any.
  error: string | null
  // Back after being away too long: this player's turns were skipped meanwhile.
  backFromAway: boolean
  commands: {
    roll: () => void
    continueTurn: () => void
    hold: () => void
    choose: (categoryId: CategoryId) => void
    selectCategory: (categoryId: CategoryId) => void
    answer: (optionId: string) => void
    select: (optionId: string) => void
  }
  // The header's Menu (its open state lives in App, like the in-round menu's).
  menu: {
    open: boolean
    onOpenChange: (open: boolean) => void
    onOpenAccessibility: () => void
    onOpenHowToPlay: () => void
  }
  onLeave: () => void
}

// Refusals worth saying. A stale turn (a double tap, or an old screen) needs no words:
// this device already shows the newer state.
const SILENT_REFUSALS = ['stale_turn']

// Trivia on several devices (phase C2): the same Trivia screens as One device, rendered from
// the server's game. Only the active player's device has the controls; the others see the
// same screen and wait. The time left is seen as text and heard at a few moments.
// Leaving is in the header's Menu (Leave the game, then its confirmation), not a button
// on the game screen.
function RoomTrivia({
  room,
  you,
  clockOffset,
  announcement,
  error,
  backFromAway,
  commands,
  menu,
  onLeave,
}: RoomGameProps) {
  // This device pressed "See results" after the winning answer (each device on its own).
  const [resultsSeen, setResultsSeen] = useState(false)
  const { settings } = useAccessibility()
  const pageVisible = usePageVisible()
  const [confirming, setConfirming] = useState(false)
  const [categories, setCategories] = useState<Category[] | null>(null)
  useEffect(() => {
    void getCategories().then(setCategories)
  }, [])
  // The finished game joins this device's recent games (a player's device only).
  useRoomRecording(room, you, categories)

  // Built again only when the room changes, not on each tick of the clock below: the game
  // keeps the same objects between two messages (smoother die and screens, 2026-11-26).
  const view = useMemo(() => triviaViewFrom(room, you, resultsSeen), [room, you, resultsSeen])
  const now = useNow(view?.deadlineAt ?? view?.continueAt ?? null)
  if (!view || !categories) {
    return (
      <p role="status" className="text-muted-foreground">
        {ROOM_TEXT.loadingGame}
      </p>
    )
  }

  // Never more than the time per question (a clock read a moment ago would add some).
  const left = secondsLeft(view.deadlineAt, now, clockOffset)
  const seconds = left === null ? null : Math.min(left, room.game?.time_per_question ?? left)
  // At zero this device stops taking an answer; the server decides what happens.
  const canAct = view.canAct && seconds !== 0
  // After an answer, the room goes on by itself at the server's time, for every device at
  // once: this device only shows it. The active player may stay (HOLD); the others, and
  // the facilitator, have no control over it. No local timer ever continues a room.
  const continueIn = secondsLeft(view.continueAt, now, clockOffset)
  const autoContinue =
    continueIn === null ? undefined : { secondsLeft: continueIn, onStay: view.canAct ? commands.hold : undefined }
  const showError = error && !SILENT_REFUSALS.includes(error)

  return (
    <div className="flex flex-1 flex-col gap-4">
      {/* Changes in the room (the question screen says the time left). */}
      <p aria-live="polite" className="sr-only">
        {announcement}
      </p>
      {backFromAway && (
        // Heard once through the announcement above; seen until this player's turn.
        <p className="flex items-start gap-2 rounded-lg border-2 border-learning px-3 py-2 font-semibold">
          <Info aria-hidden="true" className="mt-1 size-5 shrink-0" />
          {BACK_FROM_AWAY_TEXT}
        </p>
      )}
      {showError && (
        <p role="alert" className="flex items-start gap-2 font-semibold text-learning">
          <Info aria-hidden="true" className="mt-1 size-5 shrink-0" />
          {refusalText(error)}
        </p>
      )}
      <TriviaGame
        session={view.session}
        bank={view.bank}
        categories={categories}
        remote={{
          you: view.you,
          canAct,
          nextPlayerId: view.nextPlayerId,
          selectedOptionId: view.selectedOptionId,
          selectedCategoryId: view.selectedCategoryId,
          away: view.away,
        }}
        secondsLeft={seconds}
        autoContinue={autoContinue}
        // This device's own step (as its Continue), so its own setting and pauses: the room's
        // Menu or a hidden page.
        rollAutoContinue={
          settings.rollAutoContinue
            ? { seconds: ROLL_AUTO_CONTINUE_SECONDS, paused: menu.open || !pageVisible }
            : undefined
        }
        onRoll={commands.roll}
        onContinue={() => (view.over ? setResultsSeen(true) : commands.continueTurn())}
        onChoose={commands.choose}
        onSelectCategory={commands.selectCategory}
        onAnswer={commands.answer}
        onSelect={commands.select}
        onExit={onLeave}
      />
      {!view.over && (
        <>
          <RoomGameMenu
            {...menu}
            onLeave={() => {
              menu.onOpenChange(false)
              setConfirming(true)
            }}
          />
          <LeaveRoomDialog kind="leave-game" open={confirming} onOpenChange={setConfirming} onConfirm={onLeave} />
        </>
      )}
    </div>
  )
}

export default RoomTrivia
