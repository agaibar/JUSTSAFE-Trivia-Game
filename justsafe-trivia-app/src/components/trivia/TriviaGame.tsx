import { useEffect, useRef, useState } from 'react'
import { speech } from '@/accessibility/speech'
import { afterCue } from '@/audio/cues'
import { useSoundCue } from '@/audio/useSoundCue'
import type { AutoContinue } from '@/components/game/autoContinueText'
import { playerInitials } from '@/components/quiz/playerNames'
import { turnLabel } from '@/components/quiz/quizText'
import TriviaGameComplete from '@/components/trivia/TriviaGameComplete'
import TriviaKitRow from '@/components/trivia/TriviaKitRow'
import TriviaKitSpotlight, { SPOTLIGHT_OUT } from '@/components/trivia/TriviaKitSpotlight'
import TriviaPlayersPanel, { TriviaOthersStrip } from '@/components/trivia/TriviaPlayersPanel'
import { questionPositionText } from '@/components/game/gameText'
import TriviaRewardFlight, { type RewardFlightEvent } from '@/components/trivia/TriviaRewardFlight'
import { MOTION, reducedMotion } from '@/components/trivia/motion'
import { useMediaQuery } from '@/hooks/useMediaQuery'
import { triviaReview } from '@/components/trivia/triviaReview'
import {
  answerOfLabel,
  FINAL_QUESTION_LABEL,
  nextActionLabel,
  PLAYER_AWAY_TEXT,
  TIMED_OUT_VERDICT,
  timedOutVerdict,
  triviaRewardLines,
  YOUR_TURN_TITLE,
} from '@/components/trivia/triviaText'
import QuestionView from '@/components/views/QuestionView'
import TriviaChooseView from '@/components/views/TriviaChooseView'
import TriviaDieView from '@/components/views/TriviaDieView'
import TriviaPlayersResultView from '@/components/views/TriviaPlayersResultView'
import TriviaResultView from '@/components/views/TriviaResultView'
import { turnOrder } from '@/core/random'
import { dieFaces } from '@/core/trivia/die'
import {
  getCurrentPlayer,
  getCurrentTriviaQuestion,
  getKitCompletedBy,
  getNextPlayer,
} from '@/core/trivia/triviaEngine'
import {
  hasWon,
  isInFinal,
  questionsPlayed,
  triviaKit,
  triviaRewardForLastAnswer,
  type TriviaPiece,
} from '@/core/trivia/triviaProgress'
import { cn } from '@/lib/utils'
import type { Category, CategoryId, Question } from '@/types/question'
import type { TriviaSession } from '@/types/trivia'

// With reduced motion the reward lands with the answer: its sound waits for the answer's.
const REWARD_AFTER_ANSWER_MS = 400
const PHONE_QUERY = '(width < 40rem)'
// The complete Kit's core lighting up (trivia.css, trivia-core-light), seen before the
// celebration opens (2026-12-17).
const KIT_CORE_LIGHT_MS = 900
// The final question answered right, without the golden piece's flight (not expected): the
// celebration once the explanation has been read aloud, and never sooner than this.
const CELEBRATION_AFTER_MS = 3000

// Several devices (Multiplayer, RoomView): the game runs on the server and this device is
// one of its players.
export type TriviaRemote = {
  // This device's player.
  you: string
  // This device may act now (the active player, connected). Otherwise each screen shows
  // what this device waits for instead of its controls.
  canAct: boolean
  // In the learning state: who plays next, from the server (null: nobody, the game ends).
  nextPlayerId: string | null
  // While the question is open: the option the active player has chosen, not confirmed
  // yet (seen on the other devices; restored on the active one after a reload), or null.
  selectedOptionId: string | null
  // The same for the category after a "Choose" face, until it is confirmed, or null.
  selectedCategoryId: CategoryId | null
  // The players who cannot act now (connection lost, away too long, gone), by id.
  away: Record<string, keyof typeof PLAYER_AWAY_TEXT>
}

