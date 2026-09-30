import { describe, expect, it } from 'vitest'
import { createSession } from '@/core/gameEngine'
import { calculateCategoryProgress, findNewlyUnlocked } from '@/core/resilienceKit'
import { makeConfig, makeElement, makeQuestion } from '@/core/testFixtures'
import type { AnswerRecord, GameSession } from '@/types/game'

const questions = ['q1', 'q2', 'q3', 'q4', 'q5'].map((id) => makeQuestion(id))

function sessionWith(answers: [string, boolean][], questionIds = questions.map((q) => q.id)): GameSession {
  const records: AnswerRecord[] = answers.map(([questionId, isCorrect]) => ({
    questionId,
    selectedOptionId: 'opt-a',
    isCorrect,
  }))
  return { ...createSession(makeConfig(), questionIds), answers: records }
}

describe('calculateCategoryProgress', () => {
  it('is 0 at the start of a session', () => {
    expect(calculateCategoryProgress(sessionWith([]), questions, 'extreme-weather')).toBe(0)
  })

  it('gives exactly 60 for 3 correct out of 5', () => {
    const session = sessionWith([['q1', true], ['q2', true], ['q3', true]])
    expect(calculateCategoryProgress(session, questions, 'extreme-weather')).toBe(60)
  })

  it('does not increase with wrong answers', () => {
    const session = sessionWith([['q1', true], ['q2', false], ['q3', false]])
    expect(calculateCategoryProgress(session, questions, 'extreme-weather')).toBe(20)
  })

  it('uses only that category’s questions in a mixed session', () => {
    const mixed = [
      makeQuestion('ew1', 'extreme-weather'),
      makeQuestion('ew2', 'extreme-weather'),
      makeQuestion('cs1', 'climate-science'),
      makeQuestion('cs2', 'climate-science'),
      makeQuestion('cs3', 'climate-science'),
      makeQuestion('cs4', 'climate-science'),
    ]
    const session = sessionWith(
      [['ew1', true], ['cs1', true], ['cs2', false]],
      mixed.map((q) => q.id),
    )
    expect(calculateCategoryProgress(session, mixed, 'extreme-weather')).toBe(50)
    expect(calculateCategoryProgress(session, mixed, 'climate-science')).toBe(25)
  })

  it('is 0 for a category with no questions in the session', () => {
    const session = sessionWith([['q1', true]])
    expect(calculateCategoryProgress(session, questions, 'climate-justice')).toBe(0)
  })
})

describe('findNewlyUnlocked', () => {
  const elements = [makeElement('e20', 20), makeElement('e50', 50), makeElement('e100', 100)]

  it('unlocks an element when progress exactly equals its threshold', () => {
    expect(findNewlyUnlocked(elements, 'extreme-weather', 20, [])).toEqual(['e20'])
  })

  it('does not unlock below the threshold', () => {
    expect(findNewlyUnlocked(elements, 'extreme-weather', 19, [])).toEqual([])
  })

  it('does not return already unlocked elements', () => {
    expect(findNewlyUnlocked(elements, 'extreme-weather', 60, ['e20'])).toEqual(['e50'])
  })

  it('ignores elements of other categories', () => {
    const withOther = [...elements, makeElement('cs20', 20, 'climate-science')]
    expect(findNewlyUnlocked(withOther, 'extreme-weather', 20, [])).toEqual(['e20'])
  })

  it('unlocks several elements when several thresholds are crossed at once', () => {
    expect(findNewlyUnlocked(elements, 'extreme-weather', 100, [])).toEqual(['e20', 'e50', 'e100'])
  })
})
