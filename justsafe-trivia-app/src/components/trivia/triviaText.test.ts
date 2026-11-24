import { describe, expect, it } from 'vitest'
import {
  celebrationLines,
  celebrationSpeech,
  answerVerdict,
  categoryDetailsText,
  kitPartsText,
  kitPieceLabel,
  nextActionLabel,
  playerKitLabel,
  playerKitText,
  piecesRemainingChunks,
  rolledChooseSpeech,
  pieceProgressText,
  playersResultSpeech,
  questionsShownText,
  rolledHeading,
  rolledSpeech,
  shortPieceProgress,
  triviaResultSpeech,
  triviaRewardLines,
  triviaAvailabilityMessage,
  triviaSummaryLines,
} from '@/components/trivia/triviaText'

describe('die result as text', () => {
  it('shows the category, or "Choose", said once', () => {
    expect(rolledHeading('Climate Justice')).toBe('Climate Justice')
    expect(rolledSpeech('Climate Justice')).toBe('You rolled: Climate Justice.')
    expect(rolledHeading(null)).toBe('Choose')
    expect(rolledSpeech(null)).toBe('You rolled: Choose a category.')
  })
})

describe('the step after an answer', () => {
  it('One device: a correct answer rolls again; a wrong one names the next player', () => {
    expect(nextActionLabel({ multiplayer: true, next: { name: 'Ana', samePlayer: true } })).toBe('Roll again')
    expect(nextActionLabel({ multiplayer: true, next: { name: 'Luis', samePlayer: false } })).toBe("Next: Luis's turn")
  })

  it('with the four pieces, the same player goes on to the final question (one or several players)', () => {
    for (const multiplayer of [false, true]) {
      expect(nextActionLabel({ multiplayer, next: { name: 'Ana', samePlayer: true }, toFinal: true })).toBe('Go to final question')
    }
  })

  it('one player always goes on; nothing when the game ends (the button says See results)', () => {
    expect(nextActionLabel({ multiplayer: false, next: { name: 'Player 1', samePlayer: true } })).toBe('Next turn')
    expect(nextActionLabel({ multiplayer: true, next: undefined })).toBeUndefined()
  })
})

describe('One device result', () => {
  it('celebrates the first Kit, then reads every player in setup order (no ranking)', () => {
    expect(
      playersResultSpeech({
        firstName: 'Luis',
        players: [
          { name: 'Ana', complete: false, parts: 5, totalParts: 8 },
          { name: 'Luis', complete: true, parts: 8, totalParts: 8 },
        ],
        piecesCompleted: 6,
      }),
    ).toEqual([
      'Trivia complete.',
      'Luis was the first to complete the Resilience Kit!',
      "Congratulations everyone! You've learned a lot!",
      'Together you completed 6 Kit pieces.',
      'Ana: 5 of 8 Kit parts.',
      'Luis: Resilience Kit complete.',
    ])
  })
})

describe('Kit piece progress on the choice screen', () => {
  const piece = { categoryId: 'disinformation' as const, partsPerPiece: 2 }
  it('shows the parts, or "Complete"', () => {
    expect(pieceProgressText({ ...piece, parts: 0, state: 'locked' })).toBe('0 of 2 parts')
    expect(pieceProgressText({ ...piece, parts: 1, state: 'in-progress' })).toBe('1 of 2 parts')
    expect(pieceProgressText({ ...piece, parts: 2, state: 'complete' })).toBe('Complete')
  })

  it('Choose reads the roll once, then the pieces remaining as words (complete categories not said)', () => {
    expect(rolledChooseSpeech()).toBe('You rolled: Choose a category.')
    expect(rolledChooseSpeech('Ana')).toBe('Ana rolled: Choose a category.')
    expect(
      piecesRemainingChunks([
        { name: 'Climate Science', piece: { ...piece, parts: 1, state: 'in-progress' } },
        { name: 'Extreme Weather', piece: { ...piece, parts: 2, state: 'complete' } },
        { name: 'Climate Justice', piece: { ...piece, parts: 2, state: 'complete' } },
        { name: 'Disinformation', piece: { ...piece, parts: 0, state: 'locked' } },
      ]),
    ).toEqual(['Pieces remaining:', 'Climate Science: one.', 'Disinformation: two.'])
  })
})

describe('Trivia set-up summary', () => {
  it('names the game, the difficulty and the categories; the detail states the objective', () => {
    expect(triviaSummaryLines({ players: 1, difficulty: 'both', totalCategories: 4, partsPerPiece: 2 })).toEqual({
      main: 'Trivia · Basic + Challenge · All 4 categories',
      detail: 'Complete your Resilience Kit: 2 correct answers in each category',
    })
  })

  it('One device: names the players; each builds their own Kit', () => {
    expect(triviaSummaryLines({ players: 3, difficulty: 'basic', totalCategories: 4, partsPerPiece: 2 })).toEqual({
      main: 'Trivia · 3 players · Basic · All 4 categories',
      detail: 'Each player builds their own Resilience Kit: 2 correct answers in each category',
    })
    expect(playerKitLabel('Ana')).toBe("Ana's Resilience Kit")
    expect(kitPartsText(3, 8)).toBe('3 of 8 Kit parts')
  })

  it('explains a missing category by pointing to the difficulty (the only option)', () => {
    expect(triviaAvailabilityMessage({ ok: true })).toBeNull()
    expect(triviaAvailabilityMessage({ ok: false, reason: 'not-enough-questions' })).toMatch(/another difficulty/)
  })
})

