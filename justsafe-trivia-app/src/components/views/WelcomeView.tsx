import { Backpack } from 'lucide-react'
import { Button } from '@/components/ui/button'

type WelcomeViewProps = {
  onStart: () => void
}

const STEPS = ['Answer questions', 'Learn from feedback', 'Build your Resilience Kit']

function WelcomeView({ onStart }: WelcomeViewProps) {
  return (
    <section
      aria-labelledby="welcome-title"
      className="flex flex-1 flex-col items-center justify-center gap-8 text-center"
    >
      <div className="flex flex-col items-center gap-4">
        <span className="grid size-18 place-items-center rounded-2xl bg-primary text-primary-foreground">
          <Backpack aria-hidden="true" className="size-10" />
        </span>
        <h1 id="welcome-title" className="text-3xl font-bold sm:text-4xl">
          JUSTSAFE Trivia Game
        </h1>
        <p className="max-w-prose text-muted-foreground">
          Answer climate questions, learn how to stay safe, and build your Resilience Kit.
        </p>
      </div>

      <div className="w-full max-w-sm rounded-xl border border-border bg-card p-5 text-left">
        <h2 className="mb-3 text-base font-semibold text-muted-foreground">How it works</h2>
        <ol className="flex flex-col gap-3">
          {STEPS.map((step, index) => (
            <li key={step} className="flex items-center gap-3">
              <span
                aria-hidden="true"
                className="grid size-8 shrink-0 place-items-center rounded-full bg-primary text-base font-bold text-primary-foreground"
              >
                {index + 1}
              </span>
              {step}
            </li>
          ))}
        </ol>
      </div>

      <Button size="touch" className="w-full sm:w-auto sm:min-w-48" onClick={onStart}>
        Start
      </Button>
    </section>
  )
}

export default WelcomeView
