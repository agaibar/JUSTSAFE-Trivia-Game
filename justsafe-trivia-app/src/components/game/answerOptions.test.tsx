// Questions with two, three or four answers (2026-11-26): the content model, the layout of
// the answers (the active player's and the other devices'), selection, Confirm, the learning
// state and the spoken text, and both games' rules. Rendered to markup: there is no DOM test
// library, so what a first render shows is checked here and the taps through the engines.
// Synthetic fixtures only (core/testFixtures): no content file is read or changed.
import type { ReactNode } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it, vi } from 'vitest'
import { questionSpeech } from '@/accessibility/speechText'
import { answerGridClass, threeAnswerSpacing } from '@/components/game/answerLayout'
import { LEARNING_TEXT, QUESTION_TEXT } from '@/components/game/gameText'
import QuestionView, { type ConfirmedAnswer } from '@/components/views/QuestionView'
import { createQuizSession, getCurrentQuizQuestion, quizTransition } from '@/core/quiz/quizEngine'
import {
  CORRECT,
  LONG_OPTION,
  LONG_PROMPT,
  makeLongQuestion,
  makeQuestionWithOptions,
  makeTrueFalseQuestion,
  WRONG,
} from '@/core/testFixtures'
import { createTriviaSession, getCurrentTriviaQuestion, triviaTransition } from '@/core/trivia/triviaEngine'
import { quizRecord } from '@/history/gameRecord'
import { MAX_OPTIONS, MIN_OPTIONS, OPTION_LETTERS, type Category, type CategoryId, type Question } from '@/types/question'
import type { QuizSession } from '@/types/quiz'
import { DEFAULT_PARTS_PER_PIECE } from '@/types/trivia'

// Reading aloud needs the browser's speech: not part of what is checked here.
vi.mock('@/accessibility/useAutoRead', () => ({ useAutoRead: () => {} }))
vi.mock('@/components/accessibility/ListenButton', () => ({ default: () => null }))
vi.mock('@/audio/useSoundCue', () => ({ useSoundCue: () => () => {} }))
vi.mock('@/accessibility/accessibilityContext', async () => {
  const { createContext } = await import('react')
  const { DEFAULT_SETTINGS } = await import('@/accessibility/settings')
  return { useAccessibility: () => ({ settings: DEFAULT_SETTINGS }), AccessibilityContext: createContext(null) }
})
vi.mock('radix-ui', async (original) => {
  const radix = await original<typeof import('radix-ui')>()
  return { ...radix, Dialog: { ...radix.Dialog, Portal: ({ children }: { children: ReactNode }) => children } }
})

const noop = () => {}
const COUNTS = [2, 3, 4] as const

function render(question: Question, props: Partial<Parameters<typeof QuestionView>[0]> = {}) {
  return renderToStaticMarkup(
    <QuestionView question={question} questionNumber={1} onAnswer={noop} onNext={noop} {...props} />,
  )
}

// The answers' grid: the element with the shared grid class, and its markup.
function answerGrid(html: string, count: number) {
  const start = html.indexOf(`class="${answerGridClass(count)}`)
  expect(start).toBeGreaterThan(-1)
  return html.slice(start)
}

const count = (html: string, part: string) => html.split(part).length - 1

// The markup of one answer: a label (with its radio) when chosen, a list item when watched.
function option(html: string, text: string, tag: 'label' | 'li') {
  return html.split(`<${tag}`).slice(1).find((item) => item.includes(text)) ?? ''
}

describe('the content model', () => {
  it('two to four options, one letter for each', () => {
    expect([MIN_OPTIONS, MAX_OPTIONS]).toEqual([2, 4])
    expect(OPTION_LETTERS).toHaveLength(MAX_OPTIONS)
    expect(OPTION_LETTERS).toEqual(['A', 'B', 'C', 'D'])
  })
})

