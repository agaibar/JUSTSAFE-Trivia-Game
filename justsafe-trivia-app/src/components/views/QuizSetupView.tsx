import { useMemo, useRef, useState } from 'react'
import { ArrowLeft, Info } from 'lucide-react'
import { useAccessibility } from '@/accessibility/accessibilityContext'
import OptionGroup from '@/components/accessibility/OptionGroup'
import GameModePicker, { type SetupGameMode } from '@/components/game/GameModePicker'
import CategoryChoice from '@/components/quiz/CategoryChoice'
import PlayerBadge from '@/components/quiz/PlayerBadge'
import { initialPlayerNames, NAME_MAX_LENGTH, PLAYER_ONE_SAVED, withAccountName } from '@/components/quiz/playerNames'
import {
  availabilityMessage,
  defaultPlayerName,
  DIFFICULTY_LABELS,
  PLAYERS_HINT,
  QUIZ_DESCRIPTION,
  summaryLines,
  timeLabel,
} from '@/components/quiz/quizText'
import {
  TRIVIA_DESCRIPTION,
  TRIVIA_DESCRIPTION_ONE_DEVICE,
  triviaAvailabilityMessage,
  triviaSummaryLines,
} from '@/components/trivia/triviaText'
import { Button } from '@/components/ui/button'
import { estimateQuizMinutes } from '@/core/quiz/duration'
import { checkQuizAvailability } from '@/core/quiz/questionPlan'
import { checkTriviaAvailability } from '@/core/trivia/triviaEngine'
import { useFocusOnMount } from '@/hooks/useFocusOnMount'
import type { Category, CategoryId, Question } from '@/types/question'
import {
  MAX_PLAYERS,
  QUESTIONS_PER_PLAYER_OPTIONS,
  TIME_PER_QUESTION_OPTIONS,
  type QuestionsPerPlayer,
  type QuizConfig,
  type QuizDifficulty,
  type TimePerQuestion,
} from '@/types/quiz'
import { DEFAULT_PARTS_PER_PIECE, type TriviaConfig } from '@/types/trivia'

type QuizSetupViewProps = {
  categories: Category[]
  bank: Question[]
  // The last configuration, when coming back to the set-up.
  initialConfig?: QuizConfig
  // The mode selected at first: Trivia, the main game, unless coming back from a Quiz.
  initialMode?: SetupGameMode
  // Shown while the development (mock) question set is in use.
  developmentContent: boolean
  // Single Player (one player) or Multiplayer · One device (2–4 players taking turns).
  // The same Quiz either way: only the players section differs.
  variant: 'single' | 'one-device'
  onStart: (config: QuizConfig) => void
  onStartTrivia?: (config: TriviaConfig) => void
  // Back one level (Home for Single Player, Multiplayer for One device).
  onBack: () => void
  // One device only: straight back to Home.
  onBackToStart?: () => void
  // Signed in: the account's display name, suggested for Player 1 (still editable); the
  // game is saved to that account.
  accountName?: string
  signedIn?: boolean
}

const MULTIPLAYER_COUNTS = Array.from({ length: MAX_PLAYERS - 1 }, (_, i) => String(i + 2))
const timeValue = (time: TimePerQuestion) => (time === null ? 'none' : String(time))

