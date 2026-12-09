import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it, vi } from 'vitest'
import AccessibilityProvider from '@/accessibility/AccessibilityProvider'
import StatisticsCards from '@/components/account/StatisticsCards'
import GameRecordReview from '@/components/profile/GameRecordReview'
import { AllRecentGames, RecentGames } from '@/components/profile/RecentGames'
import TimeSlider from '@/components/quiz/TimeSlider'
import { fromTimeValue, timeSliderSteps, timeValue } from '@/components/quiz/quizText'
import GameReview, { CategoryQuestionsPanel } from '@/components/review/GameReview'
import QuizResultView, { type PlayerResult } from '@/components/views/QuizResultView'
import { makeQuestion } from '@/core/testFixtures'
import { quizRecord } from '@/history/gameRecord'
import { mostCorrect, reviewOf, toggleOpen } from '@/history/gameReview'
import type { GameRecord } from '@/types/gameRecord'
import type { CategoryId } from '@/types/question'
import { TIME_PER_QUESTION_OPTIONS, type QuizAnswer, type QuizSession } from '@/types/quiz'

// The result's voice (Listen, automatic reading) needs a browser; the cards do not.
vi.mock('@/components/accessibility/ListenButton', () => ({ default: () => null }))
vi.mock('@/accessibility/useAutoRead', () => ({ useAutoRead: () => {} }))

const ALL: CategoryId[] = ['climate-science', 'extreme-weather', 'climate-justice', 'disinformation']
const categories = ALL.map((id) => ({ id, name: `Name of ${id}`, resilienceArea: '', description: '' }))
// Two questions in Extreme Weather, one in every other category.
const bank = [...ALL.map((c) => makeQuestion(`${c}-1`, c)), makeQuestion('extreme-weather-2', 'extreme-weather')]

const answer = (playerId: string, questionId: string, isCorrect: boolean): QuizAnswer => ({
  playerId,
  questionId,
  categoryId: bank.find((q) => q.id === questionId)!.categoryId,
  selectedOptionId: isCorrect ? 'opt-a' : 'opt-b',
  isCorrect,
})

// Each player answers every question: Extreme Weather 1 of 2 correct, the rest wrong;
// the players in `ahead` also get Climate Science right.
function quiz(
  players: { id: string; name: string }[],
  ahead: string[] = [],
): { record: GameRecord; results: PlayerResult[] } {
  const right = (playerId: string, questionId: string) =>
    questionId === 'extreme-weather-1' || (ahead.includes(playerId) && questionId === 'climate-science-1')
  const answers = players.flatMap((p) => bank.map((q) => answer(p.id, q.id, right(p.id, q.id))))
  const session: QuizSession = {
    config: { players, questionsPerPlayer: 5, categoryIds: ALL, difficulty: 'basic' },
    questionIdsByPlayer: {},
    turnIndex: 0,
    phase: 'completed',
    answers,
  }
  const record = quizRecord(session, bank, categories, {
    id: `game-${players.length}`,
    finishedAt: '2026-11-06T10:00:00Z',
  })
  const results = players.map((p) => {
    const own = answers.filter((a) => a.playerId === p.id)
    return {
      ...p,
      score: { correct: own.filter((a) => a.isCorrect).length, answered: own.length },
      pieces: ALL.map((categoryId) => {
        const total = bank.filter((q) => q.categoryId === categoryId).length
        const correct = own.filter((a) => a.categoryId === categoryId && a.isCorrect).length
        const state = correct === 0 ? ('locked' as const) : correct >= total ? ('complete' as const) : ('in-progress' as const)
        return { categoryId, total, correct, state }
      }),
    }
  })
  return { record, results }
}

const noop = () => {}
const count = (html: string, text: string) => html.split(text).length - 1

function quizResult(players: { id: string; name: string }[], ahead: string[] = []) {
  const { record, results } = quiz(players, ahead)
  return renderToStaticMarkup(
    <AccessibilityProvider>
      <QuizResultView
        players={results}
        categories={categories}
        random={() => 0.5}
        review={record}
        onPlayAgain={noop}
        onChangeSettings={noop}
        onExit={noop}
      />
    </AccessibilityProvider>,
  )
}