describe('the layout of the answers', () => {
  it('four answers: the validated 2 × 2 from 768px at the standard text size, unchanged', () => {
    expect(answerGridClass(4)).toBe(
      'grid grid-cols-[minmax(0,1fr)] gap-3 max-sm:gap-2.5 large-text:gap-y-4 md:standard-text:grid-cols-2',
    )
  })

  it('two or three answers: one under the other at every size, never a 2 × 2', () => {
    for (const n of [2, 3]) {
      expect(answerGridClass(n)).not.toContain('grid-cols-2')
      expect(answerGridClass(n)).toContain('grid-cols-[minmax(0,1fr)]')
    }
  })

  it('two or three answers: across the whole tray on a desktop; below 1024px as before', () => {
    for (const n of [2, 3]) {
      expect(answerGridClass(n)).toContain('md:standard-text:max-w-3xl lg:standard-text:max-w-none')
      expect(answerGridClass(n)).not.toMatch(/(^|\s)(sm|md|max-sm|max-md|max-lg):[\w:-]*grid-cols-2/)
    }
  })

  it('three answers on a short desktop window only: a little less air, never a fixed height', () => {
    for (const n of [2, 4]) expect(threeAnswerSpacing(n)).toEqual({ stack: '', grid: '', tile: '' })
    const three = threeAnswerSpacing(3)
    for (const classes of Object.values(three)) {
      expect(classes).not.toBe('')
      expect(classes.split(' ').every((c) => c.startsWith('h-short:lg:standard-text:'))).toBe(true)
      expect(classes).not.toMatch(/(^|:)(h-\d|max-h-|text-|leading-)/)
    }
    expect(option(render(makeQuestionWithOptions('q', 3)), 'Option A', 'label')).toContain(three.tile)
    expect(option(render(makeQuestionWithOptions('q', 4)), 'Option A', 'label')).not.toContain(three.tile)
  })

  it('no fixed heights: a long answer grows its tile, never scrolls inside it', () => {
    for (const n of COUNTS) {
      expect(answerGridClass(n)).not.toMatch(/(^|\s)(h-\d|max-h-|overflow-)/)
      const html = render(makeLongQuestion('long', n))
      const tile = option(html, LONG_OPTION, 'label')
      expect(tile).toContain('[overflow-wrap:anywhere]')
      expect(tile).not.toMatch(/overflow-(auto|scroll|y-auto)/)
    }
  })
})

describe("the active player's answers", () => {
  for (const n of COUNTS) {
    it(`${n} options: ${n} radios lettered ${OPTION_LETTERS.slice(0, n).join(', ')}, then Confirm`, () => {
      const question = makeQuestionWithOptions('q', n)
      const html = render(question)
      const grid = answerGrid(html, n)
      expect(count(grid, 'type="radio"')).toBe(n)
      for (const [i, o] of question.options.entries()) {
        expect(option(html, o.text, 'label')).toContain(`<span class="sr-only">${OPTION_LETTERS[i]}: </span>`)
      }
      expect(html).not.toContain(`>${OPTION_LETTERS[n] ?? 'E'}: </span>`)
      expect(html).toContain(QUESTION_TEXT.confirm)
      // Nothing chosen yet: nothing is marked.
      expect(html).not.toContain(`>${QUESTION_TEXT.selected}<`)
    })
  }

  it('a True / False question: two answers, A and B, one under the other', () => {
    const html = render(makeTrueFalseQuestion('tf'))
    expect(count(answerGrid(html, 2), 'type="radio"')).toBe(2)
    expect(option(html, 'True', 'label')).toContain('<span class="sr-only">A: </span>')
    expect(option(html, 'False', 'label')).toContain('<span class="sr-only">B: </span>')
  })

  for (const n of COUNTS) {
    it(`${n} options: the chosen one is checked and tagged "Selected" (outline, tick), the others not`, () => {
      const question = makeQuestionWithOptions('q', n)
      const chosen = question.options[n - 1]
      const html = render(question, { selectedOptionId: chosen.id })
      expect(option(html, chosen.text, 'label')).toContain('checked=""')
      expect(option(html, chosen.text, 'label')).toContain(QUESTION_TEXT.selected)
      expect(option(html, chosen.text, 'label')).toContain('ring-primary')
      expect(count(html, `>${QUESTION_TEXT.selected}</span>`)).toBe(1)
      for (const other of question.options.filter((o) => o !== chosen)) {
        expect(option(html, other.text, 'label')).not.toContain('checked=""')
      }
    })
  }
})

