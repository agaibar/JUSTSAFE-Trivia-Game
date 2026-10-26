import { useState } from 'react'
import { nextTurnLabel, turnLabel } from '@/components/quiz/quizText'
import TriviaKitRow from '@/components/trivia/TriviaKitRow'
import TriviaPlayersPanel from '@/components/trivia/TriviaPlayersPanel'
import TriviaRewardFlight, { type RewardFlightEvent } from '@/components/trivia/TriviaRewardFlight'
import type { TriviaReviewItem } from '@/components/trivia/TriviaPieceReview'
import { NEXT_TURN_BUTTON, ROLL_AGAIN_BUTTON, triviaRewardLines } from '@/components/trivia/triviaText'
import QuestionView from '@/components/views/QuestionView'
import TriviaChooseView from '@/components/views/TriviaChooseView'
import TriviaDieView from '@/components/views/TriviaDieView'
import TriviaPlayersResultView from '@/components/views/TriviaPlayersResultView'
import TriviaResultView from '@/components/views/TriviaResultView'
import { dieFaces } from '@/core/trivia/die'
import { getCurrentPlayer, getCurrentTriviaQuestion, getNextPlayer } from '@/core/trivia/triviaEngine'
import {
  isKitComplete,
  questionsPlayed,
  triviaCategoryStats,
  triviaKit,
  triviaRewardForLastAnswer,
  type TriviaPiece,
} from '@/core/trivia/triviaProgress'
import type { Category, CategoryId, Question } from '@/types/question'
import type { TriviaSession } from '@/types/trivia'

