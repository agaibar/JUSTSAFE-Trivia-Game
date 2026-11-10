import KitElementCard from '@/components/game/KitElementCard'
import type { ResilienceElement } from '@/types/resilienceKit'
import { collectedText, KIT_ELEMENTS_LABEL } from '@/components/game/gameText'

type KitStripProps = {
  // The whole kit for the session, locked elements included.
  elements: ResilienceElement[]
  unlockedIds: string[]
}

// The full kit, shown on the result screen. During the round only a compact
// status is shown (KitStatus).
function KitStrip({ elements, unlockedIds }: KitStripProps) {
  const collected = elements.filter((e) => unlockedIds.includes(e.id)).length

  return (
    <div className="flex flex-col gap-3">
      <p className="text-base text-muted-foreground">
        {collectedText(collected, elements.length)}
      </p>
      <ul aria-label={KIT_ELEMENTS_LABEL} className="grid grid-cols-1 gap-3">
        {elements.map((element) => (
          <li key={element.id}>
            <KitElementCard element={element} unlocked={unlockedIds.includes(element.id)} />
          </li>
        ))}
      </ul>
    </div>
  )
}

export default KitStrip
