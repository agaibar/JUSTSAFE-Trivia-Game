import { useMemo, useRef, useState } from 'react'
import { ArrowLeft, Info } from 'lucide-react'
import { useAccessibility } from '@/accessibility/accessibilityContext'
import OptionGroup from '@/components/accessibility/OptionGroup'
import TimeSlider from '@/components/quiz/TimeSlider'
import GameModePicker, { type SetupGameMode } from '@/components/game/GameModePicker'
import PreGameView from '@/components/game/PreGameView'
import GameStartIntro from '@/components/multiplayer/GameStartIntro'
import { preGameContent } from '@/components/game/preGameText'
import { INLINE_HINT } from '@/components/accessibility/inlineHint'
import CategoryChoice from '@/components/quiz/CategoryChoice'
import DifficultyChoice from '@/components/quiz/DifficultyChoice'
import PlayerBadge from '@/components/quiz/PlayerBadge'
import { initialPlayerNames, NAME_MAX_LENGTH, withAccountName } from '@/components/quiz/playerNames'
import {
  availabilityMessage,
  defaultPlayerName,
  playerNameLabel,
  PLAYERS_HINT,
  QUIZ_SETUP_DESCRIPTION,
  SETUP_TEXT,
  summaryLines,
  timeLabel,
} from '@/components/quiz/quizText'
import {
  TRIVIA_SETUP_DESCRIPTION,
  TRIVIA_SETUP_DESCRIPTION_ONE_DEVICE,
  triviaAvailabilityMessage,
  triviaSummaryLines,
} from '@/components/trivia/triviaText'
import StickyAction from '@/components/game/StickyAction'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'
import { estimateQuizMinutes } from '@/core/quiz/duration'
import { checkQuizAvailability } from '@/core/quiz/questionPlan'
import { drawFirstPlayer, drawPlayerColors, turnOrder } from '@/core/random'
import { checkTriviaAvailability } from '@/core/trivia/triviaEngine'
import { useFocusOnMount } from '@/hooks/useFocusOnMount'
import type { Category, CategoryId, Question } from '@/types/question'
import {
  MAX_PLAYERS,
  type PlayerColor,
  QUESTIONS_PER_PLAYER_OPTIONS,
  type QuestionsPerPlayer,
  type QuizConfig,
  type QuizDifficulty,
  type TimePerQuestion,
} from '@/types/quiz'
import { DEFAULT_PARTS_PER_PIECE, type TriviaConfig } from '@/types/trivia'
import { COMMON_TEXT } from '@/app/appText'
import { GAME_MODE_TEXT } from '@/components/game/gameText'

type QuizSetupViewProps = {
  categories: Category[]
  bank: Question[]
  // The last configuration, when coming back to the set-up.
  initialConfig?: QuizConfig
  // The mode selected at first: Trivia, the main game, unless coming back from a Quiz.
  initialMode?: SetupGameMode
  // Single Player (one player) or Multiplayer · One device (2–4 players taking turns).
  // The same Quiz either way: only the players section differs.
  variant: 'single' | 'one-device'
  onStart: (config: QuizConfig) => void
  onStartTrivia?: (config: TriviaConfig) => void
  // Back one level (Home for Single Player, Multiplayer for One device).
  onBack: () => void
  // Signed in: the account's display name, suggested for Player 1 (still editable); the
  // game is saved to that account.
  accountName?: string
}

const MULTIPLAYER_COUNTS = Array.from({ length: MAX_PLAYERS - 1 }, (_, i) => String(i + 2))

// From 1280px with the standard text: where each option sits in the three columns
// (2026-11-20). One device: the players, their names beside them over two columns; then
// one row of the game's options — the questions per player (the Quiz), the difficulty and
// the time — aligned at their top; then the Quiz's categories. Larger text keeps two
// columns in reading order (LARGE): roomier, scrolling if it must, never crowded.
const PLACE = {
  players: 'min-w-0 xl:standard-text:col-start-1 xl:standard-text:row-start-1',
  names: 'xl:standard-text:col-span-2 xl:standard-text:col-start-2 xl:standard-text:row-start-1',
  questions: 'xl:standard-text:col-start-1 xl:standard-text:row-start-2',
  difficulty: 'xl:standard-text:col-start-2 xl:standard-text:row-start-2',
  time: 'xl:standard-text:col-start-3 xl:standard-text:row-start-2',
} as const