describe("the other devices' view of the answers", () => {
  for (const n of COUNTS) {
    it(`${n} options: the same layout and letters as the active player's, never selectable`, () => {
      const question = makeQuestionWithOptions('q', n)
      const html = render(question, { waitingFor: 'Ana', selectedOptionId: null })
      const grid = answerGrid(html, n)
      expect(count(grid, '<li')).toBe(n)
      expect(html).not.toContain('type="radio"')
      expect(html).not.toContain(QUESTION_TEXT.confirm)
      for (const [i, o] of question.options.entries()) {
        expect(option(html, o.text, 'li')).toContain(`<span class="sr-only">${OPTION_LETTERS[i]}: </span>`)
      }
    })
  }

  it('three options: the active player\'s choice is marked as on their device (tick, "Selected")', () => {
    const question = makeQuestionWithOptions('q', 3)
    const third = question.options[2]!
    const html = render(question, { waitingFor: 'Ana', selectedOptionId: third.id })
    const chosen = option(html, third.text, 'li')
    expect(chosen).toContain('data-chosen="true"')
    expect(chosen).toContain('lucide-circle-check')
    expect(chosen).toContain(QUESTION_TEXT.selected)
    for (const other of question.options.slice(0, 2)) {
      expect(option(html, other.text, 'li')).not.toContain('data-chosen')
    }
  })
})

describe('the learning state after Confirm', () => {
  const confirmed = (question: Question, selectedOptionId: string): ConfirmedAnswer => ({
    answer: { questionId: question.id, selectedOptionId, isCorrect: selectedOptionId === question.correctOptionId },
    isLastQuestion: false,
  })

  for (const n of [2, 3] as const) {
    it(`${n} options, a wrong answer: the player's answer and the correct one, with their letters`, () => {
      const question = makeQuestionWithOptions('q', n)
      const html = render(question, { confirmed: confirmed(question, WRONG) })
      expect(html).not.toContain('type="radio"')
      expect(html).toContain(`>${LEARNING_TEXT.yourAnswer}<`)
      expect(html).toContain(`>${LEARNING_TEXT.correctAnswer}<`)
      expect(option(html, 'Option B', 'li')).toContain('<span class="sr-only">B: </span>')
      expect(option(html, 'Option A', 'li')).toContain('<span class="sr-only">A: </span>')
      // It waits for Next: nothing moves on by itself.
      expect(html).toContain(LEARNING_TEXT.nextQuestion)
    })

    it(`${n} options, a correct answer: only the player's answer`, () => {
      const question = makeQuestionWithOptions('q', n)
      const html = render(question, { confirmed: confirmed(question, CORRECT) })
      expect(html).toContain(`>${LEARNING_TEXT.yourAnswer}<`)
      expect(html).not.toContain(`>${LEARNING_TEXT.correctAnswer}<`)
      expect(html).toContain(LEARNING_TEXT.nextQuestion)
    })
  }

  it('a True / False question answered wrong: "True" is the answer, "False" (B) the correct one', () => {
    const question = makeTrueFalseQuestion('tf')
    const html = render(question, { confirmed: confirmed(question, 'true') })
    expect(option(html, 'False', 'li')).toContain(LEARNING_TEXT.correctAnswer)
    expect(option(html, 'False', 'li')).toContain('<span class="sr-only">B: </span>')
  })

  it('long texts: the long prompt and the answers are shown whole', () => {
    const question = makeLongQuestion('long', 3)
    const html = render(question, { confirmed: confirmed(question, WRONG) })
    expect(html).toContain(LONG_PROMPT)
    expect(html).toContain(`${LONG_OPTION} (2)`)
  })
})

describe('the spoken question', () => {
  it('reads only the options the question has', () => {
    expect(questionSpeech(makeTrueFalseQuestion('tf'), 1, 5)).toEqual([
      'Question 1 of 5.',
      'True or false: test statement tf',
      'Option A: True',
      'Option B: False',
    ])
    const three = questionSpeech(makeQuestionWithOptions('q', 3), 2, undefined)
    expect(three.filter((c) => c.startsWith('Option '))).toEqual([
      'Option A: Option A',
      'Option B: Option B',
      'Option C: Option C',
    ])
  })
})

