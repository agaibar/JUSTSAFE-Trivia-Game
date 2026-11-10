import { ExternalLink } from 'lucide-react'
import { COMMON_TEXT } from '@/app/appText'
import { ABOUT_TEXT as T, PROJECT_WEBSITE } from '@/components/info/aboutText'
import ScreenDialog from '@/components/layout/ScreenDialog'
import { EU_DISCLAIMER, EU_EMBLEM, EU_EMBLEM_ALT, FUNDING_LINE } from '@/legal/euFunding'

type AboutPanelProps = {
  open: boolean
  onOpenChange: (open: boolean) => void
}

// The official "Funded by the European Union" emblem (GA Art. 17.2), the same file as
// on Home: never redrawn or recoloured (high contrast must not alter it), on white as
// supplied. With the GA Art. 17.3 disclaimer, verbatim (src/legal/euFunding).
function AboutPanel({ open, onOpenChange }: AboutPanelProps) {
  return (
    <ScreenDialog open={open} onOpenChange={onOpenChange} title={COMMON_TEXT.about} done>
      <div className="flex max-w-prose flex-col gap-8">
        <section aria-labelledby="about-game" className="flex flex-col gap-2">
          <h3 id="about-game" className="text-xl font-bold">
            {T.gameTitle}
          </h3>
          <p>{T.game}</p>
        </section>

        <section aria-labelledby="about-project" className="flex flex-col gap-2">
          <h3 id="about-project" className="text-xl font-bold">
            {T.projectTitle}
          </h3>
          <p>{T.project}</p>
          <a
            href={PROJECT_WEBSITE}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex min-h-12 items-center gap-2 self-start rounded-md font-semibold text-primary underline underline-offset-4 hover:no-underline"
          >
            {T.website}
            <ExternalLink aria-hidden="true" className="size-5" />
            <span className="sr-only">{T.opensInNewTab}</span>
          </a>
        </section>

        <section aria-labelledby="about-made" className="flex flex-col gap-2">
          <h3 id="about-made" className="text-xl font-bold">
            {T.madeTitle}
          </h3>
          <p>{T.made}</p>
          <p>{T.partners}</p>
        </section>

        <section
          aria-labelledby="about-funding"
          className="flex flex-col gap-3 rounded-xl border border-border bg-card p-4"
        >
          <h3 id="about-funding" className="text-xl font-bold">
            {T.fundingTitle}
          </h3>
          <img src={EU_EMBLEM} alt={EU_EMBLEM_ALT} className="h-16 w-auto self-start bg-white" />
          <p className="text-base">{FUNDING_LINE}</p>
          <p className="text-base">{EU_DISCLAIMER}</p>
        </section>

        <p className="text-base text-muted-foreground">{T.version}</p>
      </div>
    </ScreenDialog>
  )
}

export default AboutPanel
