import type { CSSProperties } from 'react'
import { BookMarked, CircleHelp, ExternalLink, Lightbulb, type LucideIcon } from 'lucide-react'
import { explanationSpeech } from '@/accessibility/speechText'
import ListenButton from '@/components/accessibility/ListenButton'
import CategoryBadge from '@/components/game/CategoryBadge'
import { CATEGORY_ICONS, FALLBACK_CATEGORY_ICON } from '@/components/game/categoryIcons'
import ScreenDialog from '@/components/layout/ScreenDialog'
import { whyText } from '@/services/feedbackText'
import { LEARNING_TEXT } from '@/components/game/gameText'
import type { Category, CategoryId, Question, SourceReference } from '@/types/question'

type ExplanationDialogProps = {
  open: boolean
  onOpenChange: (open: boolean) => void
  question: Question
  // The question's category: its colours, icon and name give the panel its identity.
  category?: Category
  // "Building resilience" (Trivia) or "In practice" (the Quiz), and its icon.
  connectionHeading: string
  ConnectionIcon: LucideIcon
}

const KNOWN_CATEGORIES: CategoryId[] = ['climate-science', 'extreme-weather', 'climate-justice', 'disinformation']

// The category's colours as custom properties (--cat: text and icons, 6.7:1 or more on
// white; --cat-light: borders and the pattern; --cat-pale: the panel's surface). A
// category without colours yet: the game's own.
function categoryTone(category?: Category): CSSProperties {
  const id = category?.id
  if (!id || !KNOWN_CATEGORIES.includes(id)) {
    return { '--cat': 'var(--primary)', '--cat-light': 'var(--border)', '--cat-pale': 'var(--muted)' } as CSSProperties
  }
  return {
    '--cat': `var(--category-${id})`,
    '--cat-light': `var(--category-${id}-light)`,
    '--cat-pale': `var(--category-${id}-surface)`,
  } as CSSProperties
}

// The full explanation after an answer ("Read more", 2026-11-23), over the game, which
// stays as it is underneath. It wears its category (2026-11-23): the category's badge in
// the top bar (no generic title), its pale surface with a light dot pattern, and the key
// message, why and how it builds resilience on white cards with the category's colour, so
// it reads as something to learn, not a form. Back, Escape or a click outside return to
// the result; a long explanation scrolls inside the panel, never the page.
function ExplanationDialog({
  open,
  onOpenChange,
  question,
  category,
  connectionHeading,
  ConnectionIcon,
}: ExplanationDialogProps) {
  const CategoryIcon = (category && CATEGORY_ICONS[category.id]) ?? FALLBACK_CATEGORY_ICON
  const why = whyText(question.feedback)
  return (
    <ScreenDialog
      open={open}
      onOpenChange={onOpenChange}
      // The panel's name for screen readers: "Explanation: Climate Science".
      title={
        <>
          <span className="sr-only">{LEARNING_TEXT.explanationTitle}{category ? ': ' : ''}</span>
          {category && <CategoryBadge category={category} />}
        </>
      }
      size="reading"
      titleBelowOnPhones
      backLabel={LEARNING_TEXT.backToQuestion}
      onBack={() => onOpenChange(false)}
      headerAction={
        <ListenButton
          source="explanation"
          chunks={explanationSpeech(question, connectionHeading)}
          what="the explanation"
        />
      }
      style={categoryTone(category)}
      // Phones (mobile review, 2026-11-25): a white row for Back and Listen only; under its
      // line in the category's colour, the category's badge on one line across the panel,
      // already on the category's surface, where the explanation goes on.
      headerClassName="border-b-4 border-(--cat) bg-card max-sm:border-b-0 max-sm:pb-0"
      titleClassName="max-sm:-mx-3 max-sm:basis-[calc(100%+1.5rem)] max-sm:border-t-4 max-sm:border-(--cat) max-sm:bg-(--cat-pale) max-sm:px-3 max-sm:pt-3 max-sm:pb-1"
      bodyClassName="bg-(--cat-pale) bg-[radial-gradient(var(--cat-light)_1.5px,transparent_1.75px)] bg-size-[20px_20px] max-sm:pt-3"
    >
      <div className="mx-auto flex max-w-[70ch] flex-col gap-3">
        {/* The key message first, as on the result; the category's icon beside it on wider
            screens (a picture only: the badge names the category). */}
        <section aria-labelledby="explanation-remember" className="relative rounded-2xl bg-card p-4 shadow-ink-sm sm:px-5 sm:pr-24">
          <h3 id="explanation-remember" className="eyebrow flex items-center gap-2 text-(--cat)">
            <Lightbulb aria-hidden="true" className="size-5" />
            {LEARNING_TEXT.remember}
          </h3>
          <p className="mt-2 text-xl leading-snug font-bold sm:text-2xl">{question.feedback.takeaway}</p>
          <span
            aria-hidden="true"
            className="absolute top-1/2 right-5 hidden size-16 -translate-y-1/2 place-items-center rounded-full border-2 border-ink bg-(--cat-pale) text-(--cat) sm:grid"
          >
            <CategoryIcon className="size-8" />
          </span>
        </section>

        {/* Why: the explanation without Remember's own sentence (never said twice); not
            shown when the explanation is that sentence alone. */}
        {why && <ExplanationSection Icon={CircleHelp} heading={LEARNING_TEXT.why} text={why} />}
        {/* Only when the question has one (the question bank brings an explanation only). */}
        {question.feedback.resilienceConnection && (
          <ExplanationSection Icon={ConnectionIcon} heading={connectionHeading} text={question.feedback.resilienceConnection} />
        )}
        {question.source && <SourceNote source={question.source} />}
      </div>
    </ScreenDialog>
  )
}

// One part of the explanation: its heading after an icon on the category's colour, its
// text below, on a white card edged in the category's colour.
function ExplanationSection({ Icon, heading, text }: { Icon: LucideIcon; heading: string; text: string }) {
  return (
    <section className="rounded-2xl border-2 border-l-8 border-(--cat-light) border-l-(--cat) bg-card p-4 sm:px-5">
      <h3 className="flex items-center gap-3 text-xl font-bold">
        <span aria-hidden="true" className="grid size-9 shrink-0 place-items-center rounded-full bg-(--cat) text-white">
          <Icon className="size-5" />
        </span>
        {heading}
      </h3>
      <p className="mt-2 text-lg">{text}</p>
    </section>
  )
}

// Where the explanation comes from (2026-11-30): last, quieter than the explanation — its
// name as a link that opens in a new tab (the game stays where it is). A long name or
// address wraps inside the card, never widening the panel.
function SourceNote({ source }: { source: SourceReference }) {
  return (
    <section aria-labelledby="explanation-source" className="rounded-2xl bg-card px-4 py-3 sm:px-5">
      <h3 id="explanation-source" className="eyebrow flex items-center gap-2 text-(--cat)">
        <BookMarked aria-hidden="true" className="size-4" />
        {LEARNING_TEXT.source}
      </h3>
      <p className="mt-1 [overflow-wrap:anywhere]">
        {source.url ? (
          <a
            href={source.url}
            target="_blank"
            rel="noopener noreferrer"
            className="font-semibold text-ink underline decoration-(--cat) decoration-2 underline-offset-3 hover:decoration-4 focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-ring"
          >
            {source.label}
            <ExternalLink aria-hidden="true" className="ml-1 inline size-4 align-[-2px]" />
            <span className="sr-only"> {LEARNING_TEXT.opensInNewTab}</span>
          </a>
        ) : (
          source.label
        )}
      </p>
    </section>
  )
}

export default ExplanationDialog
