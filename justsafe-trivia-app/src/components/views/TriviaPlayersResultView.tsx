import { useState, type CSSProperties } from 'react'
import { Trophy } from 'lucide-react'
import { useResultsArrival } from '@/audio/useResultsArrival'
import ListenButton from '@/components/accessibility/ListenButton'
import { AchievementMark, ResultPlayerCard, ResultPlayersGrid } from '@/components/results/ResultPlayers'
import { useOneOpen } from '@/components/review/reviewState'
import TriviaKitMap from '@/components/trivia/TriviaKitMap'
import TriviaPieceReview, { type TriviaReviewItem } from '@/components/trivia/TriviaPieceReview'
import {
  FIRST_TO_COMPLETE_LABEL,
  firstToCompleteText,
  NOBODY_COMPLETED_TEXT,
  GROUP_CONGRATULATIONS,
  kitPiecesText,
  playersResultSpeech,
  playerKitLabel,
  PLAYERS_KITS_TITLE,
  questionsPlayedText,
  togetherText,
  RESULT_LABEL,
} from '@/components/trivia/triviaText'
import ResultActions from '@/components/results/ResultActions'
import type { TriviaCategoryStats, TriviaPiece } from '@/core/trivia/triviaProgress'
import { useFocusOnMount } from '@/hooks/useFocusOnMount'
import { cn } from '@/lib/utils'
import type { Category, CategoryId } from '@/types/question'
import type { PlayerColor } from '@/types/quiz'
import '@/components/trivia/trivia.css'

export type TriviaPlayerResult = {
  id: string
  name: string
  // One device: the player's identity colour for the game.
  color?: PlayerColor
  questionsPlayed: number
  // The player's four pieces, each with its figures and questions (for the review).
  pieces: { category: Category; piece: TriviaPiece; stats: TriviaCategoryStats; questions: TriviaReviewItem[] }[]
}

type TriviaPlayersResultViewProps = {
  // Setup order (each keeps their number); shown from the strongest result (see below).
  players: TriviaPlayerResult[]
  // The player who completed their Kit first (and ended the game). Absent when the game
  // ended with nobody left to play (several devices).
  firstId?: string
  // Absent: no "Play again" (several devices).
  onPlayAgain?: () => void
  onChangeSettings?: () => void
  onExit: () => void
}

