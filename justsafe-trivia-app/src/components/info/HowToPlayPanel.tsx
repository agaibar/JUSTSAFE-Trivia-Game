import { useEffect, useState } from 'react'
import ListenButton from '@/components/accessibility/ListenButton'
import CategoryBadge from '@/components/game/CategoryBadge'
import {
  AVAILABLE_NOW,
  CATEGORIES_HEADING,
  CATEGORIES_INTRO,
  howToPlaySpeech,
  INTRO,
  SECTIONS,
  STEPS,
  TITLE,
} from '@/components/info/howToPlayContent'
import ScreenDialog from '@/components/layout/ScreenDialog'
import { getAvailableCategories, getCategories } from '@/services/contentService'
import type { Category, CategoryId } from '@/types/question'

type HowToPlayPanelProps = {
  open: boolean
  onOpenChange: (open: boolean) => void
}

// Short onboarding guide, opened from the Welcome menu or the in-round menu. Read
// aloud through the shared speech layer (Listen); no automatic reading in dialogs. Read,
// not configured: its Back (top bar) and Escape close it, no "Done" at its end — like About
// and the Privacy Notice (Accessibility, a settings panel, keeps its "Done").
function HowToPlayPanel({ open, onOpenChange }: HowToPlayPanelProps) {
  const [categories, setCategories] = useState<Category[]>([])
  const [available, setAvailable] = useState<CategoryId[]>([])

  // Categories come from the content, so the page never duplicates them.
  useEffect(() => {
    let active = true
    Promise.all([getCategories(), getAvailableCategories()])
      .then(([all, ready]) => {
        if (!active) return
        setCategories(all)
        setAvailable(ready.map((c) => c.id))
      })
      .catch(() => {}) // The rest of the guide still works without the list.
    return () => {
      active = false
    }
  }, [])

  return (
    <ScreenDialog
      open={open}
      onOpenChange={onOpenChange}
      title={TITLE}
      size="reading"
      // Listen on the top bar, at the right of Back and the title (2026-11-23): the guide
      // starts right under it.
      headerAction={
        <>
          {/* Phones and tablets: its compact size, so it stays on the title's row. */}
          <span className="contents lg:hidden">
            <ListenButton source="how-to-play" compact chunks={howToPlaySpeech(categories.map((c) => c.name))} what="how to play" />
          </span>
          <span className="contents max-lg:hidden">
            <ListenButton source="how-to-play" chunks={howToPlaySpeech(categories.map((c) => c.name))} what="how to play" />
          </span>
        </>
      }
    >
      {/* One column to read, a block after another; a long guide, it scrolls (2026-11-20). */}
      {/* Phones (mobile review, 2026-11-24): less air between the blocks, smaller step icons. */}
      <div className="mx-auto flex max-w-[75ch] flex-col gap-8 max-sm:gap-5">
        <p className="text-lg max-sm:text-base">{INTRO}</p>

        <ol className="flex flex-col gap-4 max-sm:gap-3">
          {STEPS.map(({ title, text, icon: Icon }, index) => (
            <li key={title} className="flex items-start gap-4 max-sm:gap-3">
              <span
                aria-hidden="true"
                className="grid size-12 shrink-0 place-items-center rounded-xl bg-primary text-primary-foreground max-sm:size-10 max-sm:rounded-lg"
              >
                <Icon className="size-6 max-sm:size-5" />
              </span>
              <span className="flex flex-col">
                <span className="font-bold">
                  <span className="sr-only">Step {index + 1}: </span>
                  {title}
                </span>
                <span>{text}</span>
              </span>
            </li>
          ))}
        </ol>

        {categories.length > 0 && (
          <section aria-labelledby="htp-categories" className="flex flex-col gap-3">
            <h3 id="htp-categories" className="text-xl font-bold">
              {CATEGORIES_HEADING}
            </h3>
            <p>{CATEGORIES_INTRO}</p>
            <ul className="flex flex-col gap-4 max-sm:gap-3">
              {categories.map((category) => (
                <li key={category.id} className="flex flex-col items-start gap-1">
                  <span className="flex flex-wrap items-center gap-2">
                    <CategoryBadge category={category} />
                    {available.includes(category.id) && (
                      <span className="rounded-full border border-primary px-2 text-sm font-bold text-primary">
                        {AVAILABLE_NOW}
                      </span>
                    )}
                  </span>
                  <span>{category.description}</span>
                </li>
              ))}
            </ul>
          </section>
        )}

        {SECTIONS.map((section) => (
          <section
            key={section.id}
            aria-labelledby={`htp-${section.id}`}
            className="flex flex-col gap-2"
          >
            <h3 id={`htp-${section.id}`} className="text-xl font-bold">
              {section.heading}
            </h3>
            {section.paragraphs.map((paragraph) => (
              <p key={paragraph}>{paragraph}</p>
            ))}
          </section>
        ))}
      </div>
    </ScreenDialog>
  )
}

export default HowToPlayPanel
