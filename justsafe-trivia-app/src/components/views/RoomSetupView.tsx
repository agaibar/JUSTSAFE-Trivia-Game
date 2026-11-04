import { useRef, useState } from 'react'
import { ArrowLeft, Info } from 'lucide-react'
import OptionGroup from '@/components/accessibility/OptionGroup'
import GameModePicker, { type SetupGameMode } from '@/components/game/GameModePicker'
import NameField from '@/components/multiplayer/NameField'
import CategoryChoice from '@/components/quiz/CategoryChoice'
import { availabilityMessage, DIFFICULTY_LABELS, QUIZ_DESCRIPTION } from '@/components/quiz/quizText'
import { TRIVIA_DESCRIPTION_ONE_DEVICE, triviaAvailabilityMessage } from '@/components/trivia/triviaText'
import { Button } from '@/components/ui/button'
import { checkQuizAvailability } from '@/core/quiz/questionPlan'
import { cn } from '@/lib/utils'
import { useFocusOnMount } from '@/hooks/useFocusOnMount'
import {
  FACILITATOR_LABEL,
  FACILITATOR_MODE_DESCRIPTION,
  refusalText,
  SERVER_UNAVAILABLE,
  timeLabel,
} from '@/multiplayer/lobbyText'
import { ApiError } from '@/services/apiClient'
import { createRoom } from '@/services/roomsApi'
import type { Category, CategoryId, Question } from '@/types/question'
import { MAX_PLAYERS, QUESTIONS_PER_PLAYER_OPTIONS, type QuestionsPerPlayer, type QuizDifficulty } from '@/types/quiz'
import { TIME_PER_QUESTION_OPTIONS, type RoomConfigInput, type RoomMembership, type TimePerQuestion } from '@/types/room'

type RoomSetupViewProps = {
  categories: Category[]
  bank: Question[]
  // Signed in: the account's display name, suggested (still editable).
  accountName?: string
  onCreated: (membership: RoomMembership) => void
  onBack: () => void
}

const SEAT_OPTIONS = Array.from({ length: MAX_PLAYERS - 1 }, (_, i) => String(i + 2))
const timeValue = (time: TimePerQuestion) => (time === null ? 'none' : String(time))

