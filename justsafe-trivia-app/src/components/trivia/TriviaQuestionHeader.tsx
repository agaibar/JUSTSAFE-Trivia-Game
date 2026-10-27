import { CATEGORY_ICONS, FALLBACK_CATEGORY_ICON } from '@/components/game/categoryIcons'
import { QUESTION_CATEGORY_LABEL } from '@/components/trivia/triviaText'
import type { Category } from '@/types/question'
import './trivia.css'

// The category of a Trivia question, carried over from the die: its icon in a circle of
// the category colour and its name, as the context of the question (the shared question
// card does not repeat it). Decorative colour: the name is always there.
function TriviaQuestionHeader({ category }: { category: Category }) {
  const Icon = CATEGORY_ICONS[category.id] ?? FALLBACK_CATEGORY_ICON
  return (
    <div className="trivia-cat flex items-center gap-3" data-category={category.id}>
      <span
        aria-hidden="true"
        className="grid size-11 shrink-0 place-items-center rounded-full border-2 border-[color:var(--cat)] bg-[color:var(--cat-surface)] text-[color:var(--cat)] lg:size-14"
      >
        <Icon className="size-6 lg:size-7" />
      </span>
      <p className="flex flex-col leading-tight">
        <span className="text-sm font-bold tracking-wider text-muted-foreground uppercase">{QUESTION_CATEGORY_LABEL}</span>
        <span className="text-xl font-bold text-[color:var(--cat)] lg:text-2xl">{category.name}</span>
      </p>
    </div>
  )
}

export default TriviaQuestionHeader
