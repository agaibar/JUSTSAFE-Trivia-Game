import { describe, expect, it } from 'vitest'
import { eventAnnouncement, refusalText } from '@/multiplayer/lobbyText'
import {
  clockOffset,
  secondsLeft,
  timeAnnouncement,
  timeLeftText,
  TIME_UP_TEXT,
  triviaViewFrom,
} from '@/multiplayer/roomGame'
import { applyEvent, initialRoomState } from '@/multiplayer/roomState'
import type { Question } from '@/types/question'
import type { OpenQuestion, RoomEvent, RoomGame, RoomPlayer, RoomSnapshot } from '@/types/room'

const QUESTION: Question = {
  id: 'cs1',
  categoryId: 'climate-science',
  difficulty: 'basic',
  prompt: 'Why is it warming?',
  options: [
    { id: 'a', text: 'Fossil fuels' },
    { id: 'b', text: 'The Sun' },
    { id: 'c', text: 'Volcanoes' },
    { id: 'd', text: 'Seasons' },
  ],
  correctOptionId: 'a',
  feedback: { explanation: 'Because.', takeaway: 'Remember.', resilienceConnection: 'It helps.' },
  validationStatus: 'mock',
}

const OPEN: OpenQuestion = {
  id: QUESTION.id,
  categoryId: QUESTION.categoryId,
  difficulty: QUESTION.difficulty,
  prompt: QUESTION.prompt,
  options: QUESTION.options,
  validationStatus: QUESTION.validationStatus,
}

function player(id: number, label: string, extra: Partial<RoomPlayer> = {}): RoomPlayer {
  return {
    id,
    name: label,
    label,
    is_host: id === 1,
    role: 'player',
    presence: 'connected',
    seat: id,
    has_account: false,
    ...extra,
  }
}

function game(extra: Partial<RoomGame> = {}): RoomGame {
  return {
    phase: 'question',
    turn_index: 0,
    player_index: 0,
    players: [
      { id: 1, name: 'Host' },
      { id: 2, name: 'Ana' },
    ],
    active_player_id: 1,
    category_ids: ['climate-science', 'extreme-weather'],
    difficulty: 'basic',
    parts_per_piece: 2,
    time_per_question: 30,
    roll: { kind: 'category', categoryId: 'climate-science' },
    category_id: 'climate-science',
    deadline_at: '2026-10-28T12:00:30.000Z',
    winner_id: null,
    answers: [],
    question: OPEN,
    asked: [],
    ...extra,
  }
}

function room(g: RoomGame | null, extra: Partial<RoomSnapshot> = {}): RoomSnapshot {
  return {
    code: 'K7M4RX',
    status: 'playing',
    close_reason: null,
    version: 5,
    game_type: 'trivia',
    config: {
      game_type: 'trivia',
      seats: 2,
      difficulty: 'basic',
      time_per_question: 30,
      next_question: 'manual',
      facilitated: false,
      parts_per_piece: 2,
    },
    seats: 2,
    player_count: 2,
    ready: false,
    join_url: 'http://frontend.test/#join/K7M4RX',
    players: [player(1, 'Host'), player(2, 'Ana')],
    game: g,
    ...extra,
  }
}

const TIMED_OUT = {
  player_id: 1,
  question_id: 'cs1',
  category_id: 'climate-science' as const,
  selected_option_id: null,
  is_correct: false,
  timed_out: true,
}

describe('the server game as Trivia screens see it', () => {
  it('turns the snapshot into a session for the shared Trivia screens', () => {
    const view = triviaViewFrom(room(game()), 1, false)
    expect(view?.session).toEqual({
      config: {
        players: [
          { id: '1', name: 'Host' },
          { id: '2', name: 'Ana' },
        ],
        categoryIds: ['climate-science', 'extreme-weather'],
        difficulty: 'basic',
        partsPerPiece: 2,
      },
      turnIndex: 0,
      playerIndex: 0,
      phase: 'question',
      turn: { roll: { kind: 'category', categoryId: 'climate-science' }, categoryId: 'climate-science', questionId: 'cs1' },
      answers: [],
    })
    expect(view?.deadlineAt).toBe('2026-10-28T12:00:30.000Z')
  })

  it('names players by their room label (equal names told apart)', () => {
    const snapshot = room(game(), { players: [player(1, 'María (A)'), player(2, 'María (B)')] })
    expect(triviaViewFrom(snapshot, 1, false)?.session.config.players.map((p) => p.name)).toEqual([
      'María (A)',
      'María (B)',
    ])
  })

  it('the open question carries no correct answer and no learning content', () => {
    const [question] = triviaViewFrom(room(game()), 1, false)?.bank ?? []
    expect(question.correctOptionId).toBe('')
    expect(question.feedback.takeaway).toBe('')
    expect(question.prompt).toBe(QUESTION.prompt)
  })

  it('only the active player, connected, may act', () => {
    expect(triviaViewFrom(room(game()), 1, false)?.canAct).toBe(true)
    expect(triviaViewFrom(room(game()), 2, false)?.canAct).toBe(false)
    const away = room(game(), { players: [player(1, 'Host', { presence: 'disconnected' }), player(2, 'Ana')] })
    expect(triviaViewFrom(away, 1, false)?.canAct).toBe(false)
  })

  it('a timed-out answer is wrong, with no option selected', () => {
    const view = triviaViewFrom(
      room(game({ phase: 'feedback', question: QUESTION, asked: [QUESTION], answers: [TIMED_OUT], deadline_at: null })),
      2,
      false,
    )
    expect(view?.timedOut).toBe(true)
    expect(view?.session.answers[0]).toMatchObject({ selectedOptionId: '', isCorrect: false })
    expect(view?.bank).toEqual([QUESTION])
  })

  it('a won game shows the winning answer first, then this device goes to the results', () => {
    const won = room(
      game({ phase: 'completed', winner_id: 1, question: QUESTION, asked: [QUESTION], deadline_at: null }),
      { status: 'finished' },
    )
    expect(triviaViewFrom(won, 2, false)?.session.phase).toBe('feedback')
    expect(triviaViewFrom(won, 2, false)?.over).toBe(true)
    expect(triviaViewFrom(won, 2, true)?.session.phase).toBe('completed')
    // Everyone may go on to the results; nobody plays any more.
    expect(triviaViewFrom(won, 1, false)?.canAct).toBe(false)
  })

  it('a game with nobody left goes straight to the results', () => {
    const over = room(game({ phase: 'completed', winner_id: null }), { status: 'finished' })
    expect(triviaViewFrom(over, 2, false)?.session.phase).toBe('completed')
  })

  it('no game in the snapshot: nothing to show', () => {
    expect(triviaViewFrom(room(null), 1, false)).toBeNull()
  })
})

