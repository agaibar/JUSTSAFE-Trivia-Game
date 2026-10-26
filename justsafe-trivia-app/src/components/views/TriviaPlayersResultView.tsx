import { useId, useState } from 'react'
import { Backpack, ChevronDown, CircleCheckBig, Trophy } from 'lucide-react'
import { useAutoRead } from '@/accessibility/useAutoRead'
import ListenButton from '@/components/accessibility/ListenButton'
import PlayerBadge from '@/components/quiz/PlayerBadge'
import { defaultPlayerName } from '@/components/quiz/quizText'
import TriviaKitPiece from '@/components/trivia/TriviaKitPiece'
import TriviaPieceReview, { type TriviaReviewItem } from '@/components/trivia/TriviaPieceReview'
import {
  BACK_TO_START_BUTTON,
  FIRST_TO_COMPLETE_LABEL,
  firstToCompleteText,
  GROUP_CONGRATULATIONS,
  KIT_COMPLETE_STATUS,
  kitPartsText,
  PLAY_AGAIN_BUTTON,
  playersResultSpeech,
  playerKitLabel,
  PLAYERS_KITS_TITLE,
  PLAYERS_REVIEW_HINT,
  questionsPlayedText,
  RESULT_LABEL,
  reviewPlayerButton,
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
  // Setup order, never sorted: every player's Kit, not a ranking.
  players: TriviaPlayerResult[]
  // The player who completed their Kit first (and ended the game).
  firstId: string
  onPlayAgain: () => void
  onExit: () => void
}

// The end of a One device Trivia game: who completed the Resilience Kit first,
// celebrated without ranking anyone, then every player's final Kit in setup order. Each
// player's questions open from their card (one player at a time, built only when opened)
// and, inside, piece by piece as in Single Player — never one long list of everyone.
function TriviaPlayersResultView({ players, firstId, onPlayAgain, onExit }: TriviaPlayersResultViewProps) {
  const headingRef = useFocusOnMount<HTMLHeadingElement>()
  const [openPlayerId, setOpenPlayerId] = useState<string | null>(null)
  const first = players.find((p) => p.id === firstId) ?? players[0]
  const summary = players.map((p) => {
    const parts = p.pieces.reduce((sum, { piece }) => sum + piece.parts, 0)
    const totalParts = p.pieces.reduce((sum, { piece }) => sum + piece.partsPerPiece, 0)
    return { ...p, parts, totalParts, complete: parts === totalParts }
  })
  const chunks = playersResultSpeech({ firstName: first.name, players: summary })
  useAutoRead('result', chunks)

  return (
    // Desktop / projection: wider, the player cards side by side.
    <section aria-labelledby="trivia-result-title" className="mx-auto flex w-full max-w-5xl flex-col gap-8 lg:gap-10">
      <div className="flex flex-col items-center gap-3 rounded-3xl border-2 border-border bg-card px-4 py-6 text-center">
        <span
          aria-hidden="true"
          className="trivia-celebrate grid size-20 place-items-center rounded-full border-4 border-reward-border bg-reward text-foreground shadow-md"
        >
          <Trophy className="size-10" />
        </span>
        <p className="text-base font-bold tracking-wider text-reward-foreground uppercase">{RESULT_LABEL}</p>
        <h1
          id="trivia-result-title"
          ref={headingRef}
          tabIndex={-1}
          className="text-2xl font-bold [overflow-wrap:anywhere] outline-none sm:text-3xl"
        >
          {firstToCompleteText(first.name)}
        </h1>
        <p className="text-lg font-semibold">{GROUP_CONGRATULATIONS}</p>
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
          {summary.map((player, index) => (
            <PlayerCard
              key={player.id}
              player={player}
              number={index + 1}
              isFirst={player.id === first.id}
              open={openPlayerId === player.id}
              // Opening a player closes the one that was open; pressing it again closes it.
              onToggle={() => setOpenPlayerId((id) => (id === player.id ? null : player.id))}
            />
          ))}
        </ul>
      </div>

      <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap">
        <Button size="touch" onClick={onPlayAgain}>
          {PLAY_AGAIN_BUTTON}
        </Button>
        <Button variant="outline" size="touch" onClick={onExit}>
          {BACK_TO_START_BUTTON}
        </Button>
      </div>
    </section>
  )
}

type PlayerCardProps = {
  player: TriviaPlayerResult & { parts: number; totalParts: number; complete: boolean }
  number: number
  isFirst: boolean
  open: boolean
  onToggle: () => void
}

// One player's final Kit: name, status (complete, or parts so far), the four pieces as
// mini pieces, and the entry to their questions.
function PlayerCard({ player, number, isFirst, open, onToggle }: PlayerCardProps) {
  const panelId = useId()
  const titleId = useId()
  // The open piece inside this player's review (one at a time).
  const [openPiece, setOpenPiece] = useState<CategoryId | null>(null)

  return (
    <li
      className={cn(
        'flex flex-col gap-3 rounded-2xl border-2 bg-card p-3',
        isFirst ? 'border-reward-border ring-2 ring-reward-border/40' : 'border-border',
      )}
    >
      <section aria-labelledby={titleId} className="flex flex-col gap-3">
        <div className="flex items-center gap-3">
          <PlayerBadge number={number} active={isFirst} />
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
              {player.complete ? KIT_COMPLETE_STATUS : kitPartsText(player.parts, player.totalParts)}
            </p>
            {/* Its own line, so a wrapped line never starts with a separator. */}
            <p className="text-base text-muted-foreground">{questionsPlayedText(player.questionsPlayed)}</p>
          </div>
        </div>

        <ul aria-label={playerKitLabel(player.name)} className="flex flex-wrap gap-1.5">
          {player.pieces.map(({ category, piece }) => (
            <TriviaKitPiece key={category.id} variant="mini" category={category} piece={piece} playerId={player.id} />
          ))}
        </ul>

        <Button
          variant="outline"
          aria-expanded={open}
          aria-controls={panelId}
          onClick={onToggle}
          className="h-auto min-h-12 justify-between gap-2 px-3 text-base whitespace-normal"
        >
          {reviewPlayerButton(player.name)}
          <ChevronDown
            aria-hidden="true"
            className={cn('size-5 shrink-0 transition-transform', open && 'rotate-180')}
          />
        </Button>

        {open && (
          <ul id={panelId} className="flex flex-col gap-3">
            {player.pieces.map(({ category, piece, stats, questions }, i) => (
              <TriviaPieceReview
                key={category.id}
                category={category}
                piece={piece}
                stats={stats}
                questions={questions}
                index={i}
                headingLevel={4}
                open={openPiece === category.id}
                onToggle={() => setOpenPiece((id) => (id === category.id ? null : category.id))}
              />
            ))}
          </ul>
        )}
      </section>
    </li>
  )
}

export default TriviaPlayersResultView