type TriviaGameProps = {
  session: TriviaSession
  bank: Question[]
  categories: Category[]
  // Absent: Single Player and One device, played on this device.
  remote?: TriviaRemote
  // Timed games, while the question is open: the whole seconds left. Absent or null: no
  // limit.
  secondsLeft?: number | null
  // When an answer's learning state goes on by itself (absent: it waits for Next/Continue).
  autoContinue?: AutoContinue
  // After a category roll, the question opens by itself after this many seconds, on the
  // device whose turn it is (2026-12-17); paused while the game is. Absent: off.
  rollAutoContinue?: { seconds: number; paused: boolean }
  onRoll: () => void
  onContinue: () => void
  onChoose: (categoryId: CategoryId) => void
  // Several devices: the active player chose a category (not the choice: only shown).
  onSelectCategory?: (categoryId: CategoryId) => void
  onAnswer: (optionId: string) => void
  // Several devices: the active player chose an option (not an answer: only shown).
  onSelect?: (optionId: string) => void
  // Absent: the result offers no "Play again" (several devices).
  onPlayAgain?: () => void
  // Absent: no "Change settings" (several devices).
  onChangeSettings?: () => void
  onExit: () => void
}

// The Trivia screens, one per phase: die → (choose →) question with its learning
// state → die … → result. The Resilience Kit of the player who is playing stays above
// every screen; on One device every player's Kit is visible too. Presentation only:
// every rule and every figure comes from src/core/trivia/.
function TriviaGame({
  session,
  bank,
  categories,
  remote,
  secondsLeft = null,
  autoContinue,
  rollAutoContinue,
  onRoll,
  onContinue,
  onChoose,
  onSelectCategory,
  onAnswer,
  onSelect,
  onPlayAgain,
  onChangeSettings,
  onExit,
}: TriviaGameProps) {
  // The reward event whose flight has landed (see TriviaRewardFlight).
  const [landedKey, setLandedKey] = useState<string | null>(null)
  // The turn whose end-of-game celebration was closed with OK (it does not come back).
  const [celebrationClosed, setCelebrationClosed] = useState<number | null>(null)
  const player = getCurrentPlayer(session)
  const { players } = session.config
  const multiplayer = players.length > 1
  // Several devices: is the active player this device's, and may it act now?
  const yours = !remote || remote.you === player.id
  const waitingFor = remote && !remote.canAct ? player.name : undefined
  // Several devices (2026-12-15): another seated player's turn — this device's game area is
  // dimmed (trivia.css). Never on the facilitator's screen (not among the players).
  const othersTurn = remote !== undefined && !yours && players.some((p) => p.id === remote.you)
  const categoryOf = (id?: CategoryId) => categories.find((c) => c.id === id)
  // Items with their category, in configuration (Kit) order.
  const withCategory = <T extends { categoryId: CategoryId }>(items: T[]) =>
    items.flatMap((item) => {
      const category = categoryOf(item.categoryId)
      return category ? [{ category, item }] : []
    })
  // The reward event of the last answer, while its learning state is shown: whose Kit
  // (always the player who answered), which piece, a new part or a completed piece — or,
  // for the final question answered right, the Kit's core itself.
  const reward = session.phase === 'feedback' ? triviaRewardForLastAnswer(session, player.id) : undefined
  const answeredBy = session.answers.at(-1)?.playerId ?? player.id
  const rewardCategory =
    reward?.kind === 'part'
      ? categoryOf(reward.piece.categoryId)
      : reward?.kind === 'final' && reward.correct
        ? categoryOf(session.answers.at(-1)?.categoryId)
        : undefined
  const rewardEvent: RewardFlightEvent | undefined =
    reward?.kind === 'part' && rewardCategory
      ? {
          key: `${session.turnIndex}`,
          playerId: answeredBy,
          category: rewardCategory,
          kind: reward.pieceCompleted ? 'complete' : 'part',
          // Its place in the Kit: the piece's position and the part just earned.
          index: session.config.categoryIds.indexOf(reward.piece.categoryId),
          part: reward.piece.parts - 1,
        }
      : reward?.kind === 'final' && rewardCategory
        ? { key: `${session.turnIndex}`, playerId: answeredBy, category: rewardCategory, kind: 'kit', index: -1, part: -1 }
        : undefined
  // While the reward flies, its piece still shows the state before the answer; it
  // updates (with its pop) when the reward lands. Reduced motion: no flight, at once.
  const flying = rewardEvent !== undefined && !reducedMotion() && landedKey !== rewardEvent.key

  // The reward's sound as it lands in the Kit (a part, or a piece completed — the fourth
  // one too — or the Kit's core: the complete Kit has its own fanfare later, with the
  // celebration). With reduced motion it lands at once: a moment after the answer's own
  // sound, not over it.
  const play = useSoundCue()
  const landedReward = rewardEvent && !flying ? `${rewardEvent.key}:${rewardEvent.kind}` : null
  useEffect(() => {
    if (!landedReward) return
    // The Kit's last piece: no sound of its own (2026-11-25) — the complete Kit's fanfare
    // comes at once with the celebration.
    if (landedReward.endsWith(':kit')) return
    const cue = landedReward.endsWith(':part') ? 'reward' : 'pieceComplete'
    const timer = setTimeout(() => play(cue), reducedMotion() ? REWARD_AFTER_ANSWER_MS : 0)
    return () => clearTimeout(timer)
  }, [landedReward, play])

  // While a question or its learning state is open (2026-12-15): only the small Kit bar.
  // A part won (2026-12-16): the large Kit glides in from the side (TriviaKitSpotlight); once
  // it has arrived the reward flies into it; ~1 s after it lands (1.3 s with no flight) the
  // Kit goes back into the bar, and is gone when that is over.
  const compactKit = session.phase === 'question' || session.phase === 'feedback'
  // Phones (2026-12-17): the die's screens use the question's top too — the active player,
  // the others beside them, their pieces — each on its own surface (no Kit card).
  const phone = useMediaQuery(PHONE_QUERY)
  const barKit = compactKit || phone
  const [spotlightArrived, setSpotlightArrived] = useState<string | null>(null)
  const [spotlightLeaving, setSpotlightLeaving] = useState<string | null>(null)
  const [spotlightGone, setSpotlightGone] = useState<string | null>(null)
  const spotlightKey = rewardEvent && !flying ? rewardEvent.key : null
  useEffect(() => {
    if (!spotlightKey) return
    const hold = reducedMotion() ? 1500 : 1300
    const leave = setTimeout(() => setSpotlightLeaving(spotlightKey), hold)
    const gone = setTimeout(() => setSpotlightGone(spotlightKey), hold + SPOTLIGHT_OUT)
    return () => {
      clearTimeout(leave)
      clearTimeout(gone)
    }
  }, [spotlightKey])

  // A player's own Kit (each player has one; nothing is shared).
  const kitOf = (playerId: string) =>
    withCategory(triviaKit(session, playerId)).map(({ category, item }) => {
      const pending =
        flying && rewardEvent?.kind !== 'kit' && rewardEvent?.playerId === playerId && rewardEvent.category.id === category.id
      return { category, piece: pending ? pieceBefore(item) : item }
    })
  const kit = kitOf(player.id)

  // The final question answered right ends the game: its verdict and the golden piece
  // flying into the Kit at once; the celebration (with the complete Kit's fanfare, then its
  // reading) opens as soon as the piece's own sound is over — it does not wait for the
  // explanation, which is not read automatically meanwhile (readOnOpen) and is read on
  // "Back to the explanation". Sounds one after another, never over each other or a voice.
  const completedBy = getKitCompletedBy(session)
  const won = completedBy !== undefined
  // The turn whose celebration is due (it stays open once open).
  const [celebrationDue, setCelebrationDue] = useState<number | null>(null)
  const kitFlight = won && rewardEvent?.kind === 'kit'
  useEffect(() => {
    if (!kitFlight || flying) return
    const turnIndex = session.turnIndex
    // As it lands (2026-11-25: no wait for a sound of its own; reduced motion: a moment
    // after the answer's own sound).
    // 2026-12-17: a moment after it lands (not with reduced motion: the answer's sound), so
    // the Kit's core is seen lighting up before the celebration covers it.
    const delay = reducedMotion() ? REWARD_AFTER_ANSWER_MS : KIT_CORE_LIGHT_MS
    const timer = setTimeout(() => setCelebrationDue(turnIndex), delay)
    return () => clearTimeout(timer)
  }, [kitFlight, flying, session.turnIndex])
  useEffect(() => {
    if (!won || kitFlight) return
    const turnIndex = session.turnIndex
    const readingFeedback = () => {
      const state = speech.getState()
      return state.speaking && state.source === 'feedback'
    }
    let unsubscribe: (() => void) | undefined
    const timer = setTimeout(() => {
      if (!readingFeedback()) return setCelebrationDue(turnIndex)
      unsubscribe = speech.subscribe(() => {
        if (readingFeedback()) return
        unsubscribe?.()
        unsubscribe = undefined
        setCelebrationDue(turnIndex)
      })
    }, CELEBRATION_AFTER_MS)
    return () => {
      clearTimeout(timer)
      unsubscribe?.()
    }
  }, [won, kitFlight, session.turnIndex])
  const celebrating = won && celebrationDue === session.turnIndex && celebrationClosed !== session.turnIndex
  const spotlight = compactKit && rewardEvent !== undefined && spotlightGone !== rewardEvent.key && !celebrating
  // Closing it with OK returns to the last explanation: like any closed dialog, it may be
  // read again from the beginning if automatic reading is on (see useAutoRead).
  const wasCelebrating = useRef(false)
  useEffect(() => {
    if (wasCelebrating.current && !celebrating && session.phase === 'feedback') speech.resume()
    wasCelebrating.current = celebrating
  }, [celebrating, session.phase])

  if (session.phase === 'completed') {
    // Everything one player needs on the result: their pieces, figures and questions.
    const resultOf = (playerId: string) =>
      withCategory(triviaReview(session, bank, playerId)).map(({ category, item }) => ({ category, ...item }))
    // The game ended on the answer that completed the active player's Kit: they were first.
    return multiplayer ? (
      <TriviaPlayersResultView
        players={players.map((p) => ({
          ...p,
          questionsPlayed: questionsPlayed(session, p.id),
          pieces: resultOf(p.id),
        }))}
        // Several devices: the game may also end with nobody left to play (no Kit complete).
        firstId={hasWon(session, player.id) ? player.id : undefined}
        onPlayAgain={onPlayAgain}
        onChangeSettings={onChangeSettings}
        onExit={onExit}
      />
    ) : (
      <TriviaResultView
        pieces={resultOf(player.id)}
        questionsPlayed={questionsPlayed(session, player.id)}
        onPlayAgain={onPlayAgain}
        onChangeSettings={onChangeSettings}
        onExit={onExit}
      />
    )
  }

  // The landed reward's piece pops (a bigger pop and glow for a completed piece).
  const highlight =
    rewardEvent && rewardEvent.kind !== 'kit' && !flying
      ? { categoryId: rewardEvent.category.id, kind: rewardEvent.kind }
      : undefined

  // One device: who is playing, everywhere (players panel, the Kit row's owner, the turn
  // said by each screen's heading and reading).
  // Several devices: "Your turn" on the active player's own device.
  const turn = multiplayer ? (remote && yours ? YOUR_TURN_TITLE : turnLabel(player.name)) : undefined
  const lastAnswer = session.answers.at(-1)
  // Every multiplayer game (One device, and Several devices since 2026-12-10): the player
  // whose turn it is leads the players — their name on their Kit, one panel — and the others
  // follow in the strip beside it, in the order they play next.
  const lead = multiplayer
  // The four pieces: this turn rolls the final die (the final question). Once answered
  // right, the Kit is complete (its core lights up in gold).
  const finalTurn = session.turn?.final === true || (session.phase === 'roll' && isInFinal(session, player.id))
  // The core lights up in gold as the Kit's own reward lands in it (at once with reduced motion).
  const kitCore = won && !flying ? 'complete' : won || isInFinal(session, player.id) ? 'final' : undefined

  // One layout, composed per screen size:
  // - phones and tablets: one column — players (One device), the active Kit sticky at
  //   the top, then the game;
  // - from 1024px (desktop, projection): the players across the top as the game state,
  //   then two columns — the active Kit on the left (sticky) and the game on the right,
  //   at a readable width.
  // At every size the game takes the height left in the viewport (flex-1 down to the
  // screen), so the die and its panel sit in that space instead of leaving it empty.
  // The Kit is the game's visual anchor (2026-11-20): a wide column, its card the height of
  // the game, the Kit as large as that leaves. A short window (under 50rem high, a laptop):
  // the columns a little closer, the Kit's still wide.
  return (
    <div
      className={cn(
        'flex flex-1 flex-col gap-3 sm:gap-4',
        // A question on a desktop window (2026-12-16): the Kit bar, the question and the
        // answers as one group in the middle of the height, not stuck to the top.
        compactKit && 'lg:justify-center lg:gap-6 h-short:lg:gap-3',
        // A question or its learning state (2026-12-15): one column at every size, the small
        // Kit bar on top of the game (no side column with the large Kit).
        !compactKit && [
          'lg:grid lg:grid-cols-[minmax(17rem,20rem)_minmax(0,1fr)] lg:gap-x-10 lg:gap-y-6 xl:grid-cols-[24rem_minmax(0,1fr)] xl:gap-x-14',
          'h-short:lg:grid-cols-[18rem_minmax(0,1fr)] h-short:lg:gap-x-6 h-short:lg:gap-y-2 h-short:xl:grid-cols-[22rem_minmax(0,1fr)] h-short:xl:gap-x-8',
          // One device: the tracker takes height over the game (trivia.css sizes the die by it).
          multiplayer ? 'lg:grid-rows-[auto_1fr]' : 'lg:grid-rows-[1fr]',
        ],
        multiplayer && 'trivia-with-tracker',
      )}
    >
      {multiplayer && (
        // In turn order from the player whose turn it is — the engine's own rotation
        // (turnOrder, as the pre-game's Turn order) — who from 1024px is shown on their Kit,
        // the others in the strip beside it (One device 2026-11-24; Several devices, the same
        // since 2026-12-10: the server may still pass over a player away when the turn comes).
        <div
          className={cn(
            lead ? 'lg:col-start-2 lg:row-start-1' : 'lg:col-span-2',
            // Phones and tablets (mobile review, 2026-11-24): while a question or its result
            // is open, the other players step aside (screen readers still have the list), so
            // the question and its answers get the height; they return for the next roll.
            // Since 2026-12-15 at every size: the Kit bar above the question names who plays.
            barKit && 'sr-only',
          )}
        >
          <TriviaPlayersPanel
            players={(() => {
              const tracker = players.map((p, i) => ({ ...p, number: i + 1, pieces: kitOf(p.id), away: remote?.away[p.id] }))
              return lead ? turnOrder(tracker, session.playerIndex) : tracker
            })()}
            activePlayerId={player.id}
            lead={lead}
            mobileLead={multiplayer}
          />
        </div>
      )}
      {barKit ? (
        // A question (2026-12-16): the Kit bar in the question's own column, so the Kit, the
        // question, the answers and the learning state share one width.
        <div className="mx-auto w-full max-w-3xl lg:max-w-[68rem]">{kitRow()}</div>
      ) : (
        kitRow()
      )}
      {/* Called, not rendered as <Screen />: a nested component would be a new type on
          every render and remount the screen (the die would lose its spin). */}
      <div
        data-turn={othersTurn ? 'waiting' : undefined}
        className={cn(
          'flex min-w-0 flex-1 flex-col pt-1 max-lg:pt-0 sm:pt-2 sm:max-lg:pt-0 lg:pt-0',
          compactKit && 'lg:flex-none',
        )}
      >
        {/* As wide as a comfortable reading line allows (the learning state then sets its
            parts side by side instead of in one long column). */}
        <div className="mx-auto flex w-full max-w-3xl flex-1 flex-col lg:max-w-[68rem]">{screen()}</div>
      </div>
      {spotlight && rewardEvent && (
        <TriviaKitSpotlight
          key={rewardEvent.key}
          playerId={rewardEvent.playerId}
          name={multiplayer && !(remote && yours) ? player.name : undefined}
          pieces={kitOf(rewardEvent.playerId)}
          highlight={highlight}
          core={kitCore}
          leaving={spotlightLeaving === rewardEvent.key}
          onArrived={() => setSpotlightArrived(rewardEvent.key)}
        />
      )}
      {/* The reward flies once the large Kit has arrived to receive it. */}
      {flying && rewardEvent && spotlightArrived === rewardEvent.key && (
        <TriviaRewardFlight event={rewardEvent} onLanded={setLandedKey} />
      )}
      <TriviaGameComplete
        open={celebrating}
        firstName={multiplayer ? completedBy?.name : undefined}
        categories={kit.map(({ category }) => category)}
        onSeeResults={onContinue}
        onClose={() => setCelebrationClosed(session.turnIndex)}
      />
    </div>
  )

  function kitRow() {
    // Every multiplayer game (2026-12-17: One device and Several devices alike): the other
    // players stay in sight during the question, on their own line above the active player.
    const others =
      barKit && multiplayer
        ? turnOrder(
            players.map((p, i, all) => ({
              ...p,
              number: i + 1,
              pieces: kitOf(p.id),
              // The same initial as on the active player's card ("A2").
              label: playerInitials(all.map((q) => q.name))[i],
            })),
            session.playerIndex,
          ).slice(1)
        : []
    return (
      <TriviaKitRow
        playerId={player.id}
        pieces={kit}
        highlight={highlight}
        // The final question is the Kit's own challenge: its four complete pieces stay as
        // they are (no category raised as if still in play).
        activeCategoryId={finalTurn ? undefined : session.turn?.categoryId}
        core={kitCore}
        owner={
          multiplayer
            ? {
                name: player.name,
                number: session.playerIndex + 1,
                color: player.color,
                others: !yours,
                yourTurn: remote !== undefined && yours,
                // The turn's soft pulse: on One device, and on the device whose turn it is —
                // never on a device waiting for another player (2026-12-17).
                pulse: !remote || yours,
                lead,
                // Several devices: the active player's band on their Kit below 1024px only.
                mobileLead: multiplayer,
                label: playerInitials(players.map((p) => p.name))[session.playerIndex],
              }
            : undefined
        }
        // Lead: the card from the strip's top down to the game's bottom.
        // One player (2026-12-16): no players' strip above, so the Kit's card sits in the
        // middle of the height, level with the die.
        className={lead ? 'lg:col-start-1 lg:row-span-2 lg:row-start-1' : 'lg:self-center'}
        compact={barKit}
        aside={others.length > 0 ? <TriviaOthersStrip players={others} /> : undefined}
        // The part's piece is marked while the large Kit receives it (the bar stays still).
        receivingCategoryId={
          spotlight && rewardEvent && rewardEvent.kind !== 'kit' && spotlightLeaving !== rewardEvent.key
            ? rewardEvent.category.id
            : undefined
        }
      />
    )
  }

  function screen() {
    switch (session.phase) {
      case 'roll':
      case 'rolled':
      case 'choose':
        return (
          // Kept for the whole turn (roll → result → choice), so the die spins to its result
          // and, after "Choose", stays on it above the categories.
          <TriviaDieView
            key={`die-${session.turnIndex}`}
            faces={dieFaces(session.config.categoryIds)}
            categories={categories}
            roll={session.turn?.roll}
            final={finalTurn}
            turnLabel={turn}
            // Not before the final die: its own screen says what comes next.
            rollAgain={
              multiplayer &&
              !waitingFor &&
              !finalTurn &&
              lastAnswer?.isCorrect === true &&
              lastAnswer.playerId === player.id
            }
            waitingFor={waitingFor}
            choice={
              session.phase === 'choose' ? (
                // Only the categories of this game (the engine refuses any other).
                <TriviaChooseView
                  options={kit}
                  turnLabel={turn}
                  waitingFor={waitingFor}
                  selectedId={remote?.selectedCategoryId ?? null}
                  onSelect={onSelectCategory}
                  afterRoll
                  onConfirm={onChoose}
                />
              ) : undefined
            }
            onRoll={onRoll}
            onContinue={onContinue}
            autoContinue={waitingFor ? undefined : rollAutoContinue}
          />
        )
    }

    const question = getCurrentTriviaQuestion(session, bank)
    if (!question) return null
    const answer = session.phase === 'feedback' ? session.answers.at(-1) : undefined
    const category = categoryOf(question.categoryId)
    const rewardLines = reward && category ? triviaRewardLines(reward, category) : undefined
    // The player's own question count (the same as the game's for one player).
    const questionNumber = questionsPlayed(session, player.id) + (session.phase === 'question' ? 1 : 0)
    // After the answer: one player always goes on ("Next turn"); on One device a correct
    // answer keeps the turn ("Roll again") and a wrong one names the next player. The
    // answer that completes a Kit shows "See results" (isLastQuestion). Several devices:
    // the server names the next player, so a player away too long is never named.
    const next = remote ? players.find((p) => p.id === remote.nextPlayerId) : getNextPlayer(session)
    // Said before the question: whose turn, and that it is the final question.
    const questionTurnLabel = [turn, finalTurn ? FINAL_QUESTION_LABEL : undefined].filter(Boolean).join('. ') || undefined
    const toFinal = next !== undefined && next.id === player.id && isInFinal(session, player.id)
    const nextLabel = nextActionLabel({
      multiplayer,
      next: next && { name: next.name, samePlayer: next.id === player.id },
      toFinal,
    })
    return (
      // The question arrives from the die (roll → reveal → question). Confirming keeps the
      // same view: the question turns into its learning state. data-answer lets the
      // verdict and the next button have their Trivia entrance (trivia.css).
      <div
        key={`${session.turnIndex}-${question.id}`}
        className="trivia-question trivia-screen-in flex flex-col gap-(--space-stack)"
        data-answer={answer ? (answer.isCorrect ? 'correct' : 'wrong') : undefined}
        // A reward flies to the Kit: "Roll again" arrives as it lands (trivia.css).
        data-reward={rewardEvent && !reducedMotion() ? 'flying' : undefined}
      >
        <QuestionView
          question={question}
          // The category on the question card, as in the Quiz (2026-12-15: no band of its own),
          // with the position and, for the final question, its gold label.
          category={category}
          final={finalTurn}
          positionText={questionPositionText(questionNumber)}
          showPath={false}
          questionNumber={questionNumber}
          // Said before the question: whose turn, and that it is the final question.
          turnLabel={questionTurnLabel}
          confirmed={
            answer && {
              answer,
              reward: rewardLines && { ...rewardLines, animate: true },
              isLastQuestion: hasWon(session, player.id),
              nextLabel,
              nextFinal: toFinal,
              // Running out of time, and whose answer it was (several devices).
              verdict: answer.timedOut ? (yours ? TIMED_OUT_VERDICT : timedOutVerdict(player.name)) : undefined,
              answerLabel: yours ? undefined : answerOfLabel(player.name),
              verdictName: yours ? undefined : player.name,
              autoContinue,
              // A reward flies to the Kit: the reading waits for its sound as it lands.
              readingDelayMs: rewardEvent
                ? (reducedMotion() ? REWARD_AFTER_ANSWER_MS : MOTION.rewardAppear + MOTION.rewardHold + MOTION.rewardFly) +
                  afterCue(rewardEvent.kind === 'part' ? 'reward' : rewardEvent.kind === 'kit' ? 'kitPiece' : 'pieceComplete')
                : undefined,
              // The final answer: the celebration is read first; this explanation on its return.
              readOnOpen: !kitFlight,
            }
          }
          waitingFor={waitingFor}
          selectedOptionId={remote?.selectedOptionId ?? null}
          secondsLeft={session.phase === 'question' ? secondsLeft : null}
          onAnswer={onAnswer}
          onSelect={onSelect}
          onNext={onContinue}
        />
      </div>
    )
  }
}

// A piece as it was before the part that is still flying to it.
function pieceBefore(piece: TriviaPiece): TriviaPiece {
  const parts = Math.max(0, piece.parts - 1)
  return { ...piece, parts, state: parts === 0 ? 'locked' : 'in-progress' }
}

export default TriviaGame
