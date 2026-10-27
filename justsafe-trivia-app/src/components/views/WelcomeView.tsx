import { Backpack, User, Users } from 'lucide-react'
import AccessibilitySymbol from '@/components/accessibility/AccessibilitySymbol'
import { Button } from '@/components/ui/button'
import { useFocusOnMount } from '@/hooks/useFocusOnMount'

type WelcomeViewProps = {
  onSinglePlayer: () => void
  onMultiplayer: () => void
  onOpenAccessibility: () => void
}

const STEPS = ['Answer questions', 'Learn from feedback', 'Build your Resilience Kit']

// The start screen, as an app launcher: the name and purpose, how it works, and the two
// ways to play — centred in the screen height. Desktop: the name and purpose beside "How
// it works", the buttons below both (the reading order stays the same); it fits a
// 1366 × 768 screen with standard text, without scrolling. Phones: one column.
function WelcomeView({ onSinglePlayer, onMultiplayer, onOpenAccessibility }: WelcomeViewProps) {
  // Also lands keyboard and screen-reader users here after leaving a round.
  const headingRef = useFocusOnMount<HTMLHeadingElement>()

  return (
    <section
      aria-labelledby="welcome-title"
      className="flex flex-1 flex-col items-center justify-center gap-6 text-center sm:gap-8 lg:gap-12"
    >
      <div className="grid w-full max-w-5xl items-center gap-6 sm:gap-8 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)] lg:gap-14">
        <div className="flex flex-col items-center gap-4 lg:items-start lg:text-left">
          <span className="grid size-16 place-items-center rounded-2xl bg-primary text-primary-foreground lg:size-20">
            <Backpack aria-hidden="true" className="size-9 lg:size-11" />
          </span>
          <h1
            id="welcome-title"
            ref={headingRef}
            tabIndex={-1}
            className="text-3xl font-bold outline-none sm:text-4xl lg:text-5xl 2xl:text-6xl"
          >
            JUSTSAFE Trivia
          </h1>
          <p className="max-w-prose text-muted-foreground lg:text-xl">
            Answer climate questions, learn how to stay safe, and build your Resilience Kit.
          </p>
        </div>

        <div className="w-full max-w-sm justify-self-center rounded-2xl border border-border bg-card p-5 text-left lg:max-w-md lg:p-6">
          <h2 className="mb-3 text-base font-semibold text-muted-foreground">How it works</h2>
          <ol className="flex flex-col gap-3">
            {STEPS.map((step, index) => (
              <li key={step} className="flex items-center gap-3 lg:text-lg">
                <span
                  aria-hidden="true"
                  className="grid size-8 shrink-0 place-items-center rounded-full bg-primary text-base font-bold text-primary-foreground lg:size-9"
                >
                  {index + 1}
                </span>
                {step}
              </li>
            ))}
          </ol>
        </div>
      </div>

      <div className="flex w-full flex-col items-center gap-3">
        {/* The two ways to play. */}
        <div className="flex w-full flex-col gap-3 sm:w-auto sm:flex-row">
          <Button size="touch" className="w-full gap-2 sm:w-auto sm:min-w-52 lg:h-16 lg:min-w-60 lg:text-xl" onClick={onSinglePlayer}>
            <User aria-hidden="true" className="size-5 lg:size-6" />
            Single Player
          </Button>
          <Button
            size="touch"
            variant="outline"
            className="w-full gap-2 sm:w-auto sm:min-w-52 lg:h-16 lg:min-w-60 lg:text-xl"
            onClick={onMultiplayer}
          >
            <Users aria-hidden="true" className="size-5 lg:size-6" />
            Multiplayer
          </Button>
        </div>
        {/* Secondary entry to the same panel as the header button: discoverable
            right before playing, without competing with the two ways to play. */}
        <button
          type="button"
          aria-haspopup="dialog"
          onClick={onOpenAccessibility}
          className="inline-flex min-h-11 items-center gap-2 rounded-md px-2 text-base font-semibold text-primary underline underline-offset-4 hover:no-underline"
        >
          <AccessibilitySymbol className="size-5" />
          Accessibility options
        </button>
      </div>
    </section>
  )
}

export default WelcomeView
