import { useId, useState, type CSSProperties } from 'react'
import { Backpack, CircleCheckBig, Trophy } from 'lucide-react'
import { useResultsArrival } from '@/audio/useResultsArrival'
import ListenButton from '@/components/accessibility/ListenButton'
import PlayerBadge from '@/components/quiz/PlayerBadge'
import { defaultPlayerName } from '@/components/quiz/quizText'
import TriviaKitMap from '@/components/trivia/TriviaKitMap'
import TriviaPieceReview, { type TriviaReviewItem } from '@/components/trivia/TriviaPieceReview'
import {
  BACK_TO_START_BUTTON,
  FIRST_TO_COMPLETE_LABEL,
  firstToCompleteText,
  NOBODY_COMPLETED_TEXT,
  GROUP_CONGRATULATIONS,
  KIT_COMPLETE_STATUS,
  playerKitText,
  PLAY_AGAIN_BUTTON,
  playersResultSpeech,
  playerKitLabel,
  PLAYERS_KITS_TITLE,
  PLAYERS_REVIEW_HINT,
  questionsPlayedText,
  togetherText,
  RESULT_LABEL,
} from '@/components/trivia/triviaText'
import { Button } from '@/components/ui/button'
import type { TriviaCategoryStats, TriviaPiece } from '@/core/trivia/triviaProgress'
import { useFocusOnMount } from '@/hooks/useFocusOnMount'
import { cn } from '@/lib/utils'
import type { Category, CategoryId } from '@/types/question'
import '@/components/trivia/trivia.css'

export type TriviaPlayerResult = {
  id: string
  name: string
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
  onExit: () => void
}

// The end of a One device Trivia game: who completed the Resilience Kit first,
// celebrated without ranking anyone, then every player's final Kit — the one who completed
// it first, then by correct answers (equal: setup order), each with their own number; no
// positions or podium. Each
// player's questions open from their card (one player at a time, built only when opened)
// and, inside, piece by piece as in Single Player — never one long list of everyone.
function TriviaPlayersResultView({ players, firstId, onPlayAgain, onExit }: TriviaPlayersResultViewProps) {
  const headingRef = useFocusOnMount<HTMLHeadingElement>()
  // The one open category on the screen (whose and which), if any.
  const [open, setOpen] = useState<{ playerId: string; categoryId: CategoryId } | null>(null)
  const first = players.find((p) => p.id === firstId)
  const summary = players.map((p) => {
    const parts = p.pieces.reduce((sum, { piece }) => sum + piece.parts, 0)
    const totalParts = p.pieces.reduce((sum, { piece }) => sum + piece.partsPerPiece, 0)
    // Complete: the four pieces and the final question answered right (only the winner).
    const correct = p.pieces.reduce((sum, { stats }) => sum + stats.correct, 0)
    return { ...p, number: players.indexOf(p) + 1, parts, totalParts, correct, complete: p.id === firstId }
  })
  // The strongest result first: the Kit completed, then the most correct answers; a stable
  // sort keeps setup order between equal results.
  const ordered = [...summary].sort(
    (a, b) => Number(b.complete) - Number(a.complete) || b.correct - a.correct,
  )
  // Complete pieces across every player: an achievement of the whole group.
  const piecesCompleted = players.reduce(
    (sum, p) => sum + p.pieces.filter(({ piece }) => piece.state === 'complete').length,
    0,
  )
  const chunks = playersResultSpeech({ firstName: first?.name, players: ordered, piecesCompleted })
  // "See results": the end-of-game sound (as the Quiz's results), then the reading.
  useResultsArrival(chunks)

  return (
    // Desktop / projection: wider, the player cards side by side.
    <section aria-labelledby="trivia-result-title" className="mx-auto flex w-full max-w-5xl flex-col gap-8 lg:gap-10">
      <div className="card-game relative flex flex-col items-center gap-3 overflow-hidden px-4 py-8 text-center lg:py-10">
        {/* The final moment: the trophy arrives in a soft gold light (once). */}
        <span aria-hidden="true" className="trivia-final-light" />
        <span
          aria-hidden="true"
          className="trivia-celebrate relative grid size-20 place-items-center rounded-full border-4 border-reward-border bg-reward text-foreground shadow-ink-sm lg:size-24"
        >
          <Trophy className="size-10 lg:size-12" />
        </span>
        <p className="eyebrow relative text-reward-foreground">{RESULT_LABEL}</p>
        <h1
          id="trivia-result-title"
          ref={headingRef}
          tabIndex={-1}
          className="display-title relative text-3xl [overflow-wrap:anywhere] outline-none sm:text-4xl lg:text-5xl"
        >
          {first ? firstToCompleteText(first.name) : NOBODY_COMPLETED_TEXT}
        </h1>
        <p className="relative text-lg font-semibold lg:text-xl">{GROUP_CONGRATULATIONS}</p>
        {/* What the group built together, not who lost. */}
        <p className="relative text-base text-muted-foreground lg:text-lg">{togetherText(piecesCompleted)}</p>
        <ListenButton source="result" chunks={chunks} what="the results" />
      </div>

      <div className="flex flex-col gap-3">
        <div className="flex flex-col gap-1">
          <h2 className="flex items-center gap-2 text-lg font-semibold">
            <Backpack aria-hidden="true" className="size-5 text-primary" />
            {PLAYERS_KITS_TITLE}
          </h2>
          <p className="text-base text-muted-foreground">{PLAYERS_REVIEW_HINT}</p>
        </div>
        <ul className="grid gap-3 lg:grid-cols-2 lg:items-start lg:gap-4">
          {ordered.map((player, index) => (
            <PlayerCard
              key={player.id}
              index={index}
              player={player}
              number={player.number}
              isFirst={player.id === first?.id}
              openCategory={open?.playerId === player.id ? open.categoryId : null}
              // One category open on the whole screen: opening one closes the one that was
              // open (any player); pressing it again closes it.
              onToggle={(categoryId) =>
                setOpen((o) =>
                  o?.playerId === player.id && o.categoryId === categoryId ? null : { playerId: player.id, categoryId },
                )
              }
            />
          ))}
        </ul>
      </div>

      <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap">
        {onPlayAgain && (
          <Button size="touch" onClick={onPlayAgain}>
            {PLAY_AGAIN_BUTTON}
          </Button>
        )}
        <Button variant={onPlayAgain ? 'outline' : 'default'} size="touch" onClick={onExit}>
          {BACK_TO_START_BUTTON}
        </Button>
      </div>
    </section>
  )
}