// Both games are available in Single Player and on One device.
// One page, in sections, like the Accessibility panel. Defaults allow starting
// straight away; the live summary shows the game that will be played.
function QuizSetupView({
  categories,
  bank,
  initialConfig,
  initialMode = 'trivia',
  developmentContent,
  variant,
  onStart,
  onStartTrivia,
  onBack,
  onBackToStart,
  accountName,
  signedIn = false,
}: QuizSetupViewProps) {
  const headingRef = useFocusOnMount<HTMLHeadingElement>()
  const problemRef = useRef<HTMLParagraphElement>(null)
  const { settings } = useAccessibility()
  const multiplayer = variant === 'one-device'
  const [mode, setMode] = useState<SetupGameMode>(initialMode)
  const trivia = mode === 'trivia'

  const [playerCount, setPlayerCount] = useState(multiplayer ? Math.max(2, initialConfig?.players.length ?? 2) : 1)
  // All four names are kept, so lowering and raising the count does not lose them.
  const [typedNames, setNames] = useState(() => initialPlayerNames(MAX_PLAYERS, initialConfig?.players, accountName))
  // The account's name may arrive after the set-up opened (the session was still being
  // checked): it fills Player 1 as long as nobody has typed a name there.
  const names = initialConfig ? typedNames : withAccountName(typedNames, accountName)

  const [questionsPerPlayer, setQuestionsPerPlayer] = useState<QuestionsPerPlayer>(
    initialConfig?.questionsPerPlayer ?? 5,
  )
  const [categoryIds, setCategoryIds] = useState<CategoryId[]>(
    initialConfig?.categoryIds ?? categories.map((c) => c.id),
  )
  const [difficulty, setDifficulty] = useState<QuizDifficulty>(initialConfig?.difficulty ?? 'basic')
  // No limit by default (D9); both games, both variants.
  const [time, setTime] = useState<TimePerQuestion>(initialConfig?.timePerQuestion ?? null)

  const config: QuizConfig = useMemo(
    () => ({
      players: names.slice(0, playerCount).map((name, i) => ({
        id: `p${i + 1}`,
        name: name.trim() || defaultPlayerName(i + 1),
      })),
      questionsPerPlayer,
      categoryIds,
      difficulty,
      timePerQuestion: time,
    }),
    [names, playerCount, questionsPerPlayer, categoryIds, difficulty, time],
  )
  // Trivia: the same players as the Quiz (one, or 2–4 on One device), every category,
  // only the difficulty to choose.
  const triviaConfig: TriviaConfig = useMemo(
    () => ({
      players: config.players,
      categoryIds: categories.map((c) => c.id),
      difficulty,
      partsPerPiece: DEFAULT_PARTS_PER_PIECE,
      timePerQuestion: time,
    }),
    [config.players, categories, difficulty, time],
  )

  const availability = trivia ? checkTriviaAvailability(bank, triviaConfig) : checkQuizAvailability(bank, config)
  const problem = trivia ? triviaAvailabilityMessage(availability) : availabilityMessage(availability)
  const summary = trivia
    ? triviaSummaryLines({
        players: playerCount,
        difficulty,
        totalCategories: categories.length,
        partsPerPiece: DEFAULT_PARTS_PER_PIECE,
      })
    : summaryLines({
        mode: 'Quiz',
        players: playerCount,
        questionsPerPlayer,
        difficulty,
        categories: categories.filter((c) => categoryIds.includes(c.id)),
        totalCategories: categories.length,
        duration: estimateQuizMinutes(playerCount * questionsPerPlayer, settings.autoReadQuestions),
      })

  const start = () => {
    // Never silently disabled: take the player to the explanation.
    if (!availability.ok) problemRef.current?.focus()
    else if (trivia) onStartTrivia?.(triviaConfig)
    else onStart(config)
  }

  return (
    // Phones: one column. Desktop: the options on the left, "Your game" with Start on the
    // right (sticky), so the whole set-up is seen at once on a wide screen.
    <section
      aria-labelledby="setup-title"
      className="mx-auto flex w-full max-w-6xl flex-col gap-8 lg:grid lg:grid-cols-[minmax(0,1fr)_minmax(20rem,24rem)] lg:items-start lg:gap-x-12"
    >
      <div className="flex flex-col items-start gap-4 lg:col-span-2">
        <Button variant="outline" onClick={onBack} className="h-auto min-h-12 gap-2 px-3 text-base">
          <ArrowLeft aria-hidden="true" className="size-5" />
          Back
        </Button>
        <h1 id="setup-title" ref={headingRef} tabIndex={-1} className="text-2xl font-bold outline-none sm:text-3xl">
          {multiplayer ? 'One device' : 'Single Player'}
        </h1>
        <p className="text-muted-foreground">{multiplayer ? 'Multiplayer · Set up your game.' : 'Set up your game.'}</p>
        {developmentContent && (
          <p className="flex items-start gap-2 rounded-lg border border-dashed border-input px-3 py-2 text-sm text-muted-foreground">
            <Info aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
            Development version: practice questions, not the JUSTSAFE question bank.
          </p>
        )}
      </div>

      <div className="flex min-w-0 flex-col gap-8">
        <GameModePicker
          value={mode}
          onChange={setMode}
          descriptions={{
            trivia: multiplayer ? TRIVIA_DESCRIPTION_ONE_DEVICE : TRIVIA_DESCRIPTION,
            quiz: QUIZ_DESCRIPTION,
          }}
        />

        {multiplayer && (
          <>
            <OptionGroup
              legend="Players"
              hint={PLAYERS_HINT}
              options={MULTIPLAYER_COUNTS.map((value) => ({
                value,
                label: value,
              }))}
              value={String(playerCount)}
              onChange={(value) => setPlayerCount(Number(value))}
              columns={3}
            />
            <fieldset className="flex min-w-0 flex-col gap-3">
              <legend className="text-lg font-semibold">Player names</legend>
              {names.slice(0, playerCount).map((name, i) => {
                // Signed in: Player 1 is the account holder, whose results are saved.
                const holderHint = i === 0 && signedIn
                return (
                  <div key={i} className="flex flex-col gap-1">
                    <label className="flex flex-col gap-1">
                      <span className="flex items-center gap-2 text-base">
                        <PlayerBadge number={i + 1} />
                        {defaultPlayerName(i + 1)} name
                      </span>
                      <input
                        type="text"
                        value={name}
                        maxLength={NAME_MAX_LENGTH}
                        autoComplete="off"
                        aria-describedby={holderHint ? 'player-1-account' : undefined}
                        onChange={(e) => setNames((prev) => prev.map((n, j) => (j === i ? e.target.value : n)))}
                        className="min-h-12 w-full rounded-xl border-2 border-input bg-card px-4 py-2 outline-none focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-ring"
                      />
                    </label>
                    {holderHint && (
                      <p id="player-1-account" className="text-base text-muted-foreground">
                        {PLAYER_ONE_SAVED}
                      </p>
                    )}
                  </div>
                )
              })}
            </fieldset>
          </>
        )}

        {/* Trivia lasts until the Kit is complete and always plays every category. */}
        {!trivia && (
          <>
            <OptionGroup
              legend={multiplayer ? 'Questions per player' : 'Questions'}
              options={QUESTIONS_PER_PLAYER_OPTIONS.map((n) => ({
                value: String(n),
                label: String(n),
              }))}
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
          options={TIME_PER_QUESTION_OPTIONS.map((t) => ({
            value: timeValue(t),
            label: t === null ? 'No limit' : `${t} seconds`,
          }))}
          value={timeValue(time)}
          onChange={(value) => setTime(value === 'none' ? null : (Number(value) as TimePerQuestion))}
        />
      </div>

      <div className="flex flex-col gap-4 lg:sticky lg:top-6">
        {/* A V5.2 game card: the game that will be played, and Start. */}
        <div className="card-game flex flex-col gap-4 p-5">
          <h2 className="eyebrow text-muted-foreground">Your game</h2>
          {/* Live: screen readers hear every change of the configuration. */}
          <div aria-live="polite" className="flex flex-col gap-1">
            <p className="text-lg font-semibold">{summary.main}</p>
            <p className="text-muted-foreground">{summary.detail}</p>
            <p className="text-muted-foreground">{timeLabel(time)}</p>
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
          </div>
          <Button size="touch" className="w-full sm:w-auto sm:self-start" onClick={start}>
            {trivia ? 'Start Trivia' : 'Start Quiz'}
          </Button>
        </div>

        {onBackToStart && (
          <Button size="touch" variant="outline" className="w-full sm:w-auto sm:self-start" onClick={onBackToStart}>
            Back to start
          </Button>
        )}
      </div>
    </section>
  )
}

export default QuizSetupView