describe('Quiz result: the category cards are the way into the questions', () => {
  it('Single Player: four cards, no second list of categories, each a closed button', () => {
    const html = quizResult([{ id: 'p1', name: 'Ana' }])
    expect(html).toContain('Results by category')
    for (const id of ALL) expect(count(html, `Name of ${id}</span>`)).toBe(1)
    expect(html).not.toContain('Questions and answers')
    expect(count(html, 'aria-expanded="false"')).toBe(4)
    expect(html).toMatch(/<h3[^>]*><button[^>]*aria-expanded="false"/)
    // The card keeps its score, also said with its button.
    expect(html).toContain(', 1 correct of 2')
    // A discreet hint that the cards open.
    expect(html).toContain('Open a category to see your questions and answers.')
    // And on each closed card itself, in its band.
    expect(count(html, '>See answers</span>')).toBe(4)
  })

  it('shows no question and no filter while every category is closed', () => {
    const html = quizResult([{ id: 'p1', name: 'Ana' }])
    expect(html).not.toContain('Test question')
    expect(html).not.toContain('Show incorrect answers only')
    expect(html).not.toContain('type="checkbox"')
  })

  it('One device: one compact closed card per player first (Player → Category → Questions)', () => {
    const four = ['Ana', 'Juan', 'Lucía', 'Marta'].map((name, i) => ({ id: `p${i + 1}`, name }))
    const html = quizResult(four)
    // The nickname only; "Player n" for screen readers.
    expect(html).toMatch(/<h2[^>]*><span class="sr-only">Player 1: <\/span>Ana<\/h2>/)
    expect(html).not.toContain('Player 1 — Ana')
    // Each card's own button, seen and named with the player.
    expect(count(html, '>Questions and answers<')).toBe(4)
    expect(html).toMatch(/<button[^>]*aria-expanded="false"[^>]*aria-label="Questions and answers: Marta"/)
    expect(html).toContain('Every question is a chance to learn.')
    // Only the four players: no category card is built until a player opens.
    expect(count(html, 'aria-expanded="false"')).toBe(4)
    expect(html).not.toContain('Name of climate-science')
    expect(html).toContain('Open a player, then a category, to see the questions and answers.')
  })

  it('lists players from most to fewest correct answers, each keeping their number; equal scores keep setup order', () => {
    const players = [
      { id: 'p1', name: 'Ana' },
      { id: 'p2', name: 'Juan' },
      { id: 'p3', name: 'Lucía' },
    ]
    const ahead = quizResult(players, ['p3'])
    expect(count(ahead, 'Most correct answers')).toBe(1)
    // Lucía first (information only: no positions or medals), still "Player 3".
    expect(ahead.indexOf('Player 3: </span>Lucía')).toBeLessThan(ahead.indexOf('Player 1: </span>Ana'))
    expect(ahead.indexOf('Lucía')).toBeLessThan(ahead.indexOf('Most correct answers'))
    expect(ahead.indexOf('Most correct answers')).toBeLessThan(ahead.indexOf('>Ana<'))
    expect(ahead.indexOf('Player 1: </span>Ana')).toBeLessThan(ahead.indexOf('Player 2: </span>Juan'))
    expect(ahead).not.toMatch(/1st|2nd|Winner|Podium/)
    const tie = quizResult(players)
    expect(tie).not.toContain('Most correct answers')
    expect(tie.indexOf('>Ana<')).toBeLessThan(tie.indexOf('>Juan<'))
  })

  it('a category with every answer right shows the green tick only (written for screen readers)', () => {
    const html = quizResult([{ id: 'p1', name: 'Ana' }], ['p1'])
    expect(html).toContain(', 1 correct of 1, all correct')
    expect(html).not.toContain('>All correct<')
    expect(html).toContain('lucide-circle-check-big')
  })
})