// Multiplayer · Multiple devices: the host sets up the game and creates the room. The same
// choices as One device (without the other players' names: each player types their own
// when joining), plus the time per question and Facilitator mode (B9: this device runs the
// session and does not play; every seat is for a player). Functional layout for phase C1.
function RoomSetupView({ categories, bank, accountName, onCreated, onBack }: RoomSetupViewProps) {
  const headingRef = useFocusOnMount<HTMLHeadingElement>()
  const problemRef = useRef<HTMLParagraphElement>(null)
  const [name, setName] = useState(accountName ?? '')
  const [mode, setMode] = useState<SetupGameMode>('trivia')
  const [facilitated, setFacilitated] = useState(false)
  const [seats, setSeats] = useState(2)
  const [difficulty, setDifficulty] = useState<QuizDifficulty>('basic')
  const [time, setTime] = useState<TimePerQuestion>(null)
  const [questionsPerPlayer, setQuestionsPerPlayer] = useState<QuestionsPerPlayer>(5)
  const [categoryIds, setCategoryIds] = useState<CategoryId[]>(() => categories.map((c) => c.id))
  const [busy, setBusy] = useState(false)
  const [failure, setFailure] = useState<string | null>(null)
  const trivia = mode === 'trivia'

  // The same check as on one device: the content must have questions for this game.
  const availability = checkQuizAvailability(bank, {
    categoryIds: trivia ? categories.map((c) => c.id) : categoryIds,
    difficulty,
  })
  // A facilitator may leave the name empty: the room then shows "Facilitator".
  const nameMissing = name.trim() === '' && !facilitated
  const problem = nameMissing
    ? 'Enter your name.'
    : trivia
      ? triviaAvailabilityMessage(availability)
      : availabilityMessage(availability)

  const create = async () => {
    // Never silently disabled: take the player to the explanation.
    if (problem) {
      problemRef.current?.focus()
      return
    }
    const config: RoomConfigInput = trivia
      ? { game_type: 'trivia', seats, difficulty, time_per_question: time, facilitated }
      : {
          game_type: 'quiz',
          seats,
          difficulty,
          time_per_question: time,
          facilitated,
          questions_per_player: questionsPerPlayer,
          category_ids: categoryIds,
        }
    setBusy(true)
    setFailure(null)
    try {
      onCreated(await createRoom(name.trim() || FACILITATOR_LABEL, config))
    } catch (error) {
      setFailure(error instanceof ApiError && error.kind === 'rejected' ? refusalText(undefined) : SERVER_UNAVAILABLE)
      setBusy(false)
    }
  }

  return (
    <section
      aria-labelledby="room-setup-title"
      className="mx-auto flex w-full max-w-6xl flex-col gap-8 lg:grid lg:grid-cols-[minmax(0,1fr)_minmax(20rem,24rem)] lg:items-start lg:gap-x-12"
    >
      <div className="flex flex-col items-start gap-4 lg:col-span-2">
        <Button variant="outline" onClick={onBack} className="h-auto min-h-12 gap-2 px-3 text-base">
          <ArrowLeft aria-hidden="true" className="size-5" />
          Back
        </Button>
        <h1
          id="room-setup-title"
          ref={headingRef}
          tabIndex={-1}
          className="text-2xl font-bold outline-none sm:text-3xl"
        >
          Create a room
        </h1>
        <p className="text-muted-foreground">
          Multiplayer · Multiple devices. Set up the game; the other players join from their own device.
        </p>
      </div>

      <div className="flex min-w-0 flex-col gap-8">
        <NameField
          value={name}
          onChange={setName}
          hint={
            facilitated ? 'Optional. Shown to the players next to "Facilitator".' : 'Shown to the other players.'
          }
        />

        <GameModePicker
          value={mode}
          onChange={setMode}
          descriptions={{ trivia: TRIVIA_DESCRIPTION_ONE_DEVICE, quiz: QUIZ_DESCRIPTION }}
        />

        {/* Facilitator mode: an option of this room, not a game mode. A native checkbox
            whose description is part of its label. */}
        <label
          className={cn(
            'flex cursor-pointer items-start gap-3 rounded-2xl border-2 bg-card px-4 py-3 has-focus-visible:outline-3 has-focus-visible:outline-offset-2 has-focus-visible:outline-ring',
            facilitated ? 'border-ink shadow-[0_3px_0_var(--ink)]' : 'border-input hover:bg-muted',
          )}
        >
          <input
            type="checkbox"
            checked={facilitated}
            onChange={(event) => setFacilitated(event.target.checked)}
            className="mt-1 size-5 shrink-0 accent-primary focus-visible:outline-none"
          />
          <span className="flex min-w-0 flex-col gap-0.5">
            <span className="text-lg font-bold">Facilitator mode</span>
            <span className="text-base text-muted-foreground">{FACILITATOR_MODE_DESCRIPTION}</span>
          </span>
        </label>

        <OptionGroup
          legend="Players"
          hint={
            facilitated
              ? 'Not counting you: you do not play. The game starts when every player has joined.'
              : 'You included. The game starts when everyone has joined.'
          }
          options={SEAT_OPTIONS.map((value) => ({ value, label: value }))}
          value={String(seats)}
          onChange={(value) => setSeats(Number(value))}
          columns={3}
        />

        {!trivia && (
          <>
            <OptionGroup
              legend="Questions per player"
              options={QUESTIONS_PER_PLAYER_OPTIONS.map((n) => ({ value: String(n), label: String(n) }))}
              value={String(questionsPerPlayer)}
              onChange={(value) => setQuestionsPerPlayer(Number(value) as QuestionsPerPlayer)}
              columns={3}
            />
            <CategoryChoice
              categories={categories}
              selected={categoryIds}
              onChange={setCategoryIds}
              error={categoryIds.length === 0 ? problem : null}
            />
          </>
        )}

        <OptionGroup
          legend="Difficulty"
          options={(['basic', 'challenge', 'both'] as QuizDifficulty[]).map((value) => ({
            value,
            label: DIFFICULTY_LABELS[value],
          }))}
          value={difficulty}
          onChange={setDifficulty}
        />

        <OptionGroup
          legend="Time per question"
          // Phase C1 stores the choice; the countdown itself arrives in phase C3.
          hint="Development version: saved with the room; the countdown comes in a later step."
          options={TIME_PER_QUESTION_OPTIONS.map((t) => ({
            value: timeValue(t),
            label: t === null ? 'No limit' : `${t} seconds`,
          }))}
          value={timeValue(time)}
          onChange={(value) => setTime(value === 'none' ? null : (Number(value) as TimePerQuestion))}
        />
      </div>

      <div className="flex flex-col gap-4 lg:sticky lg:top-6">
        <div className="flex flex-col gap-4 rounded-2xl border-2 border-primary/40 bg-card p-5">
          <h2 className="text-lg font-semibold">Your room</h2>
          <div aria-live="polite" className="flex flex-col gap-1">
            <p className="text-lg font-semibold">
              {trivia ? 'Trivia' : 'Quiz'} · {seats} players
            </p>
            <p className="text-muted-foreground">
              {DIFFICULTY_LABELS[difficulty]} · {timeLabel(time)}
            </p>
            {facilitated && <p className="text-muted-foreground">With a facilitator: you don't play</p>}
            {problem && (
              <p
                ref={problemRef}
                tabIndex={-1}
                className="mt-2 flex items-start gap-2 font-semibold text-learning outline-none"
              >
                <Info aria-hidden="true" className="mt-1 size-5 shrink-0" />
                {problem}
              </p>
            )}
            {failure && (
              <p role="alert" className="mt-2 font-semibold text-learning">
                {failure}
              </p>
            )}
          </div>
          <Button size="touch" className="w-full sm:w-auto sm:self-start" onClick={create} disabled={busy}>
            {busy ? 'Creating the room…' : 'Create room'}
          </Button>
        </div>
      </div>
    </section>
  )
}

export default RoomSetupView
