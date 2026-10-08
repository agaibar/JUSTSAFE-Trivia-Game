import { describe, expect, it } from 'vitest'
import {
  createSession,
  evaluateAnswer,
  getCurrentQuestion,
  getLastAnswer,
  isLastQuestion,
  selectSessionQuestions,
  transition,
} from '@/core/gameEngine'
import { CORRECT, WRONG, makeConfig, makeElement, makeQuestion } from '@/core/testFixtures'
import type { GameAction, GameSession, SessionContent } from '@/types/game'

const content: SessionContent = {
  questions: ['q1', 'q2', 'q3', 'q4', 'q5'].map((id) => makeQuestion(id)),
  elements: [makeElement('e20', 20), makeElement('e50', 50), makeElement('e100', 100)],
}

function newSession(questionCount = 5): GameSession {
  const config = makeConfig({ questionCount })
  return createSession(config, selectSessionQuestions(content.questions, config))
}

function run(session: GameSession, actions: GameAction[], c = content): GameSession {
  return actions.reduce((s, a) => transition(s, a, c), session)
}

// Answers every question with the given options, going through all phases.
function play(optionIds: string[], c = content, session = newSession(optionIds.length)) {
  return run(
    session,
    optionIds.flatMap((optionId): GameAction[] => [
      { type: 'ANSWER', optionId },
      { type: 'CONTINUE' },
    ]),
    c,
  )
}

describe('evaluateAnswer', () => {
  const question = makeQuestion('q1')

  it('returns true for the correct option', () => {
    expect(evaluateAnswer(question, CORRECT)).toBe(true)
  })

  it('returns false for a wrong option', () => {
    expect(evaluateAnswer(question, WRONG)).toBe(false)
  })
})

describe('selectSessionQuestions', () => {
  const mixed = [
    makeQuestion('ew1', 'extreme-weather'),
    makeQuestion('cs1', 'climate-science'),
    makeQuestion('ew2', 'extreme-weather'),
    makeQuestion('cj1', 'climate-justice'),
  ]

  it('filters by the selected categories, keeping order', () => {
    const config = makeConfig({ categoryIds: ['extreme-weather', 'climate-justice'], questionCount: 10 })
    expect(selectSessionQuestions(mixed, config)).toEqual(['ew1', 'ew2', 'cj1'])
  })

  it('respects questionCount', () => {
    const config = makeConfig({ categoryIds: ['extreme-weather', 'climate-science'], questionCount: 2 })
    expect(selectSessionQuestions(mixed, config)).toEqual(['ew1', 'cs1'])
  })

  it('returns all available questions when fewer than questionCount', () => {
    const config = makeConfig({ questionCount: 5 })
    expect(selectSessionQuestions(mixed, config)).toEqual(['ew1', 'ew2'])
  })
})

describe('createSession', () => {
  it('starts on the first question with an empty kit', () => {
    const config = makeConfig({ mode: 'challenge' })
    expect(createSession(config, ['q1', 'q2'])).toEqual({
      config,
      questionIds: ['q1', 'q2'],
      currentIndex: 0,
      phase: 'question',
      answers: [],
      unlockedElementIds: [],
      lastNewlyUnlockedIds: [],
    })
  })

  it('throws without questions', () => {
    expect(() => createSession(makeConfig(), [])).toThrow()
  })
})

describe('transition: ANSWER', () => {
  it('records a correct answer, moves to feedback and unlocks the first milestone', () => {
    const s = transition(newSession(), { type: 'ANSWER', optionId: CORRECT }, content)
    expect(s.phase).toBe('feedback')
    expect(getLastAnswer(s)).toEqual({ questionId: 'q1', selectedOptionId: CORRECT, isCorrect: true })
    expect(s.unlockedElementIds).toEqual(['e20'])
    expect(s.lastNewlyUnlockedIds).toEqual(['e20'])
  })

  it('records a wrong answer, moves to feedback and does not unlock', () => {
    const s = transition(newSession(), { type: 'ANSWER', optionId: WRONG }, content)
    expect(s.phase).toBe('feedback')
    expect(getLastAnswer(s)?.isCorrect).toBe(false)
    expect(s.unlockedElementIds).toEqual([])
    expect(s.lastNewlyUnlockedIds).toEqual([])
  })

  it('never unlocks on a wrong answer, even with a 0% threshold', () => {
    const c = { ...content, elements: [makeElement('e0', 0)] }
    const s = transition(newSession(), { type: 'ANSWER', optionId: WRONG }, c)
    expect(s.unlockedElementIds).toEqual([])
  })

  it('ignores a second answer (double tap) outside the question phase', () => {
    const answered = transition(newSession(), { type: 'ANSWER', optionId: WRONG }, content)
    expect(transition(answered, { type: 'ANSWER', optionId: CORRECT }, content)).toBe(answered)
  })

  it('ignores an unknown option id', () => {
    const session = newSession()
    expect(transition(session, { type: 'ANSWER', optionId: 'nope' }, content)).toBe(session)
  })

  it('does not mutate the input session', () => {
    const session = newSession()
    const snapshot = structuredClone(session)
    transition(session, { type: 'ANSWER', optionId: CORRECT }, content)
    expect(session).toEqual(snapshot)
  })
})