describe('one item open per level', () => {
  it('opening another item closes the open one; pressing the open one closes it', () => {
    expect(toggleOpen(null, 'climate-science')).toBe('climate-science')
    expect(toggleOpen('climate-science', 'extreme-weather')).toBe('extreme-weather')
    expect(toggleOpen('extreme-weather', 'extreme-weather')).toBeNull()
  })

  it('the player clearly ahead, or nobody (tie, or no correct answer)', () => {
    expect(mostCorrect([{ id: 'a', correct: 1 }, { id: 'b', correct: 3 }])).toBe('b')
    expect(mostCorrect([{ id: 'a', correct: 2 }, { id: 'b', correct: 2 }])).toBeNull()
    expect(mostCorrect([{ id: 'a', correct: 0 }, { id: 'b', correct: 0 }])).toBeNull()
  })
})

describe('an open category: its questions and its own filter', () => {
  const [ana] = reviewOf(quiz([{ id: 'p1', name: 'Ana' }]).record)
  const extremeWeather = ana.categories[1]
  const panel = (incorrectOnly: boolean) =>
    renderToStaticMarkup(
      <CategoryQuestionsPanel
        category={extremeWeather}
        chosenLabel="Your answer"
        incorrectOnly={incorrectOnly}
        announce={incorrectOnly}
        onIncorrectOnly={noop}
      />,
    )

  it('the filter appears with the questions of that category', () => {
    const html = panel(false)
    expect(html).toContain('Show incorrect answers only')
    expect(count(html, 'type="checkbox"')).toBe(1)
    expect(html).toContain('Test question extreme-weather-1')
    expect(html).toContain('Test question extreme-weather-2')
    // Only this category's questions.
    expect(html).not.toContain('Test question climate-science-1')
  })

  it('filtered: only the wrong answers of this category, announced', () => {
    const html = panel(true)
    expect(html).not.toContain('Test question extreme-weather-1')
    expect(html).toContain('Test question extreme-weather-2')
    expect(html).toContain('1 question shown')
  })
})

describe('questions and answers in the Profile', () => {
  it('Single Player: the categories first, all closed, no filter until one opens', () => {
    const { record } = quiz([{ id: 'p1', name: 'Ana' }])
    const html = renderToStaticMarkup(<GameReview record={record} headingLevel={3} />)
    expect(count(html, 'aria-expanded="false"')).toBe(4)
    expect(html).toMatch(/<h3><button[^>]*aria-expanded="false"/)
    expect(html).toContain('1 of 2 correct')
    // Each category in its own colour (the Quiz result's band colours).
    for (const c of ['bg-cs', 'bg-ew', 'bg-cj', 'bg-di']) expect(html).toContain(c)
    expect(html).not.toContain('Test question')
    expect(html).not.toContain('type="checkbox"')
  })

  it('Multiplayer: each player first ("Player 2 — Juan"), closed', () => {
    const { record } = quiz([
      { id: 'p1', name: 'Ana' },
      { id: 'p2', name: 'Juan' },
    ])
    const html = renderToStaticMarkup(<GameReview record={record} headingLevel={4} />)
    expect(count(html, 'aria-expanded="false"')).toBe(2)
    expect(html).toMatch(/<h4><button[^>]*>.*Player 1 — Ana/)
    expect(html).toContain('Player 2 — Juan')
    // A tie: nobody is singled out.
    expect(html).not.toContain('Most correct answers')
    expect(html).not.toContain('Name of climate-science')
  })
})

