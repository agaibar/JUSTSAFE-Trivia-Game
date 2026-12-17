import type { AutoContinue } from '@/components/game/autoContinueText'
import PlayersOverview, { type PlayerProgress } from '@/components/quiz/PlayersOverview'
import { nextTurnLabel, progressText, turnLabel } from '@/components/quiz/quizText'
import { answerOfLabel, TIMED_OUT_VERDICT, timedOutVerdict } from '@/components/trivia/triviaText'
import QuestionView from '@/components/views/QuestionView'
import { getCurrentQuizQuestion, getCurrentTurn, getNextTurn, isLastTurn } from '@/core/quiz/quizEngine'
import { playerScore } from '@/core/quiz/quizProgress'
import { turnOrder } from '@/core/random'
import type { Category, Question } from '@/types/question'
import type { QuizSession } from '@/types/quiz'

// Several devices (C5): what differs from one device. The server decides everything; this
// device only shows it, and sends its player's choices when it is their turn.
export type QuizRemote = {
  // This device's player (session id).
  you: string
  // It is this device's player's turn, connected, with time left.
  canAct: boolean
  // While the question is open: the option the active player has chosen but not confirmed.
  selectedOptionId: string | null
  onSelect: (optionId: string) => void
  // In the learning state: who plays after Next, as the server will decide it (a player
  // away too long or gone is never named), or null.
  nextPlayerId: string | null
  // The players who cannot play now, by session id.
  away: Record<string, PlayerProgress['away']>
}

type QuizTurnScreenProps = {
  session: QuizSession
  bank: Question[]
  categories: Category[]
  secondsLeft: number | null
  autoContinue?: AutoContinue
  onAnswer: (optionId: string) => void
  // One device: each choice before Confirm (the time running out confirms the last one).
  onSelect?: (optionId: string) => void
  onContinue: () => void
  remote?: QuizRemote
}

// One Quiz turn (its question, then its learning state): the same screen on one device and
// on several devices — the players overview with the active player marked, the question,
// Confirm, the learning state and Next.
export function QuizTurnScreen({
  session,
  bank,
  categories,
  secondsLeft,
  autoContinue,
  onAnswer,
  onSelect,
  onContinue,
  remote,
}: QuizTurnScreenProps) {
  const question = getCurrentQuizQuestion(session, bank)
  if (!question) return null
  const { players } = session.config
  const turn = getCurrentTurn(session)
  const multiplayer = players.length > 1
  const answer = session.phase === 'feedback' ? session.answers.at(-1) : undefined
  const score = playerScore(session, turn.player.id)
  // Several devices: the server names who plays next; one device: the engine's rotation.
  const nextName = remote
    ? players.find((p) => p.id === remote.nextPlayerId)?.name
    : getNextTurn(session)?.player.name
  const yours = !remote || turn.player.id === remote.you
  return (
    // key remounts the view so focus and reading start over for each turn.
    // Confirming keeps the same view: the question turns into its learning state.
    <QuestionView
      key={`${session.turnIndex}-${question.id}`}
      question={question}
      category={categories.find((c) => c.id === question.categoryId)}
      questionNumber={turn.questionNumber}
      totalQuestions={session.config.questionsPerPlayer}
      // Their answers so far, right or not (2026-11-26): green or orange steps.
      pathResults={session.answers.filter((a) => a.playerId === turn.player.id).map((a) => a.isCorrect)}
      turnLabel={multiplayer ? turnLabel(turn.player.name) : undefined}
      overview={
        multiplayer && (
          <PlayersOverview
            // The player whose turn it is first, then the order they play in (the engine's
            // rotation, as the pre-game's Turn order).
            players={turnOrder(
              players.map((p, i) => ({
                ...p,
                number: i + 1,
                score: playerScore(session, p.id),
                away: remote?.away[p.id],
              })),
              players.findIndex((p) => p.id === turn.player.id),
            )}
            activePlayerId={turn.player.id}
          />
        )
      }
      progress={score.answered > 0 ? progressText(score) : undefined}
      hidePathProgress={multiplayer}
      // The Quiz is a climate literacy quiz, not a Kit game: no Kit reward after an answer.
      withKit={false}
      confirmed={
        answer && {
          answer,
          isLastQuestion: isLastTurn(session),
          nextLabel: multiplayer && nextName ? nextTurnLabel(nextName) : undefined,
          // On One device too: the active player is addressed; on another device, by name.
          verdict: answer.timedOut ? (yours ? TIMED_OUT_VERDICT : timedOutVerdict(turn.player.name)) : undefined,
          answerLabel: yours ? undefined : answerOfLabel(turn.player.name),
          verdictName: yours ? undefined : turn.player.name,
          autoContinue,
        }
      }
      // Several devices, as in Trivia: a device that cannot answer now (another player's
      // turn) watches the question; the learning state has no Next there.
      waitingFor={remote && !remote.canAct ? turn.player.name : undefined}
      selectedOptionId={remote?.selectedOptionId ?? null}
      onSelect={remote?.onSelect ?? onSelect}
      secondsLeft={secondsLeft}
      onAnswer={onAnswer}
      onNext={onContinue}
    />
  )
}
