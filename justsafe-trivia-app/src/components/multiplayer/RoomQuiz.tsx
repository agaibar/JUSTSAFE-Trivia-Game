import { useEffect, useState } from 'react'
import { Info } from 'lucide-react'
import LeaveRoomDialog from '@/components/multiplayer/LeaveRoomDialog'
import RoomGameMenu from '@/components/multiplayer/RoomGameMenu'
import type { RoomGameProps } from '@/components/multiplayer/RoomTrivia'
import { useNow } from '@/hooks/useNow'
import { QuizTurnScreen } from '@/components/quiz/QuizTurnScreen'
import { quizResultPlayers } from '@/components/quiz/quizResults'
import QuizResultView from '@/components/views/QuizResultView'
import { roomRecord } from '@/history/gameRecord'
import { useRoomRecording } from '@/history/useLocalProfile'
import { BACK_FROM_AWAY_TEXT, refusalText, ROOM_TEXT } from '@/multiplayer/lobbyText'
import { quizViewFrom, secondsLeft } from '@/multiplayer/roomGame'
import { roomTurn } from '@/multiplayer/roomTurn'
import { getCategories } from '@/services/contentService'
import type { Category } from '@/types/question'

const SILENT_REFUSALS = ['stale_turn']

// The Quiz by turns on several devices (phase C5): the same Quiz screens as One device,
// rendered from the server's game — the players overview (the player answering marked,
// under the others on phones), the question, Confirm, the learning state and Next, then the
// results. Only the active player's device answers and goes on; the others watch the same
// screen. Next is always the active player's: nothing goes on by itself.
function RoomQuiz({ room, you, clockOffset, announcement, error, backFromAway, commands, menu, onLeave }: RoomGameProps) {
  const [confirming, setConfirming] = useState(false)
  const [categories, setCategories] = useState<Category[] | null>(null)
  useEffect(() => {
    void getCategories().then(setCategories)
  }, [])
  // The finished game joins this device's recent games (a player's device only).
  useRoomRecording(room, you, categories)

  const view = quizViewFrom(room, you)
  const now = useNow(view?.deadlineAt ?? view?.continueAt ?? null)
  if (!view || !categories) {
    return (
      <p role="status" className="text-muted-foreground">
        {ROOM_TEXT.loadingGame}
      </p>
    )
  }

  const left = secondsLeft(view.deadlineAt, now, clockOffset)
  const seconds = left === null ? null : Math.min(left, room.game?.time_per_question ?? left)
  const canAct = view.canAct && seconds !== 0
  const continueIn = secondsLeft(view.continueAt, now, clockOffset)
  const autoContinue =
    continueIn === null ? undefined : { secondsLeft: continueIn, onStay: view.canAct ? commands.hold : undefined }
  const showError = error && !SILENT_REFUSALS.includes(error)
  // Your turn / waiting, at a glance (a seated player's device only; not after the end).
  const turn = view.over ? null : roomTurn(room, you)

  return (
    // The Quiz's reading column, as on one device (the room's own layout is the wide one).
    <div className="mx-auto flex w-full max-w-3xl flex-1 flex-col gap-4 lg:max-w-6xl xl:max-w-7xl">
      <p aria-live="polite" className="sr-only">
        {announcement}
      </p>
      {backFromAway && (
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
      {view.over ? (
        <QuizResultView
          players={quizResultPlayers(view.session, view.planned, categories)}
          categories={categories}
          random={Math.random}
          review={roomRecord(room, you, categories, '')}
          onExit={onLeave}
        />
      ) : (
        <>
        {/* Another player's turn: this device's question is dimmed (index.css). */}
        <div data-turn={turn?.state === 'waiting' ? 'waiting' : undefined} className="flex flex-1 flex-col">
        <QuizTurnScreen
          session={view.session}
          bank={view.bank}
          categories={categories}
          secondsLeft={seconds}
          autoContinue={autoContinue}
          onAnswer={commands.answer}
          onContinue={commands.continueTurn}
          remote={{
            you: view.you,
            canAct,
            selectedOptionId: view.selectedOptionId,
            onSelect: commands.select,
            nextPlayerId: view.nextPlayerId,
            away: view.away,
          }}
        />
        </div>
        </>
      )}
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

export default RoomQuiz
