import { useId, useRef, useState } from 'react'
import { ArrowLeft, Info } from 'lucide-react'
import OptionGroup from '@/components/accessibility/OptionGroup'
import TimeSlider from '@/components/quiz/TimeSlider'
import GameModePicker, { type SetupGameMode } from '@/components/game/GameModePicker'
import NameField from '@/components/multiplayer/NameField'
import CategoryChoice from '@/components/quiz/CategoryChoice'
import DifficultyChoice from '@/components/quiz/DifficultyChoice'
import { availabilityMessage, DIFFICULTY_LABELS, QUIZ_SETUP_DESCRIPTION } from '@/components/quiz/quizText'
import { TRIVIA_SETUP_DESCRIPTION_ONE_DEVICE, triviaAvailabilityMessage } from '@/components/trivia/triviaText'
import { Button } from '@/components/ui/button'
import { checkQuizAvailability } from '@/core/quiz/questionPlan'
import { cn } from '@/lib/utils'
import { useFocusOnMount } from '@/hooks/useFocusOnMount'
import {
  FACILITATOR_LABEL,
  FACILITATOR_MODE_DESCRIPTION,
  refusalText,
  ROOM_SETUP_TEXT,
  ROOM_TEXT,
  roomSetupSummary,
  SERVER_UNAVAILABLE,
  timeLabel,
} from '@/multiplayer/lobbyText'
import { ApiError } from '@/services/apiClient'
import { createRoom } from '@/services/roomsApi'
import type { Category, CategoryId, Question } from '@/types/question'
import { MAX_PLAYERS, QUESTIONS_PER_PLAYER_OPTIONS, type QuestionsPerPlayer, type QuizDifficulty } from '@/types/quiz'
import type { RoomConfigInput, RoomMembership, TimePerQuestion } from '@/types/room'
import { COMMON_TEXT } from '@/app/appText'
import { GAME_MODE_TEXT } from '@/components/game/gameText'

type RoomSetupViewProps = {
  categories: Category[]
  bank: Question[]
  // Signed in: the account's display name, suggested (still editable).
  accountName?: string
  onCreated: (membership: RoomMembership) => void
  onBack: () => void
}

const SEAT_OPTIONS = Array.from({ length: MAX_PLAYERS - 1 }, (_, i) => String(i + 2))