describe('Kit row and reward in the learning state', () => {
  const area = { name: 'Climate Justice', resilienceArea: 'social resilience' }
  const piece = (parts: number) => ({
    categoryId: 'climate-justice' as const,
    parts,
    partsPerPiece: 2,
    state: parts === 0 ? ('locked' as const) : parts === 2 ? ('complete' as const) : ('in-progress' as const),
  })

  it('gives each piece a short visible progress and a full accessible name', () => {
    expect(shortPieceProgress(piece(1))).toBe('1/2')
    expect(kitPieceLabel('Climate Justice', piece(0))).toBe('Climate Justice: 0 of 2 parts')
    expect(kitPieceLabel('Climate Justice', piece(2))).toBe('Climate Justice: Complete')
  })

  it('a new part, a completed piece, the whole Kit, an already complete piece, nothing', () => {
    expect(
      triviaRewardLines({ kind: 'part', piece: piece(1), pieceCompleted: false, kitCompleted: false }, area),
    ).toEqual({
      title: 'Climate Justice part earned!',
      detail: '1 of 2 parts · builds your social resilience.',
      complete: false,
    })
    expect(
      triviaRewardLines({ kind: 'part', piece: piece(2), pieceCompleted: true, kitCompleted: false }, area),
    ).toMatchObject({ title: 'Climate Justice Kit piece complete!', complete: true })
    expect(
      triviaRewardLines({ kind: 'part', piece: piece(2), pieceCompleted: true, kitCompleted: true }, area),
    ).toEqual({ title: 'All four Kit pieces!', detail: 'Climate Justice complete · final question next.', complete: true })
    expect(triviaRewardLines({ kind: 'already-complete', piece: piece(2) }, area)).toMatchObject({
      detail: 'This question still helps you learn.',
      complete: false,
    })
    expect(triviaRewardLines({ kind: 'none' }, area)).toBeUndefined()
  })

  it('the final question: right completes the Kit; missed keeps the four pieces', () => {
    expect(triviaRewardLines({ kind: 'final', correct: true }, area)).toEqual({
      title: 'Final question answered!',
      detail: 'Your Resilience Kit is complete.',
      complete: true,
    })
    expect(triviaRewardLines({ kind: 'final', correct: false }, area)).toEqual({
      title: 'Your four pieces stay in your Kit',
      detail: "Keep going: on your next turn, you'll get another final question.",
      complete: false,
    })
  })

  it('a player with the four pieces but no final question answered right is not "complete"', () => {
    expect(playerKitText({ parts: 8, totalParts: 8 })).toBe('8 of 8 Kit parts · final question not answered')
    expect(playerKitText({ parts: 5, totalParts: 8 })).toBe('5 of 8 Kit parts')
  })
})

describe('Trivia result', () => {
  it('congratulates, summarises and reads each piece (not the closed question details)', () => {
    expect(
      triviaResultSpeech({ questions: 9, pieces: [{ name: 'Climate Science' }, { name: 'Extreme Weather' }] }),
    ).toEqual([
      'Congratulations!',
      'Your Resilience Kit is complete.',
      'You completed all 2 pieces in 9 questions.',
      'Climate Science. Complete.',
      'Extreme Weather. Complete.',
    ])
  })

  it('labels the answers in the question details like the learning state', () => {
    expect(answerVerdict(true)).toBe('Correct')
    expect(answerVerdict(false)).toBe('Not quite')
    expect(categoryDetailsText({ correct: 2, answered: 3 })).toBe('2 correct of 3 questions')
  })

  it('announces how many questions the filter shows', () => {
    expect(questionsShownText(1)).toBe('1 question shown')
    expect(questionsShownText(0)).toBe('0 questions shown')
  })
})

describe('end-of-game celebration', () => {
  it('one player: a congratulation, no name', () => {
    expect(celebrationLines({ pieces: 4 })).toEqual(['Congratulations! All 4 pieces are complete.'])
  })

  it('one device: who completed the Kit first, then the congratulation to them', () => {
    expect(celebrationLines({ firstName: 'Ana', pieces: 4 })).toEqual([
      'Ana completed the Resilience Kit first!',
      'Congratulations, Ana! All 4 pieces are complete.',
    ])
  })

  it('reads that the game is over, who completed the Kit and what to do next', () => {
    expect(celebrationSpeech({ firstName: 'Ana', pieces: 4 })).toEqual([
      'Game complete.',
      'Resilience Kit complete!',
      'Ana completed the Resilience Kit first!',
      'Congratulations, Ana! All 4 pieces are complete.',
      "Choose See results to see how you did, or Back to the explanation to read the last question's explanation again.",
    ])
  })
})
