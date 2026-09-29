import { Button } from '@/components/ui/button'

type WelcomeViewProps = {
  onStart: () => void
}

function WelcomeView({ onStart }: WelcomeViewProps) {
  return (
    <section
      aria-labelledby="welcome-title"
      className="flex flex-1 flex-col items-center justify-center gap-6 text-center"
    >
      <h1 id="welcome-title" className="text-3xl font-bold sm:text-4xl">
        JUSTSAFE Trivia Game
      </h1>
      <p className="max-w-prose text-lg text-muted-foreground">
        Answer climate questions, learn how to stay safe, and build your
        Resilience Kit.
      </p>
      <Button size="lg" className="h-11 px-6 text-base" onClick={onStart}>
        Start
      </Button>
    </section>
  )
}

export default WelcomeView
