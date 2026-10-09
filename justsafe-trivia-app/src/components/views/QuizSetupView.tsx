import { useMemo, useRef, useState } from 'react'
import { ArrowLeft, Info } from 'lucide-react'
import { useAccessibility } from '@/accessibility/accessibilityContext'
import OptionGroup from '@/components/accessibility/OptionGroup'
import CategoryChoice from '@/components/quiz/CategoryChoice'
import {
  availabilityMessage,
  defaultPlayerName,
  DIFFICULTY_LABELS,
  summaryLines,
} from '@/components/quiz/quizText'
import { Button } from '@/components/ui/button'
import { estimateQuizMinutes } from '@/core/quiz/duration'
import { checkQuizAvailability } from '@/core/quiz/questionPlan'
import { useFocusOnMount } from '@/hooks/useFocusOnMount'
import type { Category, CategoryId, Question } from '@/types/question'
import {
  QUESTIONS_PER_PLAYER_OPTIONS,
  type QuestionsPerPlayer,
  type QuizConfig,
  type QuizDifficulty,
} from '@/types/quiz'

type QuizSetupViewProps = {
  categories: Category[]
  bank: Question[]
  // The last configuration, when coming back to the set-up.
  initialConfig?: QuizConfig
  // Shown while the development (mock) question set is in use.
  developmentContent: boolean
  onStart: (config: QuizConfig) => void
  onBack: () => void
}

// Single Player: exactly one player. The game keeps a players[] list, so Multiplayer
// can later add more without changing the rules.
const PLAYERS = [{ id: 'p1', name: defaultPlayerName(1) }]

// Game mode: only Quiz exists today; Classic is shown so the structure is clear.
const GAME_MODES = [
  { value: 'quiz', label: 'Quiz' },
  { value: 'classic', label: 'Classic', disabled: true, note: 'Coming soon' },
]

// One page, in sections, like the Accessibility panel. Defaults allow starting
// straight away; the live summary shows the game that will be played.
function QuizSetupView({
  categories,
  bank,
  initialConfig,
  developmentContent,
  onStart,
  onBack,
}: QuizSetupViewProps) {
  const headingRef = useFocusOnMount<HTMLHeadingElement>()
  const problemRef = useRef<HTMLParagraphElement>(null)
  const { settings } = useAccessibility()

  const [questionsPerPlayer, setQuestionsPerPlayer] = useState<QuestionsPerPlayer>(
    initialConfig?.questionsPerPlayer ?? 5,
  )
  const [categoryIds, setCategoryIds] = useState<CategoryId[]>(
    initialConfig?.categoryIds ?? categories.map((c) => c.id),
  )
  const [difficulty, setDifficulty] = useState<QuizDifficulty>(initialConfig?.difficulty ?? 'basic')

  const config: QuizConfig = useMemo(
    () => ({ players: PLAYERS, questionsPerPlayer, categoryIds, difficulty }),
    [questionsPerPlayer, categoryIds, difficulty],
  )
  const availability = checkQuizAvailability(bank, config)
  const problem = availabilityMessage(availability)
  const summary = summaryLines({
    mode: 'Quiz',
    players: PLAYERS.length,
    questionsPerPlayer,
    difficulty,
    categories: categories.filter((c) => categoryIds.includes(c.id)),
    totalCategories: categories.length,
    duration: estimateQuizMinutes(PLAYERS.length * questionsPerPlayer, settings.autoReadQuestions),
  })

  const start = () => {
    if (availability.ok) onStart(config)
    // Never silently disabled: take the player to the explanation.
    else problemRef.current?.focus()
  }

  return (
    <section aria-labelledby="setup-title" className="flex flex-col gap-8">
      <div className="flex flex-col items-start gap-4">
        <Button variant="outline" onClick={onBack} className="h-auto min-h-12 gap-2 px-3 text-base">
          <ArrowLeft aria-hidden="true" className="size-5" />
          Back
        </Button>
        <h1
          id="setup-title"
          ref={headingRef}
          tabIndex={-1}
          className="text-2xl font-bold outline-none sm:text-3xl"
        >
          Single Player
        </h1>
        <p className="text-muted-foreground">Set up your game.</p>
        {developmentContent && (
          <p className="flex items-start gap-2 rounded-lg border border-dashed border-input px-3 py-2 text-sm text-muted-foreground">
            <Info aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
            Development version: practice questions, not the JUSTSAFE question bank.
          </p>
        )}
      </div>

      <OptionGroup legend="Game mode" options={GAME_MODES} value="quiz" onChange={() => {}} />

      <OptionGroup
        legend="Questions"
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

      <OptionGroup
        legend="Difficulty"
        options={(['basic', 'challenge', 'both'] as QuizDifficulty[]).map((value) => ({
          value,
          label: DIFFICULTY_LABELS[value],
        }))}
        value={difficulty}
        onChange={setDifficulty}
      />

      <div className="flex flex-col gap-4 rounded-2xl border-2 border-primary/40 bg-card p-5">
        <h2 className="text-lg font-semibold">Your game</h2>
        {/* Live: screen readers hear every change of the configuration. */}
        <div aria-live="polite" className="flex flex-col gap-1">
          <p className="text-lg font-semibold">{summary.main}</p>
          <p className="text-muted-foreground">{summary.detail}</p>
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
          Start Quiz
        </Button>
      </div>
    </section>
  )
}

export default QuizSetupView
