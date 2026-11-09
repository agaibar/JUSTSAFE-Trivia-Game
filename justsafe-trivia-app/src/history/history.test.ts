import { describe, expect, it, vi } from 'vitest'
import { makeQuestion } from '@/core/testFixtures'
import { EMPTY_STATISTICS, quizRecord, recordSummary, roomRecord, triviaRecord, withGame } from '@/history/gameRecord'
import { onlyIncorrect, reviewOf } from '@/history/gameReview'
import { recordLines } from '@/history/historyText'
import {
  accountProfileKey,
  createLocalProfileStore,
  EMPTY_PROFILE,
  MAX_RECORDED_GAMES,
  parseProfile,
  withRecordedGame,
} from '@/history/localProfile'
import type { GameRecord } from '@/types/gameRecord'
import type { Category, CategoryId } from '@/types/question'
import type { QuizAnswer, QuizSession } from '@/types/quiz'
import type { RoomSnapshot } from '@/types/room'
import type { TriviaAnswer, TriviaSession } from '@/types/trivia'

const ALL: CategoryId[] = ['climate-science', 'extreme-weather', 'climate-justice', 'disinformation']
const categories: Category[] = ALL.map((id) => ({
  id,
  name: `Name of ${id}`,
  resilienceArea: '',
  description: '',
}))
const bank = ALL.flatMap((c) => [makeQuestion(`${c}-1`, c), makeQuestion(`${c}-2`, c)])

const answer = (playerId: string, questionId: string, isCorrect: boolean, timedOut = false): QuizAnswer => ({
  playerId,
  questionId,
  categoryId: questionId.replace(/-\d$/, '') as CategoryId,
  selectedOptionId: timedOut ? null : isCorrect ? 'opt-a' : 'opt-b',
  isCorrect,
  ...(timedOut ? { timedOut: true as const } : {}),
})

const meta = { id: 'game-1', finishedAt: '2026-11-05T10:00:00.000Z' }

function triviaSession(players: { id: string; name: string }[], answers: TriviaAnswer[]): TriviaSession {
  return {
    config: { players, categoryIds: ALL, difficulty: 'basic', partsPerPiece: 2, timePerQuestion: 30 },
    turnIndex: answers.length,
    playerIndex: 0,
    phase: 'completed',
    answers,
  }
}

// María completes her Kit (2 correct in every category, then her final question right),
// with one wrong answer and one time out on the way.
const fourPieces = [
  answer('p1', 'climate-science-1', false),
  answer('p1', 'extreme-weather-1', false, true),
  ...ALL.flatMap((c) => [answer('p1', `${c}-1`, true), answer('p1', `${c}-2`, true)]),
]
const wonBySingle = triviaSession(
  [{ id: 'p1', name: 'María' }],
  [...fourPieces, { ...answer('p1', 'climate-science-1', true), final: true as const }],
)