describe('the time to answer', () => {
  it('follows the server clock even when this device clock is wrong', () => {
    // This device is 5 minutes behind the server.
    const local = Date.parse('2026-10-28T11:55:00.000Z')
    const offset = clockOffset('2026-10-28T12:00:00.000Z', local)
    expect(offset).toBe(5 * 60 * 1000)
    expect(secondsLeft('2026-10-28T12:00:30.000Z', local, offset)).toBe(30)
    expect(secondsLeft('2026-10-28T12:00:30.000Z', local + 29_500, offset)).toBe(1)
    expect(secondsLeft('2026-10-28T12:00:30.000Z', local + 31_000, offset)).toBe(0)
    expect(secondsLeft(null, local, offset)).toBeNull()
  })

  it('says the time left in words, and is heard only at 30, 10 and 5 seconds', () => {
    expect(timeLeftText(25)).toBe('25 seconds left')
    expect(timeLeftText(1)).toBe('1 second left')
    expect(timeLeftText(0)).toBe(TIME_UP_TEXT)
    expect([30, 29, 10, 6, 5, 4].map(timeAnnouncement)).toEqual([
      '30 seconds left',
      '',
      '10 seconds left',
      '',
      '5 seconds left',
      '',
    ])
    expect(timeAnnouncement(null)).toBe('')
  })

  it('every event updates the clock offset', () => {
    const event: RoomEvent = {
      type: 'event',
      name: 'QUESTION_STARTED',
      version: 6,
      server_time: '2026-10-28T12:00:02.000Z',
      actor: 1,
      payload: { participant_id: 1 },
      state: room(game()),
    }
    const state = applyEvent(initialRoomState(2), event, Date.parse('2026-10-28T12:00:00.000Z'))
    expect(state.clockOffset).toBe(2000)
  })
})

describe('game announcements', () => {
  const event = (name: RoomEvent['name'], payload: RoomEvent['payload']): RoomEvent => ({
    type: 'event',
    name,
    version: 6,
    server_time: '2026-10-28T12:00:00.000Z',
    actor: null,
    payload,
    state: room(game()),
  })

  it('says whose turn it is, from each device', () => {
    const turn = event('TURN_CHANGED', { participant_id: 2, reason: 'answer' })
    expect(eventAnnouncement(turn, null, 2)).toBe('Your turn.')
    expect(eventAnnouncement(turn, null, 1)).toBe("Ana's turn.")
    const skipped = event('TURN_CHANGED', { participant_id: 2, reason: 'inactive' })
    expect(eventAnnouncement(skipped, null, 1)).toBe("The turn passes. Ana's turn.")
  })

  it('says when time runs out and when a player is away too long', () => {
    expect(eventAnnouncement(event('QUESTION_TIMED_OUT', { participant_id: 1 }), null, 1)).toBe(
      'Time is up. You ran out of time.',
    )
    expect(eventAnnouncement(event('QUESTION_TIMED_OUT', { participant_id: 1 }), null, 2)).toBe(
      'Time is up. Host ran out of time.',
    )
    expect(eventAnnouncement(event('PLAYER_INACTIVE', { participant_id: 2 }), null, 1)).toMatch(/^Ana has been away/)
    expect(eventAnnouncement(event('GAME_FINISHED', { winner_id: null }), null, 1)).toMatch(/nobody else is left/)
  })

  it('the screens say the die and the answers themselves', () => {
    expect(eventAnnouncement(event('DICE_ROLLED', { participant_id: 1 }), null, 2)).toBeNull()
    expect(eventAnnouncement(event('ANSWER_REVEALED', { participant_id: 1 }), null, 2)).toBeNull()
  })

  it('explains the game refusals in plain words', () => {
    expect(refusalText('not_your_turn')).toBe('It is not your turn.')
    expect(refusalText('time_up')).toBe('Time ran out before your answer arrived.')
  })
})
