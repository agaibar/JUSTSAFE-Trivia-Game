import { CATEGORY_ICONS, FALLBACK_CATEGORY_ICON } from '@/components/game/categoryIcons'
import { FINAL_QUESTION_LABEL, QUESTION_CATEGORY_LABEL } from '@/components/trivia/triviaText'
import type { Category } from '@/types/question'
import './trivia.css'

// The category of a Trivia question, carried over from the die: the V5.2 category band,
// in the category colour (white on it 6.7:1 or more), with its icon on a white tile and
// its name, as the context of the question (the shared question card does not repeat
// it). Decorative colour: the name is always there. It unfolds as the question arrives.
// The final question says so, on a gold label, in place of "Category".
// position: "Question 3", on the band's right (Trivia has no separate path line).
function TriviaQuestionHeader({
  category,
  final = false,
  position,
}: {
  category: Category
  final?: boolean
  position?: string
}) {
  const Icon = CATEGORY_ICONS[category.id] ?? FALLBACK_CATEGORY_ICON
  return (
    <div
      // A laptop's short window (under 50rem high, 2026-11-20): the band a little lower, so
      // the question, its answers and Confirm or Next fit.
      className="trivia-cat trivia-band-in flex items-center gap-3 rounded-2xl bg-[color:var(--cat)] px-3 py-2.5 text-white shadow-ink-sm lg:gap-4 lg:px-4 lg:py-3 h-short:lg:py-1"
      data-category={category.id}
    >
      <span
        aria-hidden="true"
        className="grid size-11 shrink-0 place-items-center rounded-xl bg-card text-[color:var(--cat)] shadow-ink-sm lg:size-14 h-short:lg:size-10"
      >
        <Icon className="size-6 lg:size-7" />
      </span>
      {/* A short window: "Category" and the name on one line (2026-11-20). */}
      <p className="flex flex-col leading-tight h-short:lg:flex-row h-short:lg:items-baseline h-short:lg:gap-3">
        {final ? (
          <span className="eyebrow self-start rounded-full bg-reward px-2 py-0.5 text-foreground">{FINAL_QUESTION_LABEL}</span>
        ) : (
          <span className="eyebrow">{QUESTION_CATEGORY_LABEL}</span>
        )}
        <span className="text-xl font-extrabold lg:text-2xl">{category.name}</span>
      </p>
      {position && <p className="ml-auto shrink-0 text-base font-bold">{position}</p>}
    </div>
  )
}

export default TriviaQuestionHeader