describe('a finished game as this device records it', () => {
  it('copies every question as played: texts, options, the correct one, the answer', () => {
    const record = triviaRecord(wonBySingle, bank, categories, meta)
    expect(record).toMatchObject({
      version: 1,
      id: 'game-1',
      finishedAt: meta.finishedAt,
      gameType: 'trivia',
      playMode: 'single',
      difficulty: 'basic',
      timePerQuestion: 30,
      partsPerPiece: 2,
      holderId: 'p1',
      players: [{ id: 'p1', name: 'María' }],
    })
    expect(record.categories.map((c) => c.name)).toEqual(ALL.map((c) => `Name of ${c}`))
    expect(record.questions).toHaveLength(11)
    expect(record.finalRule).toBe(true)
    expect(record.questions[10]).toMatchObject({ final: true, isCorrect: true })
    expect(record.questions[0]).toEqual({
      questionId: 'climate-science-1',
      categoryId: 'climate-science',
      difficulty: 'basic',
      prompt: 'Test question climate-science-1',
      options: bank[0].options,
      correctOptionId: 'opt-a',
      playerId: 'p1',
      selectedOptionId: 'opt-b',
      isCorrect: false,
      takeaway: 'Test',
    })
    expect(record.questions[1]).toMatchObject({ selectedOptionId: null, isCorrect: false, timedOut: true })
  })

  it('does not depend on the bank afterwards (a changed bank leaves the record as it was)', () => {
    const record = triviaRecord(wonBySingle, bank, categories, meta)
    bank[0].prompt = 'Changed later'
    expect(record.questions[0].prompt).toBe('Test question climate-science-1')
    bank[0].prompt = 'Test question climate-science-1'
  })

  it('reviews by player, then category (the game’s order, empty categories kept)', () => {
    const session = triviaSession([{ id: 'p1', name: 'María' }], [answer('p1', 'climate-justice-1', true)])
    const [only] = reviewOf(triviaRecord(session, bank, categories, meta))
    expect(only).toMatchObject({ number: 1, isHolder: true, player: { name: 'María' } })
    expect(only.categories.map((c) => [c.id, c.questions.length, c.correct])).toEqual([
      ['climate-science', 0, 0],
      ['extreme-weather', 0, 0],
      ['climate-justice', 1, 1],
      ['disinformation', 0, 0],
    ])
  })

  it('One device: each player’s own questions under their name; the filter keeps the wrong ones', () => {
    const players = [
      { id: 'p1', name: 'María' },
      { id: 'p2', name: 'Juan' },
    ]
    const session = triviaSession(players, [
      answer('p1', 'climate-science-1', true),
      answer('p2', 'climate-science-2', false),
      answer('p2', 'disinformation-1', false, true),
    ])
    const [maria, juan] = reviewOf(triviaRecord(session, bank, categories, meta))
    expect([maria.isHolder, juan.isHolder, juan.number]).toEqual([true, false, 2])
    expect(maria.categories[0].questions.map((q) => q.questionId)).toEqual(['climate-science-1'])
    expect(juan.categories[0].questions.map((q) => q.questionId)).toEqual(['climate-science-2'])
    expect(onlyIncorrect(maria.categories[0].questions)).toEqual([])
    expect(onlyIncorrect(juan.categories[3].questions).map((q) => q.timedOut)).toEqual([true])
  })

  it('derives the result: Kit complete for the winner (the final question answered right)', () => {
    const record = triviaRecord(wonBySingle, bank, categories, meta)
    expect(recordSummary(record)).toEqual({ answered: 11, correct: 9, kitPieces: { completed: 4, total: 4 }, won: true })
    expect(recordLines(record)).toEqual({
      title: 'Trivia',
      date: '5 Nov 2026',
      mode: 'Single Player',
      result: 'Resilience Kit complete · 11 questions · 9 correct',
    })
  })

  it('four pieces without the final question answered right are not a win; older records keep theirs', () => {
    const notYet = triviaRecord(triviaSession([{ id: 'p1', name: 'María' }], fourPieces), bank, categories, meta)
    expect(recordSummary(notYet).won).toBe(false)
    expect(recordLines(notYet).result).toBe('4 of 4 Kit pieces, final question not answered · 10 questions · 8 correct')
    // Recorded before the final question existed: won with the four pieces, as played.
    const { finalRule: _rule, ...older } = notYet
    expect(recordSummary(older).won).toBe(true)
  })

  it('One device: every player’s questions, the result is Player 1’s', () => {
    const players = [
      { id: 'p1', name: 'María' },
      { id: 'p2', name: 'Juan' },
    ]
    const session = triviaSession(players, [
      answer('p1', 'climate-science-1', true),
      answer('p1', 'climate-science-2', false),
      ...ALL.flatMap((c) => [answer('p2', `${c}-1`, true), answer('p2', `${c}-2`, true)]),
    ])
    const record = triviaRecord(session, bank, categories, meta)
    expect(record.playMode).toBe('one_device')
    expect(record.questions.map((q) => q.playerId)).toContain('p2')
    expect(recordSummary(record)).toEqual({ answered: 2, correct: 1, kitPieces: { completed: 0, total: 4 }, won: false })
    expect(recordLines(record).mode).toBe('Multiplayer · One device · 2 players')
    expect(recordLines(record).result).toBe('0 of 4 Kit pieces · 2 questions · 1 correct')
  })

  it('records a Quiz, with no Kit', () => {
    const session: QuizSession = {
      config: {
        players: [{ id: 'p1', name: 'Player 1' }],
        questionsPerPlayer: 5,
        categoryIds: ['extreme-weather'],
        difficulty: 'both',
      },
      questionIdsByPlayer: { p1: ['extreme-weather-1'] },
      turnIndex: 1,
      phase: 'completed',
      answers: [answer('p1', 'extreme-weather-1', true)],
    }
    const record = quizRecord(session, bank, categories, meta)
    expect(record).toMatchObject({ gameType: 'quiz', timePerQuestion: null, categories: [{ id: 'extreme-weather' }] })
    expect(record.partsPerPiece).toBeUndefined()
    expect(recordSummary(record)).toEqual({ answered: 1, correct: 1 })
    expect(recordLines(record).result).toBe('1 question · 1 correct')
  })
})

