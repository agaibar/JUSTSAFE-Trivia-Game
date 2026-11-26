import {
  ArrowLeft,
  Backpack,
  CircleCheck,
  Dices,
  Lightbulb,
  Play,
  Repeat,
  Trophy,
  type LucideIcon,
} from "lucide-react";
import ListenButton from "@/components/accessibility/ListenButton";
import {
  QuizMark,
  TriviaMark,
  type SetupGameMode,
} from "@/components/game/GameModePicker";
import {
  PRE_GAME_TEXT,
  preGameSpeech,
  type PreGameContent,
  type PreGamePointIcon,
} from "@/components/game/preGameText";
import PlayerBadge from "@/components/quiz/PlayerBadge";
import { Button } from "@/components/ui/button";
import { useFocusOnMount } from "@/hooks/useFocusOnMount";
import type { PlayerColor } from "@/types/quiz";
import { PLAYER_NAME_ONE_LINE, playerInitials } from '@/components/quiz/playerNames'
import StickyAction from '@/components/game/StickyAction'
import type { CSSProperties } from 'react'
import { cn } from '@/lib/utils'

const ICONS: Record<PreGamePointIcon, LucideIcon> = {
  die: Dices,
  answer: CircleCheck,
  kit: Backpack,
  learn: Lightbulb,
  turns: Repeat,
  results: Trophy,
};

type PreGameViewProps = {
  mode: SetupGameMode;
  content: PreGameContent;
  // Who plays (one in Single Player: none shown); One device: each with their colour for
  // the game, in the set-up's order — the order of play is drawn by Start game.
  players: { name: string; color?: PlayerColor }[];
  // The chosen game in a few words (the set-up's "Your game").
  summary: string[];
  onStart: () => void;
  onBack: () => void;
};