describe('recent games in the Profile', () => {
  const { record: one } = quiz([{ id: 'p1', name: 'Ana' }])
  const two = { ...one, id: 'other' }

  it('"Recent games": the latest game only, with "View last 10 games" when there are more', () => {
    const single = renderToStaticMarkup(<RecentGames games={[one]} onOpenGame={noop} onViewAll={noop} />)
    expect(single).toContain('>Recent games<')
    expect(single).toContain('Questions and answers: Quiz, 6 Nov 2026')
    expect(single).not.toContain('View last 10 games')
    const more = renderToStaticMarkup(<RecentGames games={[one, two]} onOpenGame={noop} onViewAll={noop} />)
    expect(count(more, 'Questions and answers:')).toBe(1)
    expect(more).toContain('View last 10 games')
    expect(more).not.toContain('View all')
  })

  it('an empty history says so; the full list shows every game', () => {
    expect(renderToStaticMarkup(<RecentGames games={[]} onOpenGame={noop} onViewAll={noop} />)).toContain(
      'No games yet.',
    )
    const all = renderToStaticMarkup(<AllRecentGames games={[one, two]} onOpenGame={noop} />)
    expect(count(all, 'Questions and answers:')).toBe(2)
    // Its title and its one Back are the panel's top bar: no second title, no Back here.
    expect(all).toContain('aria-label="Last 10 games"')
    expect(all).not.toContain('>Last 10 games<')
    expect(all).not.toContain('Back to Profile')
  })

  it("a game's questions and answers: no Back of its own, the game right at the top", () => {
    const html = renderToStaticMarkup(<GameRecordReview record={one} />)
    // Its one Back is the panel's top bar (profilePage): no button before the game.
    expect(html).not.toContain('Back')
    expect(html).not.toContain('Profile')
    expect(html.indexOf('<h3')).toBeLessThan(html.indexOf('<button'))
    // The game on the page itself, not in a card (2026-12-09): the Quiz mark of its Recent
    // games card, the title and date in the heading (read "Quiz, 6 Nov 2026"), then the
    // mode and result.
    const summary = html.slice(0, html.indexOf('</h3>'))
    expect(summary).not.toContain('border-border')
    expect(summary).not.toMatch(/class="[^"]*border-2 border-border bg-card/)
    expect(html.indexOf('bg-cs-soft')).toBeLessThan(html.indexOf('<h3'))
    expect(html).toMatch(/<h3[^>]*>Quiz<span class="sr-only">, <\/span><span[^>]*>6 Nov 2026<\/span><\/h3>/)
    expect(html).toContain('Single Player')
    expect(html).toContain('of 5 correct')
    // Its categories follow, closed, as before.
    expect(count(html, 'aria-expanded="false"')).toBe(4)
  })

  it('a facilitated session: told apart in words, no personal result, every player in its review', () => {
    const { record } = quiz([
      { id: 'p1', name: 'Ana' },
      { id: 'p2', name: 'Juan' },
    ])
    const session = { ...record, playMode: 'multi_device' as const, holderId: null }
    const card = renderToStaticMarkup(<RecentGames games={[session]} onOpenGame={noop} onViewAll={noop} />)
    expect(card).toContain('>Facilitator</span>')
    expect(card).toContain('Multiple devices · 2 players')
    // The tag says it: no visible "Session you facilitated" beside it (2026-11-26).
    expect(card).not.toContain('>Session you facilitated<')
    expect(card).not.toMatch(/\d+ of \d+ correct/)
    expect(card).toContain('Questions and answers: Quiz, 6 Nov 2026, session you facilitated')
    const review = renderToStaticMarkup(
      <AccessibilityProvider>
        <GameReview record={session} headingLevel={4} />
      </AccessibilityProvider>,
    )
    expect(review).toContain('Player 1 — Ana')
    expect(review).toContain('Player 2 — Juan')
    // Its summary: the tag says it, no second line saying it again (as on its card).
    const summary = renderToStaticMarkup(
      <AccessibilityProvider>
        <GameRecordReview record={session} />
      </AccessibilityProvider>,
    )
    expect(summary).toContain('>Facilitator</span>')
    expect(summary).toContain('Multiple devices · 2 players')
    expect(summary).not.toContain('>Session you facilitated<')
    // Last 10 games, large screens (2026-11-26): the tag on the line the result leaves
    // free, one line high — beside the title it wrapped and every card grew.
    const list = renderToStaticMarkup(<AllRecentGames games={[session]} onOpenGame={noop} />)
    const tags = list
      .split('Facilitator</span>')
      .slice(0, -1)
      .map((before) => before.slice(before.lastIndexOf('<span class="') + 13).split('"')[0])
    expect(tags).toHaveLength(2)
    expect(tags[0]).toContain('lg:hidden')
    expect(tags[1]).toMatch(/hidden lg:flex lg:py-0 lg:leading-5/)
  })
})

