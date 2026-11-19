import { ArrowLeft } from 'lucide-react'
import { FacilitatorTag } from '@/components/profile/RecentGames'
import GameReview from '@/components/review/GameReview'
import { Button } from '@/components/ui/button'
import { recordLines } from '@/history/historyText'
import { useFocusOnMount } from '@/hooks/useFocusOnMount'
import type { GameRecord } from '@/types/gameRecord'

type GameRecordReviewProps = {
  record: GameRecord
  // "Back to Profile", or "Back to last 10 games" when opened from that list. Without
  // onBack (opened straight from Home) there is no back button here: the panel's own Back
  // returns to Home.
  backLabel?: string
  onBack?: () => void
}

// A recent game's questions and answers in the Profile, in place of the page: the game in
// a few words, then the same review as on the Quiz result (GameReview).
function GameRecordReview({ record, backLabel, onBack }: GameRecordReviewProps) {
  const headingRef = useFocusOnMount<HTMLHeadingElement>()
  const lines = recordLines(record)
  return (
    <div className="flex flex-col gap-6">
      {onBack && (
        <Button
          variant="outline"
          size="touch"
          // Long labels wrap (Extra large text on phones) instead of overflowing.
          className="h-auto min-h-14 self-start py-3 text-left whitespace-normal"
          onClick={onBack}
        >
          <ArrowLeft aria-hidden="true" />
          {backLabel}
        </Button>
      )}
      <div className="flex flex-col gap-1">
        <h3 ref={headingRef} tabIndex={-1} className="text-xl font-bold outline-none">
          {lines.title} · {lines.date}
        </h3>
        {record.holderId === null && <FacilitatorTag />}
        <p className="text-base text-muted-foreground">{lines.mode}</p>
        <p className="text-base font-semibold">{lines.result}</p>
      </div>
      <GameReview record={record} headingLevel={4} />
    </div>
  )
}

export default GameRecordReview
