import TriviaKitRow from '@/components/trivia/TriviaKitRow'
import { NEXT_TURN_BUTTON, triviaRewardLines } from '@/components/trivia/triviaText'
import QuestionView from '@/components/views/QuestionView'
import TriviaChooseView from '@/components/views/TriviaChooseView'
import TriviaDieView from '@/components/views/TriviaDieView'
import TriviaResultView from '@/components/views/TriviaResultView'
import { dieFaces } from '@/core/trivia/die'
import { getCurrentPlayer, getCurrentTriviaQuestion } from '@/core/trivia/triviaEngine'
import {
  isKitComplete,
  questionsPlayed,
  triviaCategoryStats,
  triviaKit,
  triviaRewardForLastAnswer,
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
// state → die … → result. The Resilience Kit row stays above every screen of the game.
// Presentation only: every rule and every figure comes from src/core/trivia/.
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
  const player = getCurrentPlayer(session)
  const categoryOf = (id?: CategoryId) => categories.find((c) => c.id === id)
  // The Kit with its categories, in configuration order.
  const withCategory = <T extends { categoryId: CategoryId }>(items: T[]) =>
    items.flatMap((item) => {
      const category = categoryOf(item.categoryId)
      return category ? [{ category, item }] : []
    })
  const kit = withCategory(triviaKit(session, player.id)).map(({ category, item }) => ({ category, piece: item }))

  if (session.phase === 'completed') {
    // The player's questions in play order, for the details on the result.
    const review = session.answers
      .filter((a) => a.playerId === player.id)
      .flatMap((answer, index) => {
        const question = bank.find((q) => q.id === answer.questionId)
        if (!question) return []
        const textOf = (id: string) => question.options.find((o) => o.id === id)?.text ?? ''
        return [
          {
            categoryId: answer.categoryId,
            item: {
              number: index + 1,
              prompt: question.prompt,
              selected: textOf(answer.selectedOptionId),
              isCorrect: answer.isCorrect,
              correct: answer.isCorrect ? undefined : textOf(question.correctOptionId),
            },
          },
        ]
      })
    return (
      <TriviaResultView
        pieces={withCategory(triviaCategoryStats(session, player.id)).map(({ category, item }) => ({
          category,
          stats: item,
          questions: review.filter((r) => r.categoryId === category.id).map((r) => r.item),
        }))}
        questionsPlayed={questionsPlayed(session, player.id)}
        onPlayAgain={onPlayAgain}
        onExit={onExit}
      />
    )
  }

  // What the last answer did to the Kit, while its learning state is shown.
  const reward = session.phase === 'feedback' ? triviaRewardForLastAnswer(session, player.id) : undefined
  const highlight =
    reward?.kind === 'part'
      ? { categoryId: reward.piece.categoryId, kind: reward.pieceCompleted ? ('complete' as const) : ('part' as const) }
      : undefined

  return (
    <div className="flex flex-col gap-6">
      <TriviaKitRow pieces={kit} highlight={highlight} />
      {/* Called, not rendered as <Screen />: a nested component would be a new type on
          every render and remount the screen (the die would lose its spin). */}
      {screen()}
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
            onRoll={onRoll}
            onContinue={onContinue}
          />
        )
      case 'choose':
        // Only the categories of this game (the engine refuses any other).
        return <TriviaChooseView key={`choose-${session.turnIndex}`} options={kit} onConfirm={onChoose} />
    }

    const question = getCurrentTriviaQuestion(session, bank)
    if (!question) return null
    const answer = session.phase === 'feedback' ? session.answers.at(-1) : undefined
    const category = categoryOf(question.categoryId)
    const rewardLines = reward && category ? triviaRewardLines(reward, category) : undefined
    return (
      // Confirming keeps the same view: the question turns into its learning state.
      <QuestionView
        key={`${session.turnIndex}-${question.id}`}
        question={question}
        category={category}
        questionNumber={session.turnIndex + 1}
        confirmed={
          answer && {
            answer,
            reward: rewardLines && { ...rewardLines, animate: true },
            isLastQuestion: isKitComplete(session, player.id),
            nextLabel: NEXT_TURN_BUTTON,
          }
        }
        onAnswer={onAnswer}
        onNext={onContinue}
      />
    )
  }
}

export default TriviaGame
