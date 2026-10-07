import { ExternalLink } from 'lucide-react'
import ScreenDialog from '@/components/layout/ScreenDialog'

type AboutPanelProps = {
  open: boolean
  onOpenChange: (open: boolean) => void
}

// Project facts come from the Grant Agreement (101215174) in 00_SOURCE_OF_TRUTH/GA.
const PROJECT_WEBSITE = 'https://www.justsafe-project.eu/'

// Official "Funded by the European Union" emblem (GA Art. 17.2). The asset has not
// been supplied yet: it must be the official file, never redrawn or recoloured
// (high contrast must not alter it). When available, import it here, e.g.
// `import euEmblem from '@/assets/eu/funded-by-eu-en.svg'`, and set EU_EMBLEM.
const EU_EMBLEM: string | null = null

// GA Art. 17.3 disclaimer, verbatim, with the granting authority named.
const DISCLAIMER =
  'Funded by the European Union. Views and opinions expressed are however those of the author(s) only and do not necessarily reflect those of the European Union or the European Climate, Infrastructure and Environment Executive Agency (CINEA). Neither the European Union nor the granting authority can be held responsible for them.'

function AboutPanel({ open, onOpenChange }: AboutPanelProps) {
  return (
    <ScreenDialog open={open} onOpenChange={onOpenChange} title="About" done>
      <div className="flex max-w-prose flex-col gap-8">
        <section aria-labelledby="about-game" className="flex flex-col gap-2">
          <h3 id="about-game" className="text-xl font-bold">
            JUSTSAFE Trivia
          </h3>
          <p>
            A serious game to learn about climate risks and how to prepare for them, through
            short questions and clear explanations.
          </p>
        </section>

        <section aria-labelledby="about-project" className="flex flex-col gap-2">
          <h3 id="about-project" className="text-xl font-bold">
            The JUSTSAFE project
          </h3>
          <p>
            JUSTSAFE — Justice-Oriented Strategies for Social Adaptive Risk Management — is a
            Horizon Europe project on fair and inclusive adaptation to climate change, with a
            focus on vulnerable communities.
          </p>
          <a
            href={PROJECT_WEBSITE}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex min-h-12 items-center gap-2 self-start rounded-md font-semibold text-primary underline underline-offset-4 hover:no-underline"
          >
            Visit the JUSTSAFE website
            <ExternalLink aria-hidden="true" className="size-5" />
            <span className="sr-only">(opens in a new tab)</span>
          </a>
        </section>

        <section aria-labelledby="about-made" className="flex flex-col gap-2">
          <h3 id="about-made" className="text-xl font-bold">
            How this game was made
          </h3>
          <p>
            JUSTSAFE Trivia is developed by Fundación Ibercivis within the project task
            “Empowering citizens through serious games” (Task 5.1). It builds on AGORA Quiz, the
            gamified mobile app developed in the AGORA project.
          </p>
          {/* Partner names as in the Grant Agreement (legal names, no translations). */}
          <p>
            Its questions are designed with the project partners Žilinská univerzita v Žiline
            (UNIZA, Slovakia) and Panepistimio Aigaiou (UAEGEAN, Greece).
          </p>
        </section>

        <section
          aria-labelledby="about-funding"
          className="flex flex-col gap-3 rounded-xl border border-border bg-card p-4"
        >
          <h3 id="about-funding" className="text-xl font-bold">
            Funding
          </h3>
          {EU_EMBLEM && (
            <img src={EU_EMBLEM} alt="Funded by the European Union" className="h-16 w-auto self-start" />
          )}
          <p className="text-base">Horizon Europe · Grant Agreement No. 101215174</p>
          <p className="text-base">{DISCLAIMER}</p>
        </section>

        <p className="text-base text-muted-foreground">Pilot version</p>
      </div>
    </ScreenDialog>
  )
}

export default AboutPanel
