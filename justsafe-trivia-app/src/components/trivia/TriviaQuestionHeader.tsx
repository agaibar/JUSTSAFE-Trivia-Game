import type { ReactNode } from 'react'
import { CATEGORY_ICONS, FALLBACK_CATEGORY_ICON } from '@/components/game/categoryIcons'
import { cn } from '@/lib/utils'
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
  listen,
  timer,
}: {
  category: Category
  final?: boolean
  position?: string
  // Listen to the open question, shown here below 1024px only (QuestionView keeps its own
  // from 1024px).
  listen?: ReactNode
  // The time left (HeaderTimer), beside Listen below 1024px only (2026-11-25).
  timer?: ReactNode
}) {
  const right = Boolean(listen || timer)
  const Icon = CATEGORY_ICONS[category.id] ?? FALLBACK_CATEGORY_ICON
  return (
    <div
      // A laptop's short window (under 50rem high, 2026-11-20): the band a little lower, so
      // the question, its answers and Confirm or Next fit.
      // Phones and tablets (mobile review, 2026-11-24): one line — the icon, the name, the
      // position — "Category" for screen readers only (the final question keeps its label).
      className="trivia-cat trivia-band-in flex items-center gap-3 max-lg:@container rounded-2xl bg-[color:var(--cat)] px-3 py-2.5 text-white shadow-ink-sm max-lg:gap-2.5 max-lg:py-0.5 max-sm:gap-2 max-sm:px-2.5 lg:gap-4 lg:px-4 lg:py-3 h-short:lg:py-1"
      data-category={category.id}
    >
      <span
        aria-hidden="true"
        className="grid size-11 shrink-0 place-items-center rounded-xl bg-card text-[color:var(--cat)] shadow-ink-sm max-lg:size-8 lg:size-14 h-short:lg:size-10"
      >
        <Icon className="size-6 max-lg:size-5 lg:size-7" />
      </span>
      {/* A short window: "Category" and the name on one line (2026-11-20). */}
      <p className="flex min-w-0 flex-col leading-tight max-lg:flex-row max-lg:flex-wrap max-lg:items-center max-lg:gap-x-2 max-lg:gap-y-0.5 h-short:lg:flex-row h-short:lg:items-baseline h-short:lg:gap-3">
        {final ? (
          <span className="eyebrow self-start rounded-full bg-reward px-2 py-0.5 text-foreground max-lg:self-center">{FINAL_QUESTION_LABEL}</span>
        ) : (
          <span className="eyebrow max-lg:sr-only">{QUESTION_CATEGORY_LABEL}</span>
        )}
        {/* A narrow band with the time and Listen beside it: one step smaller, so every name
            ("Extreme Weather") keeps one line (2026-11-25). */}
        <span className={cn('text-xl font-extrabold max-sm:text-lg lg:text-2xl', timer && 'max-lg:@max-[22rem]:text-base')}>
          {category.name}
        </span>
        {/* Phones and tablets with Listen at the right: the position beside or under the
            name, a step smaller. */}
        {position && right && <span className="text-sm font-bold lg:hidden">{position}</span>}
      </p>
      {position && <p className={cn('ml-auto shrink-0 text-base font-bold', right && 'max-lg:hidden')}>{position}</p>}
      {/* Phones and tablets (mobile review, 2026-11-24): Listen on the question's own header,
          at its right — never a row of its own; the time left beside it (2026-11-25). */}
      {right && (
        // With the time left beside it on a narrow band (2026-11-25), Listen keeps its icon
        // only (its name, "Listen to the question", stays), so the category keeps one line.
        <div
          className={cn(
            'ml-auto flex shrink-0 items-center gap-2 lg:hidden',
            timer &&
              '@max-[26rem]:gap-1.5 @max-[26rem]:[&_button>span]:sr-only @max-[26rem]:[&_button]:px-2.5 @max-[22rem]:[&>p]:gap-0.5 @max-[22rem]:[&>p]:px-1.5',
          )}
        >
          {timer}
          {listen}
        </div>
      )}
    </div>
  )
}

export default TriviaQuestionHeader
