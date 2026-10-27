import type { ComponentType } from 'react'
import { Dices, ListChecks } from 'lucide-react'
import { formatCount, STAT_LABELS } from '@/account/accountText'
import type { Statistics } from '@/types/account'

// The player's progress in concrete numbers (never percentages): one block for Trivia,
// one for the Quiz. Each card is a term and its value (screen readers hear "Games played,
// 12"); visually the number comes first, large.
function StatisticsCards({ stats }: { stats: Statistics }) {
  return (
    <div className="flex flex-col gap-6">
      <StatBlock
        title="Trivia"
        icon={Dices}
        items={[
          [STAT_LABELS.gamesPlayed, stats.trivia.gamesPlayed],
          [STAT_LABELS.gamesWon, stats.trivia.gamesWon],
          [STAT_LABELS.questionsAnswered, stats.trivia.questionsAnswered],
          [STAT_LABELS.correctAnswers, stats.trivia.correctAnswers],
        ]}
      />
      <StatBlock
        title="Quiz"
        icon={ListChecks}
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
  icon: ComponentType<{ className?: string; 'aria-hidden'?: boolean | 'true' }>
  items: [label: string, value: number][]
}

function StatBlock({ title, icon: Icon, items }: StatBlockProps) {
  return (
    <section className="flex flex-col gap-3">
      <h4 className="flex items-center gap-2 text-lg font-bold">
        <span
          aria-hidden="true"
          className="grid size-8 place-items-center rounded-lg bg-primary text-primary-foreground"
        >
          <Icon className="size-5" />
        </span>
        {title}
      </h4>
      <dl className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {items.map(([label, value]) => (
          <div
            key={label}
            className="flex flex-col-reverse justify-end gap-1 rounded-2xl border-2 border-border bg-card px-4 py-3"
          >
            <dt className="text-base leading-snug font-semibold text-muted-foreground">{label}</dt>
            <dd className="text-4xl leading-none font-extrabold tabular-nums">{formatCount(value)}</dd>
          </div>
        ))}
      </dl>
    </section>
  )
}

export default StatisticsCards