describe('transition: CONTINUE', () => {
  it('keeps the newly unlocked elements visible during feedback', () => {
    const s = transition(newSession(), { type: 'ANSWER', optionId: CORRECT }, content)
    expect(s.phase).toBe('feedback')
    expect(s.lastNewlyUnlockedIds).toEqual(['e20'])
  })

  it('moves from feedback straight to the next question and clears the last unlocks', () => {
    const s = run(newSession(), [{ type: 'ANSWER', optionId: CORRECT }, { type: 'CONTINUE' }])
    expect(s.phase).toBe('question')
    expect(s.currentIndex).toBe(1)
    expect(getCurrentQuestion(s, content)?.id).toBe('q2')
    expect(s.lastNewlyUnlockedIds).toEqual([])
  })

  it('completes the session from the feedback of the last question', () => {
    const s = transition(newSession(1), { type: 'ANSWER', optionId: CORRECT }, content)
    expect(s.phase).toBe('feedback')
    expect(isLastQuestion(s)).toBe(true)
    expect(transition(s, { type: 'CONTINUE' }, content).phase).toBe('completed')
  })

  it('never passes through a separate progress phase', () => {
    let s = newSession()
    const phases = new Set<string>([s.phase])
    while (s.phase !== 'completed') {
      const action: GameAction =
        s.phase === 'question' ? { type: 'ANSWER', optionId: CORRECT } : { type: 'CONTINUE' }
      s = transition(s, action, content)
      phases.add(s.phase)
    }
    expect([...phases]).toEqual(['question', 'feedback', 'completed'])
  })

  it('is ignored in the question and completed phases', () => {
    const session = newSession()
    expect(transition(session, { type: 'CONTINUE' }, content)).toBe(session)

    const completed = play([CORRECT])
    expect(completed.phase).toBe('completed')
    expect(transition(completed, { type: 'CONTINUE' }, content)).toBe(completed)
  })
})

describe('transition: RESTART', () => {
  it('returns a fresh session with the same config and questions', () => {
    const start = newSession()
    const played = play([CORRECT, CORRECT, WRONG, CORRECT, WRONG])
    expect(transition(played, { type: 'RESTART' }, content)).toEqual(start)
  })
})

describe('mixed category session', () => {
  const mixed: SessionContent = {
    questions: [
      makeQuestion('ew1', 'extreme-weather'),
      makeQuestion('ew2', 'extreme-weather'),
      makeQuestion('cs1', 'climate-science'),
      makeQuestion('cs2', 'climate-science'),
    ],
    elements: [
      makeElement('ew50', 50, 'extreme-weather'),
      makeElement('ew100', 100, 'extreme-weather'),
      makeElement('cs50', 50, 'climate-science'),
    ],
  }
  const config = makeConfig({ categoryIds: ['extreme-weather', 'climate-science'], questionCount: 4 })

  it('unlocks elements per category based on that category’s progress', () => {
    const session = createSession(config, selectSessionQuestions(mixed.questions, config))
    // ew1 ✓ (EW 50%), ew2 ✓ (EW 100%), cs1 ✗ (CS 0%), cs2 ✓ (CS 50%)
    const s = play([CORRECT, CORRECT, WRONG, CORRECT], mixed, session)
    expect(s.phase).toBe('completed')
    expect(s.unlockedElementIds).toEqual(['ew50', 'ew100', 'cs50'])
  })
})

describe('full MVP loop (5 questions, 3 kit elements)', () => {
  it('all correct: completes with the full kit', () => {
    const s = play([CORRECT, CORRECT, CORRECT, CORRECT, CORRECT])
    expect(s.phase).toBe('completed')
    expect(s.answers).toHaveLength(5)
    expect(s.unlockedElementIds).toEqual(['e20', 'e50', 'e100'])
  })

  it('3 of 5 correct: completes with the 20% and 50% elements only', () => {
    const s = play([CORRECT, WRONG, CORRECT, WRONG, CORRECT])
    expect(s.phase).toBe('completed')
    expect(s.unlockedElementIds).toEqual(['e20', 'e50'])
  })

  it('none correct: still completes normally, with no elements', () => {
    const s = play([WRONG, WRONG, WRONG, WRONG, WRONG])
    expect(s.phase).toBe('completed')
    expect(s.answers).toHaveLength(5)
    expect(s.unlockedElementIds).toEqual([])
  })

  it('unlocks each milestone at the moment its threshold is reached', () => {
    let s = newSession()
    const unlockedPerQuestion: string[][] = []
    for (let i = 0; i < 5; i++) {
      s = transition(s, { type: 'ANSWER', optionId: CORRECT }, content)
      unlockedPerQuestion.push(s.lastNewlyUnlockedIds)
      s = transition(s, { type: 'CONTINUE' }, content)
    }
    // 20% → e20, 40% → none, 60% → e50, 80% → none, 100% → e100
    expect(unlockedPerQuestion).toEqual([['e20'], [], ['e50'], [], ['e100']])
  })
})