// Multiplayer · Multiple devices: the host sets up the game and creates the room. The same
// choices as One device (without the other players' names: each player types their own
// when joining), plus the time per question and Facilitator mode (B9: this device runs the
// session and does not play; every seat is for a player). Functional layout for phase C1.
// Facilitator mode is a special option of the room, not a game setting: it sits with the
// room's summary, under it (2026-11-20).
function RoomSetupView({ categories, bank, accountName, onCreated, onBack }: RoomSetupViewProps) {
  const headingRef = useFocusOnMount<HTMLHeadingElement>()
  const problemRef = useRef<HTMLParagraphElement>(null)
  const [name, setName] = useState(accountName ?? '')
  const [mode, setMode] = useState<SetupGameMode>('trivia')
  const [facilitated, setFacilitated] = useState(false)
  // Facilitator mode's explanation, shown on its "i" button.
  const [facilitatorInfo, setFacilitatorInfo] = useState(false)
  const facilitatorInfoId = useId()
  const [seats, setSeats] = useState(2)
  const [difficulty, setDifficulty] = useState<QuizDifficulty>('basic')
  const [time, setTime] = useState<TimePerQuestion>(null)
  const [questionsPerPlayer, setQuestionsPerPlayer] = useState<QuestionsPerPlayer>(5)
  const [categoryIds, setCategoryIds] = useState<CategoryId[]>(() => categories.map((c) => c.id))
  const [busy, setBusy] = useState(false)
  const [failure, setFailure] = useState<string | null>(null)
  // Create pressed without a name: from then on, phones and tablets show it at the field.
  const [nameTried, setNameTried] = useState(false)
  const nameRef = useRef<HTMLInputElement>(null)
  const trivia = mode === 'trivia'

  // The same check as on one device: the content must have questions for this game.
  const availability = checkQuizAvailability(bank, {
    categoryIds: trivia ? categories.map((c) => c.id) : categoryIds,
    difficulty,
  })
  // A facilitator may leave the name empty: the room then shows "Facilitator".
  const nameMissing = name.trim() === '' && !facilitated
  const problem = nameMissing
    ? ROOM_TEXT.nameMissing
    : trivia
      ? triviaAvailabilityMessage(availability)
      : availabilityMessage(availability)

  const create = async () => {
    // Never silently disabled: take the player to the explanation.
    if (problem) {
      // Phones and tablets (2026-11-25): a missing name is said in red at the field, which
      // takes the focus — the summary's line was easy to miss, so Create seemed to do nothing.
      if (nameMissing && window.matchMedia('(width < 64rem)').matches) {
        setNameTried(true)
        nameRef.current?.focus()
        return
      }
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
      setFailure(
        error instanceof ApiError && error.kind === 'rejected'
          ? refusalText(error.fields.code?.[0], error.fields.detail?.[0])
          : SERVER_UNAVAILABLE,
      )
      setBusy(false)
    }
  }

  return (
    // Large screens (2026-11-19, as the set-up on one device): Back on the title's row; on
    // the left your name, the game mode (side by side), then the options; "Your room" with
    // Create on the right, and Facilitator mode under it (2026-11-20). As on one device, the
    // title's row is over the options only, and "Your room" starts at the top of its column,
    // so Facilitator mode, with its explanation, has the column's height (2026-11-20).
    <section
      aria-labelledby="room-setup-title"
      className="mx-auto flex w-full max-w-7xl flex-col gap-6 max-lg:gap-4 lg:grid lg:grid-cols-[minmax(0,1fr)_18rem] lg:items-start lg:gap-x-8 lg:gap-y-4 xl:grid-cols-[minmax(0,1fr)_16rem] [@media(max-height:40rem)]:lg:gap-y-3"
    >
      {/* Phones and tablets (mobile review, 2026-11-24): Back on the title's row. */}
      <div className="flex flex-col items-start gap-4 max-lg:flex-row max-lg:items-center max-lg:gap-3 lg:col-start-1 lg:flex-row lg:items-center lg:gap-5">
        <Button variant="outline" onClick={onBack} className="h-auto min-h-12 gap-2 px-3 text-base">
          <ArrowLeft aria-hidden="true" className="size-5" />
          {COMMON_TEXT.back}
        </Button>
        <div className="flex flex-col gap-4 max-lg:min-w-0 max-sm:gap-0 sm:max-lg:gap-1 lg:flex-row lg:flex-wrap lg:items-baseline lg:gap-x-3 lg:gap-y-0.5">
          <h1
            id="room-setup-title"
            ref={headingRef}
            tabIndex={-1}
            className="text-2xl font-bold outline-none max-sm:leading-tight sm:text-3xl"
          >
            {ROOM_SETUP_TEXT.title}
          </h1>
          <p className="text-muted-foreground max-sm:sr-only">
            {ROOM_SETUP_TEXT.intro}
          </p>
        </div>
      </div>

      <div className="flex min-w-0 flex-col gap-6 max-lg:gap-4 lg:col-start-1 lg:gap-4 [@media(max-height:40rem)]:lg:gap-2.5">
        {/* Your name, and beside it (large screens) how many players: the room's people
            on one row, so the options come higher up (2026-11-20). */}
        <div className="grid min-w-0 grid-cols-[minmax(0,1fr)] gap-6 max-lg:gap-4 lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)] lg:items-start lg:gap-x-8">
          <NameField
            ref={nameRef}
            error={nameTried && nameMissing ? ROOM_TEXT.nameMissing : null}
            inlineHint
            value={name}
            onChange={setName}
            hint={
              facilitated ? ROOM_SETUP_TEXT.nameHintFacilitated : ROOM_SETUP_TEXT.nameHint
            }
          />
          <OptionGroup
            inlineHint
            compact
            legend={ROOM_SETUP_TEXT.players}
            hint={facilitated ? ROOM_SETUP_TEXT.playersHintFacilitated : ROOM_SETUP_TEXT.playersHint}
            options={SEAT_OPTIONS.map((value) => ({ value, label: value }))}
            value={String(seats)}
            onChange={(value) => setSeats(Number(value))}
            columns={3}
          />
        </div>

        {/* Each mode in one short line, as on one device (2026-11-20): the difference
            between them, not every rule — the full rule is on the room's waiting screen. */}
        {/* A little more air under the game mode (its selected card has a hard shadow), taken
            from above the categories, which follow the slider's marks (2026-11-23). */}
        <GameModePicker
          className="lg:mb-1.5"
          value={mode}
          onChange={setMode}
          inlineDescriptions
          descriptions={{ trivia: TRIVIA_SETUP_DESCRIPTION_ONE_DEVICE, quiz: QUIZ_SETUP_DESCRIPTION }}
        />

        {/* The game's options on one row from 1280px (the same columns as the set-up on one
            device: the difficulty's wide enough for its two levels on one row, the time's
            for its marks on one line): the Quiz's questions per player, difficulty and
            time, then the categories across the width, the four in a row; Trivia's
            difficulty and time. Two columns from 1024px. */}
        <div
          className={cn(
            'grid min-w-0 grid-cols-[minmax(0,1fr)] gap-6 lg:grid-cols-2 lg:items-start lg:gap-x-8 lg:gap-y-4 [@media(max-height:40rem)]:lg:gap-y-2.5',
            trivia ? 'xl:gap-x-6' : 'xl:grid-cols-[minmax(11rem,1fr)_minmax(20.5rem,1fr)_minmax(20.5rem,1fr)] xl:gap-x-6',
          )}
        >
        {!trivia && (
          <div className="min-w-0">
          <OptionGroup
            inlineHint
            compact
            legend={ROOM_SETUP_TEXT.questionsPerPlayer}
            options={QUESTIONS_PER_PLAYER_OPTIONS.map((n) => ({ value: String(n), label: String(n) }))}
            value={String(questionsPerPlayer)}
            onChange={(value) => setQuestionsPerPlayer(Number(value) as QuestionsPerPlayer)}
            columns={3}
          />
          </div>
        )}

        <div className="min-w-0">
          <DifficultyChoice value={difficulty} onChange={setDifficulty} inlineHint />
        </div>

        <div className="min-w-0">
          <TimeSlider value={time} onChange={setTime} />
        </div>

        {!trivia && (
          <div className="min-w-0 xl:col-span-3 xl:-mt-1.5">
            <CategoryChoice
              categories={categories}
              selected={categoryIds}
              onChange={setCategoryIds}
              error={categoryIds.length === 0 ? problem : null}
              inRow
              inlineHint
            />
          </div>
        )}
        </div>
      </div>

      {/* Large screens: "Your room" starts level with the room's first options
          (2026-11-23), as "Your game" on one device. */}
      <div className="flex flex-col gap-4 max-lg:gap-3 lg:sticky lg:top-4 lg:col-start-2 lg:row-start-2 [@media(max-height:40rem)]:lg:gap-3">
        {/* A short window (large screens): a little less air inside, so Facilitator mode
            and its explanation, when shown, fit under it (2026-11-20; 2026-11-23 less
            still: the air only, never the text). */}
        <div className="flex flex-col gap-4 rounded-2xl border-2 border-primary/40 bg-card p-5 max-lg:gap-2 max-lg:p-3 [@media(max-height:40rem)]:lg:gap-2 [@media(max-height:40rem)]:lg:p-3">
          <h2 className="text-lg font-semibold max-lg:sr-only">{ROOM_SETUP_TEXT.yourRoom}</h2>
          <div aria-live="polite" className="flex flex-col gap-1 [@media(max-height:40rem)]:lg:gap-0.5">
            <p className="text-lg font-semibold">
              {roomSetupSummary(trivia ? GAME_MODE_TEXT.trivia : GAME_MODE_TEXT.quiz, seats)}
            </p>
            <p className="text-muted-foreground">
              {DIFFICULTY_LABELS[difficulty]} · {timeLabel(time)}
            </p>
            {facilitated && <p className="text-muted-foreground">{ROOM_SETUP_TEXT.withFacilitator}</p>}
            {problem && (
              <p
                ref={problemRef}
                tabIndex={-1}
                // Said at the name field instead (phones and tablets), once Create was tried.
                className={cn('mt-2 flex items-start gap-2 font-semibold text-learning outline-none', nameTried && nameMissing && 'max-lg:sr-only')}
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
          <Button size="touch" className="w-full max-lg:h-12 sm:w-auto sm:self-start" onClick={create} disabled={busy}>
            {busy ? ROOM_SETUP_TEXT.creating : ROOM_SETUP_TEXT.create}
          </Button>
        </div>

        {/* Facilitator mode: an option of this room, not a game mode — with the room's
            summary, under it. One compact row (2026-11-23): a native checkbox, its state
            seen in its tick and its frame (solid once on, and "With a facilitator" in the
            room's summary), and an "i" button that shows what it means (a disclosure, as
            elsewhere in the app). The explanation is always the checkbox's description for
            screen readers, shown or not. */}
        <div
          className={cn(
            'flex flex-col rounded-2xl border-2 bg-card py-1.5 pr-1.5 pl-3',
            facilitated ? 'border-ink shadow-[0_3px_0_var(--ink)]' : 'border-dashed border-input',
          )}
        >
          {/* The name on one line beside the "i" in the 16rem column: little padding on the
              button's side (it has its own 44px round target). */}
          <div className="flex items-center gap-1">
            <label className="flex min-h-11 min-w-0 flex-1 cursor-pointer items-center gap-2.5 rounded-lg has-focus-visible:outline-3 has-focus-visible:outline-offset-2 has-focus-visible:outline-ring">
              <input
                type="checkbox"
                checked={facilitated}
                aria-describedby={facilitatorInfoId}
                onChange={(event) => setFacilitated(event.target.checked)}
                className="size-5 shrink-0 accent-primary focus-visible:outline-none"
              />
              <span className="text-lg font-bold">{ROOM_SETUP_TEXT.facilitatorMode}</span>
            </label>
            <button
              type="button"
              aria-expanded={facilitatorInfo}
              aria-controls={facilitatorInfoId}
              aria-label={ROOM_SETUP_TEXT.facilitatorInfo}
              onClick={() => setFacilitatorInfo((open) => !open)}
              className="grid size-11 shrink-0 place-items-center rounded-full text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-ring aria-expanded:bg-muted aria-expanded:text-foreground"
            >
              <Info aria-hidden="true" className="size-5" />
            </button>
          </div>
          <p id={facilitatorInfoId} hidden={!facilitatorInfo} className="pr-1.5 pb-1.5 text-base text-muted-foreground">
            {FACILITATOR_MODE_DESCRIPTION}
          </p>
        </div>
      </div>
    </section>
  )
}

export default RoomSetupView
