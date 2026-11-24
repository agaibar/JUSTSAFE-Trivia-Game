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
import { PLAYER_NAME_ONE_LINE } from '@/components/quiz/playerNames'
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
  // The players in the order they play, the first one drawn at the top (one in Single
  // Player: no turn order shown); One device: each with their colour for the game.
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
  // The game in a few lines. With several players (2026-11-20) it goes under what to do, on
  // the left: the right keeps who plays, who goes first and Start, so four players fit.
  const yourGame = (
    <div className="flex flex-col gap-1 rounded-xl bg-muted px-4 py-3">
      <h2 className="eyebrow text-muted-foreground">
        {PRE_GAME_TEXT.yourGame}
      </h2>
      {summary.map((line) => (
        <p key={line} className="text-base">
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
        <div className="flex flex-col gap-5 p-5 sm:p-6 lg:grid lg:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)] lg:items-start lg:gap-x-10 lg:gap-y-6 lg:p-8 h-short:lg:gap-y-4 h-short:lg:py-5">
          {/* Listen beside the title, or under it when there is no room (phones). */}
          <div className="flex flex-wrap items-start gap-x-4 gap-y-3 lg:col-span-2">
            {mode === "trivia" ? (
              <TriviaMark />
            ) : (
              <QuizMark size="size-12 sm:size-14" />
            )}
            <div className="flex min-w-0 flex-1 basis-56 flex-col gap-1">
              <p className="eyebrow text-muted-foreground">{content.eyebrow}</p>
              <h1
                id="pre-game-title"
                ref={headingRef}
                tabIndex={-1}
                className="text-2xl font-bold outline-none sm:text-3xl"
              >
                {content.title}
              </h1>
            </div>
            <div className="ml-auto shrink-0">
              <ListenButton
                source="pre-game"
                chunks={preGameSpeech(content, players)}
                what={PRE_GAME_TEXT.listenWhat}
              />
            </div>
          </div>

          <div className="flex flex-col gap-5 h-short:lg:gap-4">
            <p className="text-lg">{content.intro}</p>

            <ul className="flex flex-col gap-3 h-short:lg:gap-2">
              {content.points.map(({ icon, text }) => {
                const Icon = ICONS[icon];
                return (
                  <li key={text} className="flex items-center gap-4">
                    <span
                      aria-hidden="true"
                      className="grid size-12 shrink-0 place-items-center rounded-xl bg-primary text-primary-foreground"
                    >
                      <Icon className="size-6" />
                    </span>
                    <span className="min-w-0">{text}</span>
                  </li>
                );
              })}
            </ul>
            {together && yourGame}
          </div>

          <div className="flex flex-col gap-5 h-short:lg:gap-4">
            {together && (
              // One column, centred in this half (2026-11-24): every player on their own
              // row, so names have the width; the buttons below are centred on it too.
              <div className="mx-auto flex w-full max-w-md flex-col gap-2">
                <h2 className="text-lg font-semibold">
                  {PRE_GAME_TEXT.turnOrder}
                </h2>
                {/* The real order of the turns (2026-11-24): the number is the position in
                    it (1 plays first), the circle the player's colour for the game; a name too
                    long for its place ends in an ellipsis (it is read whole). */}
                {/* Every row as tall as the others (2026-11-24): a name is always one line
                    (then "…"), so none stands out. One player per row, at every size. */}
                <ol className="grid auto-rows-fr grid-cols-[minmax(0,1fr)] gap-2">
                  {players.map((player, i) => (
                    <li
                      key={i}
                      className="flex max-w-full min-w-0 items-center gap-2 rounded-full border-2 border-border bg-card py-1 pr-4 pl-3"
                    >
                      <span className="w-4 shrink-0 text-center text-lg font-bold tabular-nums">
                        {i + 1}
                      </span>
                      <PlayerBadge number={i + 1} color={player.color} />
                      <span title={player.name} className={cn('min-w-0 font-semibold', PLAYER_NAME_ONE_LINE)}>
                        {player.name}
                      </span>
                    </li>
                  ))}
                </ol>
              </div>
            )}

            {!together && yourGame}

            <div className="flex flex-col gap-3">
              {/* With players (2026-11-24): centred under their four cards, the same width. */}
              <div className={cn('flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center', together && 'sm:justify-center')}>
                <Button
                  size="touch"
                  className="w-full sm:w-auto sm:min-w-48"
                  onClick={onStart}
                >
                  <Play aria-hidden="true" />
                  {PRE_GAME_TEXT.start}
                </Button>
                <Button
                  size="touch"
                  variant="outline"
                  className="w-full sm:w-auto"
                  onClick={onBack}
                >
                  <ArrowLeft aria-hidden="true" />
                  {PRE_GAME_TEXT.backToSetup}
                </Button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

export default PreGameView;