describe('a game on several devices, as this device records it', () => {
  const room = {
    code: 'ABC123',
    players: [
      { id: 7, label: 'María (A)', role: 'player' },
      { id: 8, label: 'María (B)', role: 'player' },
      { id: 9, label: 'Lucía', role: 'facilitator' },
    ],
    game: {
      players: [
        { id: 7, name: 'María' },
        { id: 8, name: 'María' },
      ],
      category_ids: ALL,
      difficulty: 'basic',
      parts_per_piece: 2,
      time_per_question: 40,
      answers: [
        {
          player_id: 7,
          question_id: 'climate-science-1',
          category_id: 'climate-science',
          selected_option_id: 'opt-a',
          is_correct: true,
          timed_out: false,
        },
        {
          player_id: 8,
          question_id: 'extreme-weather-1',
          category_id: 'extreme-weather',
          selected_option_id: null,
          is_correct: false,
          timed_out: true,
        },
      ],
      asked: [bank[0], bank[2]],
    },
  } as unknown as RoomSnapshot

  it('records every player, this device’s player as the holder, with a room-based id', () => {
    const record = roomRecord(room, 8, categories, meta.finishedAt)!
    expect(record).toMatchObject({
      id: 'room-ABC123',
      playMode: 'multi_device',
      gameType: 'trivia',
      timePerQuestion: 40,
      partsPerPiece: 2,
      holderId: '8',
      players: [
        { id: '7', name: 'María (A)' },
        { id: '8', name: 'María (B)' },
      ],
    })
    expect(record.questions.map((q) => [q.playerId, q.prompt, q.timedOut])).toEqual([
      ['7', 'Test question climate-science-1', undefined],
      ['8', 'Test question extreme-weather-1', true],
    ])
    expect(recordSummary(record)).toMatchObject({ answered: 1, correct: 0 })
    expect(recordLines(record).mode).toBe('Multiplayer · Multiple devices')
  })

  it("records the facilitator's session for review, never as a game they played", () => {
    const record = roomRecord(room, 9, categories, meta.finishedAt)!
    expect(record).toMatchObject({ id: 'room-ABC123', holderId: null, playMode: 'multi_device' })
    // Every player's answers, to review each group after the session.
    expect(record.players.map((p) => p.name)).toEqual(['María (A)', 'María (B)'])
    expect(record.questions).toHaveLength(2)
    expect(reviewOf(record).map((p) => [p.player.name, p.isHolder])).toEqual([
      ['María (A)', false],
      ['María (B)', false],
    ])
    // Not in the facilitator's statistics: no game played, no answers.
    expect(withGame(EMPTY_STATISTICS, record)).toEqual(EMPTY_STATISTICS)
    expect(recordLines(record).result).toBe('Session you facilitated · 2 players')
    // Kept and read back like any game.
    const data = new Map<string, string>()
    const store = createLocalProfileStore({
      getItem: (k: string) => data.get(k) ?? null,
      setItem: (k: string, v: string) => void data.set(k, v),
      removeItem: (k: string) => void data.delete(k),
    })
    store.recordGame(record)
    expect(store.getSnapshot().games[0].holderId).toBeNull()
    expect(store.getSnapshot().statistics).toEqual(EMPTY_STATISTICS)
    const reloaded = createLocalProfileStore({ getItem: (k) => data.get(k) ?? null, setItem: () => {}, removeItem: () => {} })
    expect(reloaded.getSnapshot().games[0].holderId).toBeNull()
  })

  it('records nothing on a device that neither played nor facilitated', () => {
    expect(roomRecord(room, 10, categories, meta.finishedAt)).toBeNull()
  })
})