const ALL: CategoryId[] = ['climate-science', 'extreme-weather', 'climate-justice', 'disinformation']
// Every category with two, three and four option questions.
const MIXED_BANK: Question[] = ALL.flatMap((c) => COUNTS.map((n) => makeQuestionWithOptions(`${c}-${n}`, n, c)))

describe('the rules with 2, 3 and 4 options', () => {
  it('the Quiz: each answer judged, an option a question lacks ignored, Next needed to go on', () => {
    let s: QuizSession = createQuizSession(
      { players: [{ id: 'p1', name: 'Ana' }], questionsPerPlayer: 10, categoryIds: ALL, difficulty: 'basic' },
      MIXED_BANK,
      () => 0.3,
    )
    const seen = new Set<number>()
    for (let turn = 0; turn < 10; turn++) {
      const question = getCurrentQuizQuestion(s, MIXED_BANK)!
      seen.add(question.options.length)
      const missing = ['opt-a', 'opt-b', 'opt-c', 'opt-d'].find((id) => !question.options.some((o) => o.id === id))
      if (missing) expect(quizTransition(s, { type: 'ANSWER', optionId: missing }, MIXED_BANK)).toBe(s)
      const optionId = turn % 2 === 0 ? CORRECT : WRONG
      s = quizTransition(s, { type: 'ANSWER', optionId }, MIXED_BANK)
      expect(s.phase).toBe('feedback')
      expect(s.answers.at(-1)).toMatchObject({ selectedOptionId: optionId, isCorrect: optionId === CORRECT })
      // The learning state stays until Continue (no automatic advance in the rules).
      expect(quizTransition(s, { type: 'ANSWER', optionId }, MIXED_BANK)).toBe(s)
      s = quizTransition(s, { type: 'CONTINUE' }, MIXED_BANK)
    }
    expect(s.phase).toBe('completed')
    expect([...seen].sort()).toEqual([2, 3, 4])
  })

  it('Trivia: a two option question is judged, and a third option is ignored', () => {
    const bank = ALL.map((c) => makeQuestionWithOptions(`${c}-2`, 2, c))
    const config = { players: [{ id: 'p1', name: 'Ana' }], categoryIds: ALL, difficulty: 'basic' as const, partsPerPiece: DEFAULT_PARTS_PER_PIECE }
    let s = createTriviaSession(config, bank)
    s = triviaTransition(s, { type: 'ROLL' }, bank, () => 0.5 / 6)
    s = triviaTransition(s, { type: 'CONTINUE' }, bank, () => 0)
    expect(getCurrentTriviaQuestion(s, bank)?.options).toHaveLength(2)
    expect(triviaTransition(s, { type: 'ANSWER', optionId: 'opt-c' }, bank, () => 0)).toBe(s)
    const right = triviaTransition(s, { type: 'ANSWER', optionId: CORRECT }, bank, () => 0)
    expect(right.phase).toBe('feedback')
    expect(right.answers.at(-1)?.isCorrect).toBe(true)
    const wrong = triviaTransition(s, { type: 'ANSWER', optionId: WRONG }, bank, () => 0)
    expect(wrong.answers.at(-1)?.isCorrect).toBe(false)
  })

  it('a finished game records each question with its own options (two, three or four)', () => {
    const bank = COUNTS.map((n) => makeQuestionWithOptions(`extreme-weather-${n}`, n))
    const session: QuizSession = {
      ...createQuizSession(
        { players: [{ id: 'p1', name: 'Ana' }], questionsPerPlayer: 5, categoryIds: ['extreme-weather'], difficulty: 'basic' },
        bank,
        () => 0,
      ),
      phase: 'completed',
    }
    session.answers = bank.map(({ id: questionId }) => questionId).map((questionId) => ({
      playerId: 'p1',
      questionId,
      categoryId: 'extreme-weather',
      selectedOptionId: CORRECT,
      isCorrect: true,
    }))
    const categories: Category[] = [{ id: 'extreme-weather', name: 'Extreme weather', resilienceArea: '', description: '' }]
    const record = quizRecord(session, bank, categories, { id: 'g', finishedAt: '2026-11-26T10:00:00.000Z' })
    expect(record.questions.map((q) => q.options.length).sort()).toEqual([2, 3, 4])
  })
})