// Large and Extra large text, from 1024px: the time slider and the categories across both
// columns (the slider's marks and the four tiles get the width).
const LARGE_FULL_ROW = 'large-text:lg:col-span-2'


// From 1024px (2026-11-20): the air between the title, the game mode and the options grows
// with the window's height, so a set-up with room to spare is spread over the window
// instead of packed at its top — never more than a short window has room for:
// - airy (12 to 32px): Single Player Quiz, One device Trivia;
// - roomy (16 to 72px): Single Player Trivia, the shortest set-up.
// One device Quiz, the tallest, is a little less airy from 1280px (3.5svh, 2026-11-23: the
// game mode's legend has its own line), and 10px apart on a short window.
const ROW_GAP = {
  airy: 'lg:gap-y-[clamp(0.75rem,5svh,2rem)]',
  // One device Quiz: the same air once its options take one row (from 1280px).
  airyWide: 'xl:gap-y-[clamp(0.75rem,3.5svh,2rem)]',
  roomy: 'lg:gap-y-[clamp(1rem,11svh,4.5rem)]',
  tight: '[@media(max-height:40rem)]:lg:gap-y-2.5',
} as const

// Both games are available in Single Player and on One device.
// One page, in sections, like the Accessibility panel. Defaults allow starting
// straight away; the live summary shows the game that will be played.
function QuizSetupView({
  categories,
  bank,
  initialConfig,
  initialMode = 'trivia',
  variant,
  onStart,
  onStartTrivia,
  onBack,
  accountName,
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

  // Who plays first (Trivia and the Quiz), drawn as the pre-game screen opens (it says
  // who), for each game; the players keep their order and numbers.
  const [firstPlayerIndex, setFirstPlayerIndex] = useState(0)
  // Each player's identity colour (several players), drawn at the same moment, once for the
  // game: it lives in the configuration, so every screen of the game shows the same.
  const [colors, setColors] = useState<(PlayerColor | undefined)[]>([])
  const config: QuizConfig = useMemo(
    () => ({
      players: names.slice(0, playerCount).map((name, i) => ({
        id: `p${i + 1}`,
        name: name.trim() || defaultPlayerName(i + 1),
        ...(playerCount > 1 && colors[i] && { color: colors[i] }),
      })),
      questionsPerPlayer,
      categoryIds,
      difficulty,
      timePerQuestion: time,
      firstPlayerIndex: Math.min(firstPlayerIndex, playerCount - 1),
    }),
    [names, playerCount, questionsPerPlayer, categoryIds, difficulty, time, firstPlayerIndex, colors],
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
      firstPlayerIndex: config.firstPlayerIndex,
    }),
    [config.players, categories, difficulty, time, config.firstPlayerIndex],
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
        mode: GAME_MODE_TEXT.quiz,
        players: playerCount,
        questionsPerPlayer,
        difficulty,
        categories: categories.filter((c) => categoryIds.includes(c.id)),
        totalCategories: categories.length,
        duration: estimateQuizMinutes(playerCount * questionsPerPlayer, settings.autoReadQuestions),
      })

  // Start shows the pre-game screen (2026-11-20); its Start game starts the game. The
  // set-up stays mounted (hidden) meanwhile, so Back finds every choice as it was.
  const [ready, setReady] = useState(false)
  const startRef = useRef<HTMLButtonElement>(null)

  const start = () => {
    // Never silently disabled: take the player to the explanation.
    if (!availability.ok) problemRef.current?.focus()
    else {
      setFirstPlayerIndex(drawFirstPlayer(config.players.length, Math.random))
      setColors(drawPlayerColors(config.players.length, Math.random))
      setReady(true)
      window.scrollTo(0, 0)
    }
  }
  // The vertical air on large screens (ROW_GAP).
  const rowGap = multiplayer && !trivia ? cn(ROW_GAP.airyWide, ROW_GAP.tight) : ROW_GAP[trivia && !multiplayer ? 'roomy' : 'airy']
  const startGame = () => {
    if (trivia) onStartTrivia?.(triviaConfig)
    else onStart(config)
  }
  // Several players (2026-11-26): Start game first draws the order, in a modal over the
  // pre-game screen (the same draw as on several devices), then the game starts by itself.
  // The order shown is the one the game plays (firstPlayerIndex, drawn on Start).
  const [drawing, setDrawing] = useState(false)
  const backToSetup = () => {
    setReady(false)
    setDrawing(false)
    // Focus returns to the Start that opened the pre-game screen.
    requestAnimationFrame(() => startRef.current?.focus())
  }

  return (
    <>
    {ready && (
      <PreGameView
        mode={mode}
        content={preGameContent({
          mode,
          players: config.players,
          partsPerPiece: DEFAULT_PARTS_PER_PIECE,
          questionsPerPlayer,
          categories: categories.filter((c) => categoryIds.includes(c.id)).map((c) => c.name),
          totalCategories: categories.length,
        })}
        // Who plays, in the set-up's order: the order of play is revealed by the draw.
        players={config.players}
        summary={[summary.main, timeLabel(time)]}
        onStart={multiplayer ? () => setDrawing(true) : startGame}
        onBack={backToSetup}
      />
    )}
    {ready && drawing && (
      <GameStartIntro
        order={turnOrder(config.players, config.firstPlayerIndex).map((p) => ({
          id: p.id,
          name: p.name,
          color: p.color ?? 'blue',
        }))}
        startsAt={null}
        clockOffset={0}
        onDone={startGame}
      />
    )}
    {/* Phones: one column. Desktop: the options on the left, "Your game" with Start on the
        right (sticky), so the whole set-up is seen at once on a wide screen. On the left the
        game mode (the two modes side by side), then the options below it in two columns
        (2026-11-19: the width used, so a laptop shows the set-up without scrolling). */}
    <section
      hidden={ready}
      aria-labelledby="setup-title"
      // From 1280px "Your game" is a little narrower (16rem), for the options' three columns.
      className={cn(
        'mx-auto flex w-full max-w-7xl flex-col gap-6 max-lg:gap-4 lg:grid lg:grid-cols-[minmax(0,1fr)_18rem] lg:items-start lg:gap-x-8 lg:gap-y-4 xl:grid-cols-[minmax(0,1fr)_16rem]',
        rowGap,
      )}
    >
      {/* Large screens: Back on the title's row, over the options only: "Your game" starts
          at the top of its column (2026-11-20). */}
      {/* Phones and tablets (mobile review, 2026-11-24): Back on the title's row too; the
          line under the title for screen readers only on phones (the choices say it). */}
      <div className="flex flex-col items-start gap-4 max-lg:flex-row max-lg:items-center max-lg:gap-3 lg:col-start-1 lg:flex-row lg:items-center lg:gap-5">
        <Button variant="outline" onClick={onBack} className="h-auto min-h-12 gap-2 px-3 text-base">
          <ArrowLeft aria-hidden="true" className="size-5" />
          {COMMON_TEXT.back}
        </Button>
        <div className="flex flex-col gap-4 max-lg:min-w-0 max-sm:gap-0 sm:max-lg:gap-1 lg:flex-row lg:items-baseline lg:gap-x-3 lg:flex-wrap lg:gap-y-0.5">
          <h1 id="setup-title" ref={headingRef} tabIndex={-1} className="text-2xl font-bold outline-none max-sm:leading-tight sm:text-3xl">
            {multiplayer ? SETUP_TEXT.oneDevice : SETUP_TEXT.singlePlayer}
          </h1>
          <p className="text-muted-foreground max-sm:sr-only">{multiplayer ? SETUP_TEXT.introOneDevice : SETUP_TEXT.intro}</p>
        </div>
      </div>

      {/* Phones, the Quiz (2026-11-25): its longer list of options a little closer together. */}
      <div className={cn('flex min-w-0 flex-col gap-6 max-lg:gap-4 lg:col-start-1 lg:gap-4', !trivia && 'max-sm:gap-3', rowGap)}>
        {/* One device: a little more air under the game mode (its selected card has a hard
            shadow), taken from above the categories, which follow the slider's marks
            (2026-11-23). */}
        <GameModePicker
          className={cn(multiplayer && 'lg:mb-1.5')}
          value={mode}
          onChange={setMode}
          inlineDescriptions
          descriptions={{
            trivia: multiplayer ? TRIVIA_SETUP_DESCRIPTION_ONE_DEVICE : TRIVIA_SETUP_DESCRIPTION,
            quiz: QUIZ_SETUP_DESCRIPTION,
          }}
        />

        {/* The options, in the reading order; two columns on large screens. From 1280px
            (2026-11-20), three, so the set-up fits a laptop's window (the difficulty's column
            wide enough for its two levels on one row, 19rem; the time's for its marks on
            one line — "No limit" included — 22rem):
            - Single Player Quiz: questions, difficulty and time on one row, then the
              categories across the width, the four in a row;
            - One device: the players, their names beside them; then the questions per
              player (the Quiz), the difficulty and the time on one row (PLACE), then the
              Quiz's categories.
            Trivia in Single Player keeps its two columns: difficulty and time. */}
        <div
          className={cn(
            'grid min-w-0 grid-cols-[minmax(0,1fr)] gap-6 max-lg:gap-4 lg:grid-cols-2 lg:items-start lg:gap-x-8 lg:gap-y-4',
            !trivia && 'max-sm:gap-3',
            rowGap,
            (multiplayer || !trivia) &&
              'xl:standard-text:grid-cols-[minmax(12rem,0.8fr)_minmax(20.5rem,1fr)_minmax(20.5rem,1fr)] xl:standard-text:gap-x-6',
          )}
        >
        {multiplayer && (
          <>
            <div className={PLACE.players}>
            <OptionGroup
            inlineHint
              compact
              legend={SETUP_TEXT.players}
              options={MULTIPLAYER_COUNTS.map((value) => ({
                value,
                label: value,
              }))}
              value={String(playerCount)}
              onChange={(value) => setPlayerCount(Number(value))}
              columns={3}
            />
            </div>
            {/* The names, with the turn rule on their legend's row (large screens): it is
                about the players taking turns, said once, where the names are typed. */}
            <fieldset
              className={cn('flex min-w-0 flex-col gap-3', INLINE_HINT.fieldset, PLACE.names)}
              aria-labelledby="player-names-legend"
              aria-describedby="player-names-hint"
            >
              <legend id="player-names-legend" className={cn('text-lg font-semibold', INLINE_HINT.legend)}>
                {SETUP_TEXT.playerNames}
              </legend>
              {/* Phones (mobile review, 2026-11-24): for screen readers only (the pre-game says it). */}
              <p id="player-names-hint" className={cn('text-base text-muted-foreground max-sm:sr-only', INLINE_HINT.hint)}>
                {PLAYERS_HINT}
              </p>
              <div
                className={cn(
                  // Name fields of a controlled width, not stretched: up to four in a row.
                  'grid min-w-0 grid-cols-[minmax(0,1fr)] gap-3 max-sm:gap-2 max-lg:grid-cols-[repeat(auto-fit,minmax(min(100%,13rem),1fr))] lg:grid-cols-2 lg:gap-x-4 xl:grid-cols-[repeat(auto-fill,minmax(9.5rem,1fr))] xl:gap-x-3',
                  INLINE_HINT.content,
                )}
              >
                {names.slice(0, playerCount).map((name, i) => {
                  return (
                    <div key={i} className="flex flex-col gap-1">
                      {/* Large screens: the player's number beside their field (one row);
                          "Player 2 name" stays the field's name for screen readers. */}
                      {/* Phones and tablets too (mobile review, 2026-11-24): the number beside
                          the field, one row per player. */}
                      <label className="flex flex-col gap-1 max-lg:flex-row max-lg:items-center max-lg:gap-2 lg:flex-row lg:items-center lg:gap-2">
                        <span className="flex items-center gap-2 text-base">
                          <PlayerBadge number={i + 1} />
                          <span className="max-lg:sr-only lg:sr-only">{playerNameLabel(i + 1)}</span>
                        </span>
                        <input
                          type="text"
                          value={name}
                          maxLength={NAME_MAX_LENGTH}
                          autoComplete="off"
                          onChange={(e) => setNames((prev) => prev.map((n, j) => (j === i ? e.target.value : n)))}
                          // A long name ends in an ellipsis while the field is not being
                          // typed in: never a letter cut in half (2026-11-20).
                          className="min-h-12 w-full min-w-0 rounded-xl border-2 border-input bg-card px-4 py-2 text-ellipsis outline-none lg:px-3 focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-ring"
                        />
                      </label>
                    </div>
                  )
                })}
              </div>
            </fieldset>
          </>
        )}

        {/* Trivia lasts until the Kit is complete and always plays every category. The
            Quiz: how many questions beside the difficulty, the categories beside the time. */}
        {!trivia && (
          <div className={cn('min-w-0', multiplayer && PLACE.questions)}>
          <OptionGroup
            inlineHint
            legend={multiplayer ? SETUP_TEXT.questionsPerPlayer : SETUP_TEXT.questions}
            options={QUESTIONS_PER_PLAYER_OPTIONS.map((n) => ({
              value: String(n),
              label: String(n),
            }))}
            value={String(questionsPerPlayer)}
            onChange={(value) => setQuestionsPerPlayer(Number(value) as QuestionsPerPlayer)}
            columns={3}
            compact
          />
          </div>
        )}

        <div className={cn('min-w-0', multiplayer && PLACE.difficulty)}>
          <DifficultyChoice value={difficulty} onChange={setDifficulty} inlineHint />
        </div>

        <div className={cn('min-w-0', !trivia && LARGE_FULL_ROW, multiplayer && PLACE.time)}>
          <TimeSlider value={time} onChange={setTime} />
        </div>

        {!trivia && (
          <div className={cn('min-w-0 xl:standard-text:col-span-3', LARGE_FULL_ROW, multiplayer && 'xl:standard-text:-mt-1.5')}>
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

      {/* Large screens: "Your game" starts level with the game mode (2026-11-23), beside the
          choices it sums up, not up against the title's row. */}
      {/* Phones and tablets (mobile review, 2026-11-24): the game in one line and Start —
          at the end of the choices, and at the window's foot while the choices are longer
          than the window (StickyAction), so Start is always at hand. */}
      <StickyAction className="flex flex-col gap-4 lg:sticky lg:top-4 lg:col-start-2 lg:row-start-2">
        {/* A V5.2 game card: the game that will be played, and Start. */}
        <div className="card-game flex flex-col gap-4 p-5 max-lg:flex-row max-lg:flex-wrap max-lg:items-center max-lg:gap-x-3 max-lg:gap-y-1 max-lg:p-3">
          <h2 className="eyebrow text-muted-foreground max-lg:sr-only">{SETUP_TEXT.yourGame}</h2>
          {/* Live: screen readers hear every change of the configuration. */}
          <div aria-live="polite" className="flex flex-col gap-1 max-lg:min-w-0 max-lg:flex-1 max-lg:basis-40 max-lg:gap-0 max-sm:grow-[999]">
            <p className="text-lg font-semibold max-lg:text-base max-lg:leading-snug">{summary.main}</p>
            {/* Phones: the main line only (the choices are right above); all three are read. */}
            <p className="text-muted-foreground max-lg:text-sm max-lg:leading-snug max-sm:sr-only">{summary.detail}</p>
            <p className="text-muted-foreground max-lg:text-sm max-lg:leading-snug max-sm:sr-only">{timeLabel(time)}</p>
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
          {/* Phones (2026-11-25): Start as wide as its words, so the game's line beside it has
              the room to take three lines rather than four. */}
          <Button ref={startRef} size="touch" className="w-full max-lg:h-12 max-lg:w-auto max-lg:flex-1 max-lg:basis-40 max-sm:flex-none max-sm:grow max-sm:basis-auto max-sm:px-5 sm:w-auto sm:self-start" onClick={start}>
            {trivia ? SETUP_TEXT.startTrivia : SETUP_TEXT.startQuiz}
          </Button>
        </div>
      </StickyAction>
    </section>
    </>
  )
}

export default QuizSetupView