const recordWithId = (id: string): GameRecord => ({ ...triviaRecord(wonBySingle, bank, categories, meta), id })

describe('the profile of this device', () => {
  it('keeps the last 10 games, newest first, each once, and adds up the totals', () => {
    const ids = Array.from({ length: MAX_RECORDED_GAMES + 2 }, (_, i) => `g${i}`)
    let profile = EMPTY_PROFILE
    for (const id of ids) profile = withRecordedGame(profile, recordWithId(id))
    profile = withRecordedGame(profile, recordWithId(ids.at(-1)!))
    expect(MAX_RECORDED_GAMES).toBe(10)
    expect(profile.games.map((g) => g.id)).toEqual(ids.slice(2).reverse())
    // Totals count every game, not only the ones kept.
    expect(profile.statistics.trivia).toEqual({
      gamesPlayed: 12,
      gamesWon: 12,
      questionsAnswered: 132,
      correctAnswers: 108,
      // The same games broken down: by mode, and the holder's questions per category.
      gamesByMode: { single: 12, oneDevice: 0, multiDevice: 0 },
      answeredByCategory: { 'climate-science': 48, 'extreme-weather': 36, 'climate-justice': 24, disinformation: 24 },
      correctByCategory: { 'climate-science': 36, 'extreme-weather': 24, 'climate-justice': 24, disinformation: 24 },
    })
    expect(profile.statistics.quiz).toEqual(EMPTY_STATISTICS.quiz)
  })

  it('statistics stored before the breakdowns keep their totals; new games are broken down from then on', () => {
    const data = new Map<string, string>()
    const older = { trivia: { gamesPlayed: 5, gamesWon: 2, questionsAnswered: 40, correctAnswers: 30 }, quiz: EMPTY_STATISTICS.quiz }
    data.set('justsafe.profile', JSON.stringify({ version: 1, nickname: '', statistics: older, games: [] }))
    const storage = {
      getItem: (k: string) => data.get(k) ?? null,
      setItem: (k: string, v: string) => void data.set(k, v),
      removeItem: (k: string) => void data.delete(k),
    }
    const store = createLocalProfileStore(storage)
    expect(store.getSnapshot().statistics.trivia).toMatchObject({ gamesPlayed: 5, questionsAnswered: 40 })
    expect(store.getSnapshot().statistics.trivia.gamesByMode).toBeUndefined()
    store.recordGame(recordWithId('new'))
    expect(store.getSnapshot().statistics.trivia).toMatchObject({
      gamesPlayed: 6,
      questionsAnswered: 51,
      gamesByMode: { single: 1, oneDevice: 0, multiDevice: 0 },
    })
  })

  it('survives a reload (stored and read back) and clears games but not the nickname', () => {
    const data = new Map<string, string>()
    const storage = {
      getItem: (k: string) => data.get(k) ?? null,
      setItem: (k: string, v: string) => void data.set(k, v),
      removeItem: (k: string) => void data.delete(k),
    }
    const store = createLocalProfileStore(storage)
    const listener = vi.fn()
    store.subscribe(listener)
    store.setNickname('  Ana  ')
    store.recordGame(recordWithId('a'))
    expect(listener).toHaveBeenCalledTimes(2)

    const reloaded = createLocalProfileStore(storage).getSnapshot()
    expect(reloaded.nickname).toBe('Ana')
    expect(reloaded.games.map((g) => g.id)).toEqual(['a'])
    expect(reloaded.statistics.trivia.gamesPlayed).toBe(1)

    store.clearGames()
    expect(createLocalProfileStore(storage).getSnapshot()).toEqual({ ...EMPTY_PROFILE, nickname: 'Ana' })
  })

  it('reads damaged or unknown data safely: a bad game is dropped, the rest kept', () => {
    expect(parseProfile(null)).toEqual(EMPTY_PROFILE)
    expect(parseProfile('not json')).toEqual(EMPTY_PROFILE)
    expect(parseProfile(JSON.stringify({ version: 99, nickname: 'Ana' }))).toEqual(EMPTY_PROFILE)
    const good = recordWithId('good')
    const parsed = parseProfile(
      JSON.stringify({
        version: 1,
        nickname: 'Ana',
        statistics: { trivia: { gamesPlayed: -1 } },
        games: [good, { ...good, id: 'bad', questions: [{ prompt: 3 }] }, { version: 2 }],
      }),
    )
    expect(parsed.nickname).toBe('Ana')
    expect(parsed.statistics).toEqual(EMPTY_STATISTICS)
    expect(parsed.games.map((g) => g.id)).toEqual(['good'])
  })

  it('works when storage is blocked: kept for the visit only', () => {
    const blocked = {
      getItem: () => {
        throw new Error('blocked')
      },
      setItem: () => {
        throw new Error('blocked')
      },
      removeItem: () => {},
    }
    const store = createLocalProfileStore(blocked)
    store.recordGame(recordWithId('a'))
    expect(store.getSnapshot().games).toHaveLength(1)
  })
})

