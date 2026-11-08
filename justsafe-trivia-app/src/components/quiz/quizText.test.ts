import { describe, expect, it } from 'vitest'
import {
  availabilityMessage,
  encouragement,
  multiplayerResultSpeech,
  nextTurnLabel,
  progressText,
  quizResultSpeech,
  rewardLines,
  summaryLines,
} from '@/components/quiz/quizText'
import type { Category } from '@/types/question'

const category = (name: string): Category => ({
  id: 'extreme-weather',
  name,
  resilienceArea: '',
  description: '',
})
const four = ['Climate Science', 'Extreme Weather', 'Climate Justice', 'Disinformation'].map(category)

describe('live set-up summary', () => {
  it('one player: no player count, no "each", no total', () => {
    expect(
      summaryLines({
        mode: 'Quiz',
        players: 1,
        questionsPerPlayer: 5,
        difficulty: 'basic',
        categories: [four[1]],
        totalCategories: 4,
        duration: { min: 5, max: 5 },
      }),
    ).toEqual({ main: 'Quiz · 5 questions · Basic · Extreme Weather', detail: 'About 5 minutes' })
  })

  it('several players: "questions each" first, then the total and the duration', () => {
    expect(
      summaryLines({
        mode: 'Quiz',
        players: 4,
        questionsPerPlayer: 5,
        difficulty: 'both',
        categories: four,
        totalCategories: 4,
        duration: { min: 15, max: 25 },
      }),
    ).toEqual({
      main: 'Quiz · 4 players · 5 questions each · Basic + Challenge · All 4 categories',
      detail: '20 questions in total · About 15–25 minutes',
    })
  })

  it('says plainly when no category is selected', () => {
    const lines = summaryLines({
      mode: 'Quiz',
      players: 1,
      questionsPerPlayer: 5,
      difficulty: 'basic',
      categories: [],
      totalCategories: 4,
      duration: { min: 5, max: 5 },
    })
    expect(lines.main).toBe('Quiz · 5 questions · Basic · No category selected')
  })

  it('describes learning progress, not a score', () => {
    expect(progressText({ correct: 1, answered: 1 })).toBe('1 correct of 1 question')
    expect(progressText({ correct: 2, answered: 3 })).toBe('2 correct of 3 questions')
  })

  it('explains why a configuration cannot start', () => {
    expect(availabilityMessage({ ok: true })).toBeNull()
    expect(availabilityMessage({ ok: false, reason: 'no-categories' })).toBe('Choose at least one category.')
    expect(availabilityMessage({ ok: false, reason: 'not-enough-questions' })).toMatch(/no questions/)
  })

  it('result: encouragement depends on learning, never on ranking', () => {
    expect(encouragement({ correct: 5, answered: 5 })).toMatch(/every question correctly/)
    expect(encouragement({ correct: 3, answered: 5 })).toMatch(/Well done/)
    expect(encouragement({ correct: 1, answered: 5 })).toMatch(/chance to learn/)
    expect(encouragement({ correct: 1, answered: 5 })).not.toMatch(/Kit/)
  })

  it('reward after a correct answer: progress, or the completed piece', () => {
    const piece = { name: 'Extreme Weather', area: 'Adaptation Actions', total: 3 }
    expect(rewardLines({ ...piece, correct: 2, state: 'in-progress' })).toEqual({
      title: "Nice! You've made progress on your Extreme Weather Kit piece.",
      detail: '2 correct of 3 — it builds your Adaptation Actions.',
    })
    const complete = rewardLines({ ...piece, correct: 3, state: 'complete' })
    expect(complete.title).toBe('Extreme Weather Kit piece complete!')
    // "Mastered" is kept for the final result.
    expect(complete.detail).not.toMatch(/master/i)
  })

  it('result reads every category of the game, with no Kit, and stops there', () => {
    expect(
      quizResultSpeech({
        score: { correct: 4, answered: 6 },
        pieces: [
          { name: 'Disinformation', area: 'Climate Awareness', correct: 3, total: 3, state: 'complete' },
          { name: 'Climate Justice', area: 'Inclusive Resilience', correct: 1, total: 2, state: 'in-progress' },
          { name: 'Extreme Weather', area: 'Adaptation Actions', correct: 0, total: 1, state: 'locked' },
          { name: 'Climate Science', area: 'Climate Knowledge', correct: 0, total: 0, state: 'not-in-game' },
        ],
      }),
    ).toEqual([
      'Round complete.',
      '4 correct of 6 questions.',
      'Well done! You are building strong climate knowledge.',
      'Results by category.',
      'Disinformation. 3 correct of 3. All correct.',
      // Otherwise: name and score only, 0 correct included.
      'Climate Justice. 1 correct of 2.',
      'Extreme Weather. 0 correct of 1.',
      // Nothing for a category not in this game; no summary after.
    ])
  })
  it('multiplayer: next turn label and the result per player, in setup order', () => {
    expect(nextTurnLabel('Luis')).toBe("Next: Luis's turn")
    expect(
      multiplayerResultSpeech([
        {
          name: 'Ana',
          score: { correct: 3, answered: 5 },
          pieces: [
            { name: 'Disinformation', area: 'Climate Awareness', correct: 2, total: 2, state: 'complete' },
            { name: 'Extreme Weather', area: 'Adaptation Actions', correct: 0, total: 3, state: 'locked' },
          ],
        },
        {
          name: 'Luis',
          score: { correct: 1, answered: 5 },
          pieces: [{ name: 'Climate Justice', area: 'Inclusive Resilience', correct: 1, total: 2, state: 'in-progress' }],
        },
      ]),
    ).toEqual([
      'Round complete.',
      'Every question is a chance to learn.',
      'Ana. 3 correct of 5 questions.',
      'Disinformation. 2 correct of 2. All correct.',
      'Extreme Weather. 0 correct of 3.',
      'Luis. 1 correct of 5 questions.',
      'Climate Justice. 1 correct of 2.',
    ])
  })
  it('result speech names no state except All correct, and never the Kit', () => {
    const lines = quizResultSpeech({
      score: { correct: 1, answered: 5 },
      pieces: [
        { name: 'Climate Justice', area: 'Inclusive Resilience', correct: 0, total: 2, state: 'locked' },
        { name: 'Extreme Weather', area: 'Adaptation Actions', correct: 1, total: 3, state: 'in-progress' },
      ],
    }).join(' ')
    expect(lines).not.toMatch(/Not started|In progress|Kit/)
    expect(lines).toContain('Extreme Weather. 1 correct of 3.')
  })
})