// The short welcome just before a local game (2026-11-20): what the players are about to
// do, the rule they need, and Start game. Presentational only: the set-up owns the
// configuration and starts the game; Back returns to it with every choice kept.
function PreGameView({
  mode,
  content,
  players,
  summary,
  onStart,
  onBack,
}: PreGameViewProps) {
  const headingRef = useFocusOnMount<HTMLHeadingElement>();
  const together = players.length > 1;
  // Phones and tablets: each colour circle shows its player's initial (as in the game).
  const initials = playerInitials(players.map((p) => p.name));
  // The game in a few lines. With several players (2026-11-20) it goes under what to do, on
  // the left: the right keeps who plays, who goes first and Start, so four players fit.
  const yourGame = (
    // Phones (mobile review, 2026-11-24): its lines run on as one, separated by dots — as
    // running text (2026-11-25), so the time limit follows the rest on the same line where
    // it fits instead of starting a line of its own (and is never split).
    // Tablets too (2026-11-25): running text across the width, no empty space on the right.
    <div className="flex flex-col gap-1 rounded-xl bg-muted px-4 py-3 max-lg:block max-sm:px-3 max-sm:py-2 max-lg:[&>p+p]:before:mx-1.5 max-lg:[&>p+p]:before:content-['·']">
      {/* Phones (2026-11-25): the label opens the line instead of taking one of its own,
          a little darker than the line it opens, so it stands apart from it. */}
      <h2 className="eyebrow text-muted-foreground max-lg:mr-1.5 max-lg:inline max-lg:text-foreground/80">
        {PRE_GAME_TEXT.yourGame}
      </h2>
      {summary.map((line, i) => (
        <p key={line} className={cn('text-base max-lg:inline', i > 0 && 'max-lg:whitespace-nowrap')}>
          {line}
        </p>
      ))}
    </div>
  );

  return (
    // Large screens: what to do on the left; who plays, the game and Start on the right,
    // so the whole welcome is seen at once. One column on phones and tablets.
    // Centred in the height the window leaves (2026-11-23): the spare height is shared above
    // and below the card instead of left empty under it; the card keeps its own height. With
    // no spare height (phones, large text) it starts at the top as before.
    <section
      aria-labelledby="pre-game-title"
      className="mx-auto my-auto flex w-full max-w-3xl flex-col lg:max-w-5xl"
    >
      {/* A game card with the ochre band (as Join a room and the results). */}
      <div className="card-game flex flex-col overflow-hidden">
        <div
          aria-hidden="true"
          className="h-2 border-b-2 border-ink bg-reward"
        />
        {/* A short window (under 50rem high, 2026-11-20): a little less air, so four
            players, the game and Start fit the window. */}
        <div className="flex flex-col gap-5 p-5 max-sm:gap-3 max-sm:p-(--m-card-pad) sm:p-6 sm:max-lg:gap-4 lg:grid lg:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)] lg:items-start lg:gap-x-10 lg:gap-y-6 lg:p-8 h-short:lg:gap-y-4 h-short:lg:py-5">
          {/* Listen beside the title, or under it when there is no room (phones). */}
          {/* Phones and tablets (mobile review, 2026-11-24): one row — the mark, the title,
              Listen at the right — never Listen on a row of its own. */}
          <div className="flex flex-wrap items-start gap-x-4 gap-y-3 max-lg:flex-nowrap max-lg:items-center max-lg:gap-x-3 lg:col-span-2">
            {mode === "trivia" ? (
              <TriviaMark size="size-12 max-sm:size-10 sm:size-14" />
            ) : (
              <QuizMark size="size-12 max-sm:size-10 sm:size-14" />
            )}
            <div className="flex min-w-0 flex-1 basis-56 flex-col gap-1 max-lg:basis-auto max-sm:gap-0.5">
              <p className="eyebrow text-muted-foreground">{content.eyebrow}</p>
              <h1
                id="pre-game-title"
                ref={headingRef}
                tabIndex={-1}
                className="text-2xl font-bold outline-none max-sm:text-xl max-sm:leading-tight sm:text-3xl"
              >
                {content.title}
              </h1>
            </div>
            <div className="ml-auto shrink-0">
              <span className="contents lg:hidden">
                <ListenButton
                  source="pre-game"
                  compact
                  chunks={preGameSpeech(content, players)}
                  what={PRE_GAME_TEXT.listenWhat}
                />
              </span>
              <span className="contents max-lg:hidden">
                <ListenButton
                  source="pre-game"
                  chunks={preGameSpeech(content, players)}
                  what={PRE_GAME_TEXT.listenWhat}
                />
              </span>
            </div>
          </div>

          <div className="flex flex-col gap-5 max-sm:gap-3 sm:max-lg:gap-4 h-short:lg:gap-4">
            {/* Phones: for screen readers only — the three points below say it (Listen reads it too). */}
            <p className="text-lg max-sm:sr-only">{content.intro}</p>

            <ul className="flex flex-col gap-3 max-sm:gap-2 h-short:lg:gap-2">
              {content.points.map(({ icon, text }) => {
                const Icon = ICONS[icon];
                return (
                  <li key={text} className="flex items-center gap-4 max-sm:gap-3">
                    <span
                      aria-hidden="true"
                      className="grid size-12 shrink-0 place-items-center rounded-xl bg-primary text-primary-foreground max-sm:size-9 max-sm:rounded-lg"
                    >
                      <Icon className="size-6 max-sm:size-5" />
                    </span>
                    <span className="min-w-0 max-sm:text-base max-sm:leading-snug">{text}</span>
                  </li>
                );
              })}
            </ul>
            {together && yourGame}
          </div>

          <div className="flex flex-col gap-5 max-sm:gap-3 sm:max-lg:gap-4 h-short:lg:gap-4">
            {together && (
              // One column, centred in this half (2026-11-24): every player on their own
              // row, so names have the width; the buttons below are centred on it too.
              <div className="mx-auto flex w-full max-w-md flex-col gap-2 max-lg:max-w-none max-sm:gap-1.5">
                <h2 className="text-lg font-semibold max-sm:text-base">
                  {PRE_GAME_TEXT.players}
                </h2>
                {/* Who plays (2026-11-26): the circle is the player's colour for the game, no
                    number — the order of play is not known yet: Start game draws it. A name
                    too long for its place ends in an ellipsis (it is read whole). */}
                {/* Every row as tall as the others (2026-11-24): a name is always one line
                    (then "…"), so none stands out. One player per row, at every size. */}
                {/* Phones and tablets (mobile review, 2026-11-24): two columns only when each
                    one shows the longest name whole (--name-col: its length plus the number and
                    the circle); otherwise one, as from 1024px. */}
                <ol
                  className="grid auto-rows-fr grid-cols-[minmax(0,1fr)] gap-2 max-lg:grid-cols-[repeat(auto-fit,minmax(min(100%,var(--name-col)),1fr))] max-sm:gap-1.5"
                  style={{ '--name-col': `calc(${Math.max(...players.map((p) => p.name.length))}ch + 5.5rem)` } as CSSProperties}
                >
                  {players.map((player, i) => (
                    <li
                      key={i}
                      className="flex max-w-full min-w-0 items-center gap-2 rounded-full border-2 border-border bg-card py-1 pr-4 pl-3 max-sm:py-0.5"
                    >
                      <PlayerBadge number={i + 1} color={player.color} label={initials[i]} className="max-lg:size-7" />
                      <span title={player.name} className={cn('min-w-0 font-semibold', PLAYER_NAME_ONE_LINE)}>
                        {player.name}
                      </span>
                    </li>
                  ))}
                </ol>
              </div>
            )}

            {!together && yourGame}

            <StickyAction className="flex flex-col gap-3">
              {/* With players (2026-11-24): centred under their four cards, the same width.
                  Phones (mobile review): both on one row, Back first, Start the wider. */}
              <div className={cn('flex flex-col gap-3 max-sm:grid max-sm:grid-cols-[auto_minmax(0,1fr)] max-sm:gap-2 sm:flex-row sm:flex-wrap sm:items-center', together && 'sm:justify-center')}>
                <Button
                  size="touch"
                  className="w-full max-sm:px-3 sm:w-auto sm:min-w-48"
                  onClick={onStart}
                >
                  <Play aria-hidden="true" />
                  {PRE_GAME_TEXT.start}
                </Button>
                <Button
                  size="touch"
                  variant="outline"
                  className="w-full max-sm:order-first max-sm:px-3 sm:w-auto"
                  onClick={onBack}
                >
                  <ArrowLeft aria-hidden="true" />
                  {PRE_GAME_TEXT.backToSetup}
                </Button>
              </div>
            </StickyAction>
          </div>
        </div>
      </div>
    </section>
  );
}

export default PreGameView;