type TriviaGameProps = {
  session: TriviaSession
  bank: Question[]
  categories: Category[]
  onRoll: () => void
  onContinue: () => void
  onChoose: (categoryId: CategoryId) => void
  onAnswer: (optionId: string) => void
  onPlayAgain: () => void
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
  onRoll,
  onContinue,
  onChoose,
  onAnswer,
  onPlayAgain,
  onExit,
}: TriviaGameProps) {
  // The reward event whose flight has landed (see TriviaRewardFlight).
  const [landedKey, setLandedKey] = useState<string | null>(null)
  const player = getCurrentPlayer(session)
  const { players } = session.config
  const multiplayer = players.length > 1
  const categoryOf = (id?: CategoryId) => categories.find((c) => c.id === id)
  // Items with their category, in configuration (Kit) order.
  const withCategory = <T extends { categoryId: CategoryId }>(items: T[]) =>
    items.flatMap((item) => {
      const category = categoryOf(item.categoryId)
      return category ? [{ category, item }] : []
    })
  // The reward event of the last answer, while its learning state is shown: whose Kit
  // (always the player who answered), which piece, a new part or a completed piece.
  const reward = session.phase === 'feedback' ? triviaRewardForLastAnswer(session, player.id) : undefined
  const answeredBy = session.answers.at(-1)?.playerId ?? player.id
  const rewardCategory = reward?.kind === 'part' ? categoryOf(reward.piece.categoryId) : undefined
  const rewardEvent: RewardFlightEvent | undefined =
    reward?.kind === 'part' && rewardCategory
      ? {
          key: `${session.turnIndex}`,
          playerId: answeredBy,
          category: rewardCategory,
          kind: reward.pieceCompleted ? 'complete' : 'part',
        }
      : undefined
  // While the reward flies, its piece still shows the state before the answer; it
  // updates (with its pop) when the reward lands. Reduced motion: no flight, at once.
  const flying = rewardEvent !== undefined && !prefersReducedMotion() && landedKey !== rewardEvent.key

  // A player's own Kit (each player has one; nothing is shared).
  const kitOf = (playerId: string) =>
    withCategory(triviaKit(session, playerId)).map(({ category, item }) => {
      const pending = flying && rewardEvent?.playerId === playerId && rewardEvent.category.id === category.id
      return { category, piece: pending ? pieceBefore(item) : item }
    })
  const kit = kitOf(player.id)

  if (session.phase === 'completed') {
    // Everything one player needs on the result: their pieces, figures and questions.
    const resultOf = (playerId: string) => {
      const review = reviewOf(session, bank, playerId)
      const stats = triviaCategoryStats(session, playerId)
      return kitOf(playerId).map(({ category, piece }) => ({
        category,
        piece,
        stats: stats.find((s) => s.categoryId === category.id) ?? { categoryId: category.id, correct: 0, answered: 0 },
        questions: review.filter((r) => r.categoryId === category.id).map((r) => r.item),
      }))
    }
    // The game ended on the answer that completed the active player's Kit: they were first.
    return multiplayer ? (
      <TriviaPlayersResultView
        players={players.map((p) => ({
          ...p,
          questionsPlayed: questionsPlayed(session, p.id),
          pieces: resultOf(p.id),
        }))}
        firstId={player.id}
        onPlayAgain={onPlayAgain}
        onExit={onExit}
      />
    ) : (
      <TriviaResultView
        pieces={resultOf(player.id)}
        questionsPlayed={questionsPlayed(session, player.id)}
        onPlayAgain={onPlayAgain}
        onExit={onExit}
      />
    )
  }

  // The landed reward's piece pops (a bigger pop and glow for a completed piece).
  const highlight =
    rewardEvent && !flying ? { categoryId: rewardEvent.category.id, kind: rewardEvent.kind } : undefined

  // One device: who is playing, everywhere (players panel, the Kit row's owner, the turn
  // said by each screen's heading and reading).
  const turn = multiplayer ? turnLabel(player.name) : undefined
  const lastAnswer = session.answers.at(-1)

  // One layout, composed per screen size:
  // - phones and tablets: one column — players (One device), the active Kit sticky at
  //   the top, then the game;
  // - from 1024px (desktop, projection): the players across the top as the game state,
  //   then two columns — the active Kit on the left (sticky) and the game on the right,
  //   at a readable width.
  return (
    <div className="flex flex-col gap-3 sm:gap-4 lg:grid lg:grid-cols-[minmax(15rem,19rem)_minmax(0,1fr)] lg:items-start lg:gap-x-10 lg:gap-y-6 xl:grid-cols-[22rem_minmax(0,1fr)] xl:gap-x-14">
      {multiplayer && (
        <div className="lg:col-span-2">
          <TriviaPlayersPanel
            players={players.map((p) => ({ ...p, pieces: kitOf(p.id) }))}
            activePlayerId={player.id}
          />
        </div>
      )}
      <TriviaKitRow
        playerId={player.id}
        pieces={kit}
        highlight={highlight}
        owner={multiplayer ? { name: player.name, number: session.playerIndex + 1 } : undefined}
      />
      {/* Called, not rendered as <Screen />: a nested component would be a new type on
          every render and remount the screen (the die would lose its spin). */}
      <div className="min-w-0 pt-1 sm:pt-2 lg:pt-0">
        <div className="mx-auto w-full max-w-3xl">{screen()}</div>
      </div>
      {flying && rewardEvent && <TriviaRewardFlight event={rewardEvent} onLanded={setLandedKey} />}
    </div>
  )

  function screen() {
    switch (session.phase) {
      case 'roll':
      case 'rolled':
        return (
          // Kept for the whole turn (roll → result), so the die spins to its result.
          <TriviaDieView
            key={`die-${session.turnIndex}`}
            faces={dieFaces(session.config.categoryIds)}
            categories={categories}
            roll={session.turn?.roll}
            turnLabel={turn}
            rollAgain={multiplayer && lastAnswer?.isCorrect === true && lastAnswer.playerId === player.id}
            onRoll={onRoll}
            onContinue={onContinue}
          />
        )
      case 'choose':
        // Only the categories of this game (the engine refuses any other).
        return (
          <TriviaChooseView key={`choose-${session.turnIndex}`} options={kit} turnLabel={turn} onConfirm={onChoose} />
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
    // answer that completes a Kit shows "See results" (isLastQuestion).
    const next = getNextPlayer(session)
    const nextLabel = !multiplayer
      ? NEXT_TURN_BUTTON
      : next?.id === player.id
        ? ROLL_AGAIN_BUTTON
        : next && nextTurnLabel(next.name)
    return (
      // Confirming keeps the same view: the question turns into its learning state.
      <QuestionView
        key={`${session.turnIndex}-${question.id}`}
        question={question}
        category={category}
        questionNumber={questionNumber}
        turnLabel={turn}
        confirmed={
          answer && {
            answer,
            reward: rewardLines && { ...rewardLines, animate: true },
            isLastQuestion: isKitComplete(session, player.id),
            nextLabel,
          }
        }
        onAnswer={onAnswer}
        onNext={onContinue}
      />
    )
  }
}

const prefersReducedMotion = () => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false

// A piece as it was before the part that is still flying to it.
function pieceBefore(piece: TriviaPiece): TriviaPiece {
  const parts = Math.max(0, piece.parts - 1)
  return { ...piece, parts, state: parts === 0 ? 'locked' : 'in-progress' }
}

// One player's questions in play order, each with its category, for the result details.
function reviewOf(session: TriviaSession, bank: Question[], playerId: string) {
  return session.answers
    .filter((a) => a.playerId === playerId)
    .flatMap((answer, index) => {
      const question = bank.find((q) => q.id === answer.questionId)
      if (!question) return []
      const textOf = (id: string) => question.options.find((o) => o.id === id)?.text ?? ''
      const item: TriviaReviewItem = {
        number: index + 1,
        prompt: question.prompt,
        selected: textOf(answer.selectedOptionId),
        isCorrect: answer.isCorrect,
        correct: answer.isCorrect ? undefined : textOf(question.correctOptionId),
      }
      return [{ categoryId: answer.categoryId, item }]
    })
}

export default TriviaGame
