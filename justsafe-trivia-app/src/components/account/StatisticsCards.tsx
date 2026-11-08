import type { ReactNode } from 'react'
import { formatCount, STAT_LABELS } from '@/account/accountText'
import { QuizMark, TriviaMark } from '@/components/game/GameModePicker'
import { cn } from '@/lib/utils'
import type { Statistics } from '@/types/account'

// The player's progress in concrete numbers (never percentages): one block for Trivia,
// one for the Quiz, each with the mode's mark from the set-up. Each card is a term and its
// value (screen readers hear "Games played, 12"); visually the number comes first, large.
// A figure already earned (above zero) is warmed with the JUSTSAFE ochre of rewards; zero
// stays neutral. The number itself says it: the colour is never the only cue.
function StatisticsCards({ stats }: { stats: Statistics }) {
  return (
    <div className="flex flex-col gap-6">
      <StatBlock
        title="Trivia"
        mark={<TriviaMark size="size-9" contained />}
        items={[
          [STAT_LABELS.gamesPlayed, stats.trivia.gamesPlayed],
          [STAT_LABELS.gamesWon, stats.trivia.gamesWon],
          [STAT_LABELS.questionsAnswered, stats.trivia.questionsAnswered],
          [STAT_LABELS.correctAnswers, stats.trivia.correctAnswers],
        ]}
      />
      <StatBlock
        title="Quiz"
        mark={<QuizMark size="size-9" />}
        items={[
          [STAT_LABELS.gamesPlayed, stats.quiz.gamesPlayed],
          [STAT_LABELS.questionsAnswered, stats.quiz.questionsAnswered],
          [STAT_LABELS.correctAnswers, stats.quiz.correctAnswers],
        ]}
      />
    </div>
  )
}

type StatBlockProps = {
  title: string
  // The mode's mark (decorative: the title says it).
  mark: ReactNode
  items: [label: string, value: number][]
}

function StatBlock({ title, mark, items }: StatBlockProps) {
  return (
    <section className="flex flex-col gap-3">
      <h4 className="flex items-center gap-2 text-lg font-bold">
        {mark}
        {title}
      </h4>
      <dl className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {items.map(([label, value]) => (
          <div
            key={label}
            className={cn(
              'flex flex-col-reverse justify-end gap-1 rounded-2xl border-2 bg-card px-4 py-3',
              value > 0 ? 'border-reward-border' : 'border-border',
            )}
          >
            <dt className="text-base leading-snug font-semibold text-muted-foreground">{label}</dt>
            <dd
              className={cn(
                'text-4xl leading-none font-extrabold tabular-nums',
                value > 0 && 'text-reward-foreground',
              )}
            >
              {formatCount(value)}
            </dd>
          </div>
        ))}
      </dl>
    </section>
  )
}

export default StatisticsCards
