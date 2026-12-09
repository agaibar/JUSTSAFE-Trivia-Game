import { QuizMark, TriviaMark } from '@/components/game/GameModePicker'
import { FacilitatorTag } from '@/components/profile/RecentGames'
import GameReview from '@/components/review/GameReview'
import { recordLines } from '@/history/historyText'
import { useFocusOnMount } from '@/hooks/useFocusOnMount'
import type { GameRecord } from '@/types/gameRecord'

type GameRecordReviewProps = { record: GameRecord }

// A recent game's questions and answers in the Profile, in place of the page: the game in
// a few words, then the same review as on the Quiz result (GameReview). Its title and its
// one Back ("Back to Profile", "Back to last 10 games") are the panel's top bar
// (profilePage, 2026-12-09): none here, so the game starts right under the bar.
function GameRecordReview({ record }: GameRecordReviewProps) {
  const headingRef = useFocusOnMount<HTMLHeadingElement>()
  const lines = recordLines(record)
  // A session this device facilitated (as in Recent games).
  const facilitated = record.holderId === null
  return (
    <div className="flex flex-col gap-3">
      {/* The game in a few words, on the page itself — not a card, so it never reads as one
          more category (2026-12-09): its mode mark (as in Recent games), then what and
          when, then how it was played and the result, in two lines. */}
      <div className="flex items-center gap-3 max-sm:gap-2.5">
        {record.gameType === 'trivia' ? <TriviaMark size="size-11" contained /> : <QuizMark size="size-11" />}
        <div className="flex min-w-0 flex-1 flex-col leading-snug">
          <div className="flex flex-wrap items-baseline gap-x-2">
            <h3 ref={headingRef} tabIndex={-1} className="text-xl leading-tight font-bold outline-none">
              {lines.title}
              <span className="sr-only">, </span>
              <span className="ml-2 text-base font-normal text-muted-foreground">{lines.date}</span>
            </h3>
            {facilitated && <FacilitatorTag className="self-center py-0" />}
          </div>
          <p className="flex flex-wrap items-baseline gap-x-3 text-base leading-snug">
            <span className="text-muted-foreground">{lines.mode}</span>
            {/* Facilitated: the tag says it (as on its card); no line saying it again. */}
            {!facilitated && <span className="font-semibold">{lines.result}</span>}
          </p>
        </div>
      </div>
      <GameReview record={record} headingLevel={4} />
    </div>
  )
}

export default GameRecordReview
