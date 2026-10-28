import { useEffect, useState } from 'react'
import { Info, LogOut } from 'lucide-react'
import LeaveRoomDialog from '@/components/multiplayer/LeaveRoomDialog'
import TriviaGame from '@/components/trivia/TriviaGame'
import { Button } from '@/components/ui/button'
import { refusalText } from '@/multiplayer/lobbyText'
import { secondsLeft, timeAnnouncement, timeLeftText, triviaViewFrom } from '@/multiplayer/roomGame'
import { getCategories } from '@/services/contentService'
import type { Category, CategoryId } from '@/types/question'
import type { RoomSnapshot } from '@/types/room'

type RoomTriviaProps = {
  room: RoomSnapshot
  you: number
  // The server's clock minus this device's (ms), for the time left to answer.
  clockOffset: number
  // The latest change in the room, for screen readers.
  announcement: string
  // The server's refusal of this device's last command, if any.
  error: string | null
  commands: {
    roll: () => void
    continueTurn: () => void
    choose: (categoryId: CategoryId) => void
    answer: (optionId: string) => void
  }
  onLeave: () => void
}

// Refusals worth saying. A stale turn (a double tap, or an old screen) needs no words:
// this device already shows the newer state.
const SILENT_REFUSALS = ['stale_turn']

// Trivia on several devices (phase C2): the same Trivia screens as One device, rendered from
// the server's game. Only the active player's device has the controls; the others see the
// same screen and wait. The time left is seen as text and heard at a few moments.
function RoomTrivia({ room, you, clockOffset, announcement, error, commands, onLeave }: RoomTriviaProps) {
  // This device pressed "See results" after the winning answer (each device on its own).
  const [resultsSeen, setResultsSeen] = useState(false)
  const [confirming, setConfirming] = useState(false)
  const [categories, setCategories] = useState<Category[] | null>(null)
  useEffect(() => {
    void getCategories().then(setCategories)
  }, [])

  const view = triviaViewFrom(room, you, resultsSeen)
  const now = useNow(view?.deadlineAt ?? null)
  if (!view || !categories) {
    return (
      <p role="status" className="text-muted-foreground">
        Loading the game…
      </p>
    )
  }

  // Never more than the time per question (a clock read a moment ago would add some).
  const left = secondsLeft(view.deadlineAt, now, clockOffset)
  const seconds = left === null ? null : Math.min(left, room.game?.time_per_question ?? left)
  // At zero this device stops taking an answer; the server decides what happens.
  const canAct = view.canAct && seconds !== 0
  const showError = error && !SILENT_REFUSALS.includes(error)

  return (
    <div className="flex flex-col gap-4">
      {/* Changes in the room, and the time left at 30, 10 and 5 seconds. */}
      <p aria-live="polite" className="sr-only">
        {announcement}
      </p>
      <p aria-live="assertive" className="sr-only">
        {timeAnnouncement(seconds)}
      </p>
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
          timeLeft: seconds === null ? undefined : timeLeftText(seconds),
          timedOut: view.timedOut,
        }}
        onRoll={commands.roll}
        onContinue={() => (view.over ? setResultsSeen(true) : commands.continueTurn())}
        onChoose={commands.choose}
        onAnswer={commands.answer}
        onExit={onLeave}
      />
      {!view.over && (
        <>
          <Button
            variant="outline"
            size="touch"
            className="w-full gap-2 sm:w-auto sm:self-start"
            onClick={() => setConfirming(true)}
          >
            <LogOut aria-hidden="true" className="size-5" />
            Leave the game
          </Button>
          <LeaveRoomDialog kind="leave-game" open={confirming} onOpenChange={setConfirming} onConfirm={onLeave} />
        </>
      )}
    </div>
  )
}

const TICK_MS = 250

// The current time while there is a deadline (the countdown): read again at once for each
// new deadline, then a few times a second. Without one, it is not refreshed.
function useNow(deadline: string | null): number {
  const [now, setNow] = useState(() => Date.now())
  useEffect(() => {
    if (deadline === null) return
    const tick = () => setNow(Date.now())
    const first = setTimeout(tick, 0)
    const timer = setInterval(tick, TICK_MS)
    return () => {
      clearTimeout(first)
      clearInterval(timer)
    }
  }, [deadline])
  return now
}

export default RoomTrivia
