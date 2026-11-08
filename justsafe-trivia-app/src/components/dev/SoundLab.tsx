import { useState } from 'react'
import { Play } from 'lucide-react'
import {
  CATEGORY_IDS,
  cueLayers,
  DEFAULT_VARIANTS,
  VARIANT_GROUPS,
  variantLayers,
  type SoundCue,
  type VariantChoice,
  type VariantGroup,
} from '@/audio/cues'
import { previewSound } from '@/audio/sounds'
import { storedVariants, storeVariants } from '@/components/dev/soundLabStore'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'

const GROUPS: { group: VariantGroup; title: string; note: string }[] = [
  { group: 'roll', title: 'Die roll', note: 'While the die spins (about 1.6 s): the throw and its knocks.' },
  { group: 'land', title: 'Die landing', note: 'When it stops; "none" leaves the category accent alone.' },
  { group: 'climate-justice', title: 'Climate Justice accent', note: 'After the landing, and short on the Choose screen.' },
  { group: 'climate-science', title: 'Climate Science accent', note: 'After the landing, and short on the Choose screen.' },
  { group: 'extreme-weather', title: 'Extreme Weather accent', note: 'Kept from the first iteration.' },
  { group: 'disinformation', title: 'Disinformation accent', note: 'Kept from the first iteration.' },
  { group: 'kitComplete', title: 'Complete Kit', note: 'The final question answered right: the celebration.' },
]

// Development only (/sound-lab): compare the generated sound variants, and try one in the
// game ("Use in game", kept in this browser). Not linked anywhere; not part of the
// production build. Sound starts after the first press (browsers' rule).
function SoundLab() {
  const [choice, setChoice] = useState<VariantChoice>(storedVariants)
  const choose = (group: VariantGroup, name: string) => {
    const next = { ...choice, [group]: name }
    setChoice(next)
    storeVariants(next)
  }
  const inContext: { label: string; cue: SoundCue }[] = [
    { label: 'Roll', cue: 'roll' },
    ...CATEGORY_IDS.map((id) => ({ label: `Lands on ${id}`, cue: `land-${id}` as const })),
    { label: 'Lands on Choose', cue: 'landChoose' },
    ...CATEGORY_IDS.map((id) => ({ label: `Choose: picks ${id}`, cue: `pick-${id}` as const })),
    { label: 'Piece complete', cue: 'pieceComplete' },
    { label: 'Complete Kit', cue: 'kitComplete' },
  ]

  return (
    <main className="mx-auto flex max-w-3xl flex-col gap-6 p-4 sm:p-8">
      <header className="flex flex-col gap-2">
        <h1 className="text-3xl font-bold">Sound lab</h1>
        <p>
          Development only. Press ▶ to hear a variant; "Use in game" makes the game use it in this browser (reload
          the game). Defaults are marked.
        </p>
        <Button variant="outline" className="self-start" onClick={() => setChoice(() => (storeVariants(DEFAULT_VARIANTS), DEFAULT_VARIANTS))}>
          Back to the defaults
        </Button>
      </header>

      <section className="card-game flex flex-col gap-3 p-4">
        <h2 className="text-xl font-bold">As the game plays them now</h2>
        <div className="flex flex-wrap gap-2">
          {inContext.map(({ label, cue }) => (
            <Button key={cue} variant="outline" size="sm" onClick={() => previewSound(cueLayers(cue))}>
              <Play aria-hidden="true" className="size-4" />
              {label}
            </Button>
          ))}
        </div>
      </section>

      {GROUPS.map(({ group, title, note }) => (
        <section key={group} className="card-game flex flex-col gap-3 p-4" aria-labelledby={`lab-${group}`}>
          <div>
            <h2 id={`lab-${group}`} className="text-xl font-bold">
              {title}
            </h2>
            <p className="text-muted-foreground">{note}</p>
          </div>
          <ul className="flex flex-col gap-2">
            {Object.keys(VARIANT_GROUPS[group]).map((name) => {
              const inUse = choice[group] === name
              return (
                <li
                  key={name}
                  className={cn('flex flex-wrap items-center gap-3 rounded-xl border-2 p-2', inUse ? 'border-ink' : 'border-border')}
                >
                  <Button
                    size="sm"
                    aria-label={`Play ${title}: ${name}`}
                    disabled={variantLayers(group, name).length === 0}
                    onClick={() => previewSound(variantLayers(group, name))}
                  >
                    <Play aria-hidden="true" className="size-4" />
                  </Button>
                  <span className="flex-1 font-semibold">
                    {name}
                    {DEFAULT_VARIANTS[group] === name && <span className="font-normal text-muted-foreground"> (default)</span>}
                  </span>
                  <label className="inline-flex items-center gap-2">
                    <input type="radio" name={group} checked={inUse} onChange={() => choose(group, name)} />
                    Use in game
                  </label>
                </li>
              )
            })}
          </ul>
        </section>
      ))}
    </main>
  )
}

export default SoundLab