// The end of a Trivia game with several players (One device, several devices): who
// completed the Resilience Kit first, celebrated without ranking anyone, in a compact
// header (2026-11-23), then every player's card — their Kit, large, beside their name — the one who completed it first,
// then by correct answers (equal: setup order), each with their own number; no positions
// or podium. A card opens the player's four Kit pieces (one player at a time), and each
// piece its questions, as in Single Player — never one long list of everyone.
function TriviaPlayersResultView({ players, firstId, onPlayAgain, onChangeSettings, onExit }: TriviaPlayersResultViewProps) {
  const headingRef = useFocusOnMount<HTMLHeadingElement>()
  const [openPlayer, togglePlayer] = useOneOpen()
  // The open player's open piece, if any (closed again when the player closes).
  const [openCategory, setOpenCategory] = useState<CategoryId | null>(null)
  const first = players.find((p) => p.id === firstId)
  const summary = players.map((p) => {
    const parts = p.pieces.reduce((sum, { piece }) => sum + piece.parts, 0)
    const totalParts = p.pieces.reduce((sum, { piece }) => sum + piece.partsPerPiece, 0)
    const piecesComplete = p.pieces.filter(({ piece }) => piece.state === 'complete').length
    // Complete: the four pieces and the final question answered right (only the winner).
    const correct = p.pieces.reduce((sum, { stats }) => sum + stats.correct, 0)
    return { ...p, number: players.indexOf(p) + 1, parts, totalParts, piecesComplete, correct, complete: p.id === firstId }
  })
  // The strongest result first: the Kit completed, then the most correct answers; a stable
  // sort keeps setup order between equal results.
  const ordered = [...summary].sort(
    (a, b) => Number(b.complete) - Number(a.complete) || b.correct - a.correct,
  )
  // Complete pieces across every player: an achievement of the whole group.
  const piecesCompleted = summary.reduce((sum, p) => sum + p.piecesComplete, 0)
  const chunks = playersResultSpeech({ firstName: first?.name, players: ordered, piecesCompleted })
  // "See results": the end-of-game sound (as the Quiz's results), then the reading.
  useResultsArrival(chunks)

  return (
    // Desktop / projection: wider, the player cards two to a row.
    <section aria-labelledby="trivia-result-title" className="mx-auto flex w-full max-w-7xl flex-col gap-5 max-lg:gap-(--m-stack) h-short:lg:gap-2.5">
      {/* The celebration, compact (2026-11-23): the trophy beside the words from tablets, so
          the players' cards are seen at once. */}
      {/* Phones (mobile review, 2026-11-24): the trophy beside the words too, smaller, and
          Listen at the top right, so the four players are seen sooner. */}
      <div className="card-game relative flex flex-col items-center gap-3 overflow-hidden px-4 py-4 text-center max-sm:flex-row max-sm:items-start max-sm:px-3 max-sm:py-3 max-sm:text-left sm:flex-row sm:gap-5 sm:px-6 sm:text-left h-short:lg:py-3">
        {/* The final moment: the trophy arrives in a soft gold light (once). */}
        <span aria-hidden="true" className="trivia-final-light" />
        <span
          aria-hidden="true"
          className="trivia-celebrate relative grid size-16 shrink-0 place-items-center rounded-full border-4 border-reward-border bg-reward text-foreground shadow-ink-sm max-sm:hidden"
        >
          <Trophy className="size-8" />
        </span>
        <div className="relative flex min-w-0 flex-1 flex-col gap-1">
          {/* Phones: Listen at the card's top right (below), the eyebrow beside it, the title
              then across the whole width. */}
          <p className="eyebrow text-reward-foreground max-sm:flex max-sm:min-h-11 max-sm:items-center max-sm:gap-2 max-sm:pr-28">
            {/* Phones: the trophy as the eyebrow's mark, so the title has the card's width. */}
            <span
              aria-hidden="true"
              className="trivia-celebrate grid size-9 shrink-0 place-items-center rounded-full border-2 border-reward-border bg-reward text-foreground sm:hidden"
            >
              <Trophy className="size-5" />
            </span>
            {RESULT_LABEL}
          </p>
          <h1
            id="trivia-result-title"
            ref={headingRef}
            tabIndex={-1}
            className="display-title text-2xl [overflow-wrap:anywhere] outline-none max-sm:text-xl sm:text-3xl h-short:lg:text-2xl"
          >
            {first ? firstToCompleteText(first.name) : NOBODY_COMPLETED_TEXT}
          </h1>
          {/* What the group built together, not who lost. */}
          <p className="text-base max-sm:text-sm">
            <span className="font-semibold">{GROUP_CONGRATULATIONS}</span>{' '}
            {/* Phones and tablets (2026-11-25): the Kits below say it; for screen readers only. */}
            <span className="text-muted-foreground max-lg:sr-only">{togetherText(piecesCompleted)}</span>
          </p>
        </div>
        <div className="relative shrink-0 max-sm:absolute max-sm:top-3 max-sm:right-3 sm:self-start">
          <span className="contents sm:hidden">
            <ListenButton source="result" compact chunks={chunks} what="the results" />
          </span>
          <span className="contents max-sm:hidden">
            <ListenButton source="result" chunks={chunks} what="the results" />
          </span>
        </div>
      </div>

      {/* The players' Kits: named for screen readers only (2026-11-23), the cards say the rest
          (each one's button names its player). */}
      <section aria-labelledby="trivia-players-kits">
        <h2 id="trivia-players-kits" className="sr-only">
          {PLAYERS_KITS_TITLE}
        </h2>
        <ResultPlayersGrid uniform={openPlayer === null}>
          {ordered.map((player, index) => {
            const isFirst = player.id === first?.id
            const open = openPlayer === player.id
            return (
              <ResultPlayerCard
                key={player.id}
                number={player.number}
                name={player.name}
                color={player.color}
                headingLevel={3}
                first={isFirst}
                style={{ '--i': index } as CSSProperties}
                className={cn('trivia-piece-in', isFirst && 'trivia-first')}
                // Trivia's winner is who completed the Kit first (not the most correct
                // answers): a gold label under the name, and the gold frame; never a rank.
                tags={
                  isFirst ? (
                    <span className="inline-flex items-center gap-1.5 rounded-full border-2 border-reward-border bg-reward px-2.5 py-0.5 text-base leading-snug font-semibold text-foreground max-sm:px-2 max-sm:text-sm max-sm:whitespace-nowrap h-short:py-0">
                      <Trophy aria-hidden="true" className="size-4 shrink-0" />
                      {FIRST_TO_COMPLETE_LABEL}
                    </span>
                  ) : undefined
                }
                // Phones and tablets (2026-11-25): a trophy right after the name instead (the
                // title above says who completed it first).
                nameMark={isFirst ? <AchievementMark icon={Trophy} /> : undefined}
                open={open}
                onToggle={() => {
                  togglePlayer(player.id)
                  setOpenCategory(null)
                }}
                visual={
                  // The Kit, large: its pieces and their states are the result. Beside the
                  // words it takes the whole height of its half (a small margin around);
                  // above them (narrow cards), a fixed large size.
                  <TriviaKitMap
                    pieces={player.pieces}
                    playerId={player.id}
                    core={player.complete ? 'complete' : 'none'}
                    className="trivia-kitmap-fine block aspect-square size-48 @lg:absolute @lg:top-2 @lg:left-1/2 @lg:h-[calc(100%-1rem)] @lg:w-auto @lg:-translate-x-1/2"
                  />
                }
                summary={<PlayerKit player={player} />}
              >
                {() => (
                  // The collection: each category opens its questions (closed at first).
                  <ul aria-label={playerKitLabel(player.name)} className="grid items-start gap-2 md:standard-text:grid-cols-2">
                    {player.pieces.map(({ category, piece, stats, questions }, i) => (
                      <TriviaPieceReview
                        key={category.id}
                        category={category}
                        piece={piece}
                        stats={stats}
                        questions={questions}
                        index={i}
                        headingLevel={4}
                        open={openCategory === category.id}
                        onToggle={() => setOpenCategory((c) => (c === category.id ? null : category.id))}
                      />
                    ))}
                  </ul>
                )}
              </ResultPlayerCard>
            )
          })}
        </ResultPlayersGrid>
      </section>

      <ResultActions onPlayAgain={onPlayAgain} onChangeSettings={onChangeSettings} onExit={onExit} />
    </section>
  )
}

type PlayerKitProps = {
  player: TriviaPlayerResult & { piecesComplete: number; complete: boolean }
}

// A player's result in words, beside their Kit: the pieces they completed (the one who
// completed it first has their gold label instead), and the questions they played.
function PlayerKit({ player }: PlayerKitProps) {
  return (
    // Tablets (mobile review, 2026-11-24): one line, separated by a dot. Phones (2026-11-25):
    // one line each, never a dot at the start of a wrapped line.
    <div className="flex flex-col max-lg:flex-row max-lg:flex-wrap max-lg:items-baseline max-lg:gap-x-1.5 max-sm:flex-col max-sm:text-sm sm:max-lg:[&>p+p]:before:mr-1.5 sm:max-lg:[&>p+p]:before:content-['·']">
      {!player.complete && (
        <p className="font-semibold">{kitPiecesText(player.piecesComplete, player.pieces.length)}</p>
      )}
      <p className="text-base text-muted-foreground max-sm:text-sm">{questionsPlayedText(player.questionsPlayed)}</p>
    </div>
  )
}

export default TriviaPlayersResultView