type PlayerCardProps = {
  player: TriviaPlayerResult & { parts: number; totalParts: number; complete: boolean }
  number: number
  // Position, for the staggered entrance.
  index: number
  isFirst: boolean
  // This player's open category, if the open one is theirs.
  openCategory: CategoryId | null
  onToggle: (categoryId: CategoryId) => void
}

// One player's final Kit: the Kit itself (V5.2, as far as they built it), name and status
// (complete, or parts so far), then the four categories — each is both a Kit piece and the way into its questions (Player → 4
// categories → questions), as on the Single Player result.
function PlayerCard({ player, number, index, isFirst, openCategory, onToggle }: PlayerCardProps) {
  const titleId = useId()

  return (
    <li
      style={{ '--i': index } as CSSProperties}
      className={cn(
        'trivia-piece-in card-game flex flex-col gap-3 p-3 lg:p-4',
        // The first Kit: a gold frame (and the label below), never a rank.
        isFirst && 'trivia-first outline-3 outline-offset-3 outline-reward-border',
      )}
    >
      <section aria-labelledby={titleId} className="flex flex-col gap-3">
        <div className="flex items-center gap-3">
          <TriviaKitMap
            pieces={player.pieces}
            playerId={player.id}
            core={player.complete ? 'complete' : 'none'}
            className="block size-24 shrink-0 lg:size-28"
          />
          <PlayerBadge number={number} active={isFirst} className="self-start" />
          <div className="flex min-w-0 flex-1 flex-col">
            <h3 id={titleId} className="text-lg font-bold [overflow-wrap:anywhere]">
              {player.name !== defaultPlayerName(number) && (
                <span className="sr-only">{defaultPlayerName(number)}: </span>
              )}
              {player.name}
            </h3>
            {/* The first Kit is celebrated by a label, not a rank. */}
            {isFirst && (
              <p className="inline-flex items-center gap-1 text-sm font-bold tracking-wide text-reward-foreground uppercase">
                <Trophy aria-hidden="true" className="size-4 shrink-0" />
                {FIRST_TO_COMPLETE_LABEL}
              </p>
            )}
            {/* Complete is said by the tick and the words, not by the gold alone. */}
            <p
              className={cn(
                'inline-flex flex-wrap items-center gap-x-1 text-base font-semibold',
                player.complete ? 'text-reward-foreground' : 'text-muted-foreground',
              )}
            >
              {player.complete && <CircleCheckBig aria-hidden="true" className="size-4 shrink-0" />}
              {player.complete ? KIT_COMPLETE_STATUS : playerKitText(player)}
            </p>
            {/* Its own line, so a wrapped line never starts with a separator. */}
            <p className="text-base text-muted-foreground">{questionsPlayedText(player.questionsPlayed)}</p>
          </div>
        </div>

        {/* The collection: each category opens its questions (closed at first). */}
        <ul aria-label={playerKitLabel(player.name)} className="flex flex-col gap-2">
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
              onToggle={() => onToggle(category.id)}
            />
          ))}
        </ul>
      </section>
    </li>
  )
}

export default TriviaPlayersResultView