describe('the statistics in the Profile', () => {
  it('mark each mode as the set-up does and warm only the figures above zero', () => {
    const html = renderToStaticMarkup(
      <StatisticsCards
        stats={{
          trivia: { gamesPlayed: 3, gamesWon: 0, questionsAnswered: 12, correctAnswers: 7 },
          quiz: { gamesPlayed: 0, questionsAnswered: 0, correctAnswers: 0 },
        }}
      />,
    )
    // The three figures above zero, and the trophy of "Games won" (set apart, never a rank).
    expect(count(html, 'tabular-nums text-reward-foreground')).toBe(3)
    expect(count(html, 'border-reward-border')).toBe(3)
    expect(html).toContain('lucide-trophy')
    expect(html).toContain('bg-reward-surface')
    // The modes' marks (decorative), not generic icons; the titles say the mode.
    expect(html).toContain('bg-ochre-surface')
    expect(html).toContain('bg-cs-soft')
  })

  it('games, questions and correct answers each show their own breakdown (hidden at first, never pinned)', () => {
    const html = renderToStaticMarkup(
      <StatisticsCards
        stats={{
          trivia: {
            gamesPlayed: 3,
            gamesWon: 1,
            questionsAnswered: 12,
            correctAnswers: 7,
            gamesByMode: { single: 2, oneDevice: 1, multiDevice: 0 },
            answeredByCategory: { 'climate-science': 5, 'extreme-weather': 7 },
            correctByCategory: { 'climate-science': 3, 'extreme-weather': 4 },
          },
          quiz: { gamesPlayed: 0, questionsAnswered: 0, correctAnswers: 0 },
        }}
      />,
    )
    // Six cards (three per game: not "Games won"), each described by its breakdown; no
    // open/closed state to keep (nothing pins a breakdown).
    expect(count(html, 'aria-describedby=')).toBe(6)
    expect(html).not.toContain('aria-expanded')
    expect(html).toContain('Questions answered, 12')
    expect(html).toContain('Correct answers, 7')
    expect(html).toContain('Games played, 3')
    expect(html).toContain('Questions answered by category')
    expect(html).toContain('Correct answers by category')
    expect(html).toContain('Games by mode')
    // The panels: by mode, and by category (answered and correct never mixed).
    expect(html).toMatch(/Single Player<\/span><span class="font-bold tabular-nums">2</)
    // Single Player solid like its Home button; the two Multiplayer modes outlined.
    expect(count(html, 'bg-primary text-primary-foreground')).toBe(2)
    expect(count(html, 'border-ink bg-card text-foreground')).toBe(4)
    expect(html).toMatch(/Climate Science<\/span><span class="font-bold tabular-nums">5</)
    expect(html).toMatch(/Climate Science<\/span><span class="font-bold tabular-nums">3</)
    expect(count(html, 'hidden=""')).toBe(6)
    // No "Earlier games" line, even for totals stored before the breakdowns.
    const older = renderToStaticMarkup(
      <StatisticsCards
        stats={{
          trivia: { gamesPlayed: 3, gamesWon: 1, questionsAnswered: 12, correctAnswers: 7 },
          quiz: { gamesPlayed: 0, questionsAnswered: 0, correctAnswers: 0 },
        }}
      />,
    )
    expect(older).not.toContain('Earlier games')
  })
})

describe('the time per question slider', () => {
  it('orders the options from less to more time, "No limit" last', () => {
    expect(timeSliderSteps(TIME_PER_QUESTION_OPTIONS).map((s) => s.mark)).toEqual([
      '30 s',
      '40 s',
      '50 s',
      '60 s',
      'No limit',
    ])
    for (const time of TIME_PER_QUESTION_OPTIONS) expect(fromTimeValue(timeValue(time))).toBe(time)
  })

  it('says the value in words (screen readers and the visible pill)', () => {
    const html = renderToStaticMarkup(<TimeSlider value={null} onChange={noop} />)
    expect(html).toContain('Time per question')
    expect(html).toContain('aria-valuetext="No time limit"')
    expect(html).toContain('max="4"')
    expect(html).toContain('value="4"')
    expect(renderToStaticMarkup(<TimeSlider value={30} onChange={noop} />)).toContain('aria-valuetext="30 seconds"')
  })
})