describe('guest and account profiles on the same browser', () => {
  const memory = () => {
    const data = new Map<string, string>()
    return {
      data,
      storage: {
        getItem: (k: string) => data.get(k) ?? null,
        setItem: (k: string, v: string) => void data.set(k, v),
        removeItem: (k: string) => void data.delete(k),
      },
    }
  }
  const adri = accountProfileKey('Adri@Example.org')
  const ids = (store: ReturnType<typeof createLocalProfileStore>) => store.getSnapshot().games.map((g) => g.id)

  it('keeps the guest’s games apart from an account’s, each with its own nickname', () => {
    const { storage } = memory()
    const store = createLocalProfileStore(storage)
    store.setNickname('Rixitos')
    store.recordGame(recordWithId('guest-game'))
    store.setOwner(adri)
    // Signing in does not show the guest's games (nor copy them).
    expect(store.getSnapshot()).toEqual(EMPTY_PROFILE)
    store.recordGame(recordWithId('adri-game'))
    expect(ids(store)).toEqual(['adri-game'])
    // Signing out brings the guest's profile back, without the account's games.
    store.setOwner(null)
    expect(store.getSnapshot().nickname).toBe('Rixitos')
    expect(ids(store)).toEqual(['guest-game'])
    // Signing in again restores that account's games.
    store.setOwner(adri)
    expect(ids(store)).toEqual(['adri-game'])
  })

  it('survives closing the browser: each profile is read back from its own entry', () => {
    const { storage, data } = memory()
    const first = createLocalProfileStore(storage)
    first.recordGame(recordWithId('guest-game'))
    first.setOwner(adri)
    first.recordGame(recordWithId('adri-game'))
    const reopened = createLocalProfileStore(storage)
    expect(ids(reopened)).toEqual(['guest-game'])
    reopened.setOwner(adri)
    expect(ids(reopened)).toEqual(['adri-game'])
    // Two entries, and the email itself is not written into the keys.
    expect([...data.keys()].sort()).toEqual(['justsafe.profile', `justsafe.profile.account.${adri}`])
    expect([...data.keys()].join()).not.toContain('example')
  })

  it('gives each account its own entry (the same account whatever the email’s case)', () => {
    expect(accountProfileKey('adri@example.org')).toBe(adri)
    expect(accountProfileKey('other@example.org')).not.toBe(adri)
  })
})

