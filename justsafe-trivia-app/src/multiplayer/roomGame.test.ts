import { describe, expect, it } from 'vitest'
import { timeAnnouncement, timeLeftText, TIME_UP_TEXT } from '@/components/game/timeText'
import { nextActionLabel } from '@/components/trivia/triviaText'
import { getNextPlayer } from '@/core/trivia/triviaEngine'
import { BACK_FROM_AWAY_TEXT, eventAnnouncement, refusalText } from '@/multiplayer/lobbyText'
import { clockOffset, secondsLeft, triviaViewFrom } from '@/multiplayer/roomGame'
import { applyEvent, gameInProgress, initialRoomState } from '@/multiplayer/roomState'
import type { Question } from '@/types/question'
import type { OpenQuestion, RoomEvent, RoomGame, RoomPlayer, RoomSnapshot, RoomTriviaGame } from '@/types/room'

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

function game(extra: Partial<RoomTriviaGame> = {}): RoomTriviaGame {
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
        // Their colours by the order they entered the room (the host first): as One device's.
        players: [
          { id: '1', name: 'Host', color: 'blue' },
          { id: '2', name: 'Ana', color: 'green' },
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

  it("the learning state's automatic continue: the server's time, seen on every device", () => {
    const answered = {
      player_id: 1,
      question_id: 'cs1',
      category_id: 'climate-science' as const,
      selected_option_id: 'b',
      is_correct: false,
      timed_out: false,
    }
    const feedback = game({
      phase: 'feedback',
      question: QUESTION,
      asked: [QUESTION],
      answers: [answered],
      deadline_at: null,
      continue_at: '2026-10-28T12:00:46.000Z',
    })
    expect(triviaViewFrom(room(feedback), 1, false)?.continueAt).toBe('2026-10-28T12:00:46.000Z')
    expect(triviaViewFrom(room(feedback), 2, false)?.continueAt).toBe('2026-10-28T12:00:46.000Z')
    // Held by the active player, or outside the learning state: none.
    expect(triviaViewFrom(room({ ...feedback, continue_at: null }), 1, false)?.continueAt).toBeNull()
    expect(triviaViewFrom(room(game()), 1, false)?.continueAt).toBeNull()
    const held: RoomEvent = {
      type: 'event',
      name: 'AUTO_CONTINUE_HELD',
      version: 6,
      server_time: '',
      actor: 1,
      payload: { participant_id: 1 },
      state: room({ ...feedback, continue_at: null }),
    }
    expect(eventAnnouncement(held, room(feedback), 2)).toBe('Host stays on this screen. The game waits for them to continue.')
    // Their own device says nothing: it shows the change.
    expect(eventAnnouncement(held, room(feedback), 1)).toBeNull()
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
    expect(view?.session.answers[0]).toMatchObject({ selectedOptionId: null, isCorrect: false, timedOut: true })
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

  it('the final die and the final answer keep their mark (the four Kit pieces)', () => {
    const rolled = triviaViewFrom(
      room(game({ phase: 'rolled', roll: { kind: 'category', categoryId: 'climate-science' }, final: true })),
      2,
      false,
    )
    expect(rolled?.session.turn).toMatchObject({ roll: { kind: 'category', categoryId: 'climate-science' }, final: true })
    const answered = triviaViewFrom(
      room(
        game({
          phase: 'feedback',
          question: QUESTION,
          asked: [QUESTION],
          answers: [{ ...TIMED_OUT, final: true }],
          deadline_at: null,
        }),
      ),
      2,
      false,
    )
    expect(answered?.session.answers[0].final).toBe(true)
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

// C3 forced-disconnection polish: the next player named in the learning state, and the
// return of a player who was away too long.
describe('after a forced disconnection', () => {
  const three = (extra: Partial<RoomPlayer>[] = []) =>
    [player(1, 'Host'), player(2, 'Ana'), player(3, 'Luis')].map((p, i) => ({ ...p, ...extra[i] }))
  const wrong = { ...TIMED_OUT, selected_option_id: 'b', timed_out: false }
  const learning = (next: number | null) =>
    game({
      phase: 'feedback',
      players: [
        { id: 1, name: 'Host' },
        { id: 2, name: 'Ana' },
        { id: 3, name: 'Luis' },
      ],
      question: QUESTION,
      asked: [QUESTION],
      answers: [wrong],
      deadline_at: null,
      next_player_id: next,
    })

  it('"Next: X\'s turn" names the player the server will give the turn to, never one away too long', () => {
    // Ana is away too long: the turn rule alone would name her; the server names Luis.
    const snapshot = room(learning(3), { players: three([{}, { presence: 'inactive' }]) })
    const view = triviaViewFrom(snapshot, 1, false)
    expect(getNextPlayer(view!.session)?.name).toBe('Ana')
    expect(view?.nextPlayerId).toBe('3')
    const next = view!.session.config.players.find((p) => p.id === view!.nextPlayerId)
    expect(nextActionLabel({ multiplayer: true, next: next && { name: next.name, samePlayer: false } })).toBe(
      "Next: Luis's turn",
    )
  })

  it('no next player outside the learning state or after the winning answer', () => {
    expect(triviaViewFrom(room(game()), 1, false)?.nextPlayerId).toBeNull()
    expect(triviaViewFrom(room(learning(null)), 1, false)?.nextPlayerId).toBeNull()
  })

  const reconnected = (you: number, payload: RoomEvent['payload'], g: RoomGame = game(), version = 6): RoomEvent => ({
    type: 'event',
    name: 'PLAYER_RECONNECTED',
    version,
    server_time: '2026-10-28T12:00:00.000Z',
    actor: you,
    payload,
    state: room(g, { version }),
  })

  it('a player back after being away too long is told, on their own device only', () => {
    const back = applyEvent(initialRoomState(2), reconnected(2, { participant_id: 2, was_inactive: true }))
    expect(back.backFromAway).toBe(true)
    expect(back.announcement).toBe(BACK_FROM_AWAY_TEXT)
    // Another player's return, or a return within the 30 s: nothing to say to this device.
    expect(applyEvent(initialRoomState(1), reconnected(2, { participant_id: 2, was_inactive: true })).backFromAway).toBe(false)
    expect(applyEvent(initialRoomState(2), reconnected(2, { participant_id: 2 })).backFromAway).toBe(false)
    expect(eventAnnouncement(reconnected(2, { participant_id: 2 }), null, 2)).toBeNull()
    expect(eventAnnouncement(reconnected(2, { participant_id: 2, was_inactive: true }), null, 1)).toBe('Ana is back.')
  })

  it('the message stays until the turn comes back to them, or the game ends', () => {
    let state = applyEvent(initialRoomState(2), reconnected(2, { participant_id: 2, was_inactive: true }))
    const next = (g: RoomGame, version: number, extra: Partial<RoomSnapshot> = {}): RoomEvent => ({
      ...reconnected(1, { participant_id: 1 }, g, version),
      name: 'DICE_ROLLED',
      state: room(g, { version, ...extra }),
    })
    state = applyEvent(state, next(game({ phase: 'rolled' }), 7))
    expect(state.backFromAway).toBe(true)
    state = applyEvent(state, next(game({ phase: 'roll', active_player_id: 2, player_index: 1 }), 8))
    expect(state.backFromAway).toBe(false)
    // A later change never brings it back by itself.
    state = applyEvent(state, next(game({ phase: 'roll' }), 9))
    expect(state.backFromAway).toBe(false)
    const ended = applyEvent(
      applyEvent(initialRoomState(2), reconnected(2, { participant_id: 2, was_inactive: true })),
      next(game({ phase: 'completed', winner_id: 1 }), 7, { status: 'finished' }),
    )
    expect(ended.backFromAway).toBe(false)
  })

  it('after a reload the snapshot comes first, then the return: still told', () => {
    let state = initialRoomState(2)
    state = applyEvent(state, { ...reconnected(2, { you: 2 }), name: 'STATE_SNAPSHOT' })
    state = applyEvent(state, reconnected(2, { participant_id: 2, was_inactive: true }))
    expect(state.backFromAway).toBe(true)
  })

  it('the event lost (a replaced socket, a reload): the snapshot still says so, heard once', () => {
    const snapshot = (version: number, g: RoomGame = game()): RoomEvent => ({
      ...reconnected(2, { you: 2 }, g, version),
      name: 'STATE_SNAPSHOT',
      state: room(g, { version, players: [player(1, 'Host'), player(2, 'Ana', { back_from_away: true })] }),
    })
    let state = applyEvent(initialRoomState(2), snapshot(6))
    expect(state.backFromAway).toBe(true)
    expect(state.announcement).toBe(BACK_FROM_AWAY_TEXT)
    state = applyEvent({ ...state, announcement: 'Host rolled.' }, snapshot(7))
    expect(state.backFromAway).toBe(true)
    expect(state.announcement).toBe('Host rolled.')
    // Their turn: no longer shown, even before the server clears it (at their first command).
    state = applyEvent(state, snapshot(8, game({ phase: 'roll', active_player_id: 2, player_index: 1 })))
    expect(state.backFromAway).toBe(false)
    // Another player's flag says nothing to this device.
    expect(applyEvent(initialRoomState(1), { ...snapshot(6), payload: { you: 1 } }).backFromAway).toBe(false)
  })
})

describe("players who cannot act, and the active player's choice", () => {
  const three = (extra: Partial<RoomPlayer>[] = []) =>
    [player(1, 'Host'), player(2, 'Ana'), player(3, 'Luis')].map((p, i) => ({ ...p, ...extra[i] }))
  const threeGame = (extra: Partial<RoomTriviaGame> = {}) =>
    game({
      players: [
        { id: 1, name: 'Host' },
        { id: 2, name: 'Ana' },
        { id: 3, name: 'Luis' },
      ],
      ...extra,
    })

  it('marks each player who cannot act now, and only them', () => {
    const everyone = triviaViewFrom(room(threeGame(), { players: three() }), 1, false)
    expect(everyone?.away).toEqual({})
    const lost = triviaViewFrom(room(threeGame(), { players: three([{}, { presence: 'disconnected' }]) }), 1, false)
    expect(lost?.away).toEqual({ '2': 'disconnected' })
    const inactive = triviaViewFrom(room(threeGame(), { players: three([{}, {}, { presence: 'inactive' }]) }), 1, false)
    expect(inactive?.away).toEqual({ '3': 'inactive' })
  })

  it('a player no longer in the room has left it (still in the turn order)', () => {
    const view = triviaViewFrom(room(threeGame(), { players: [player(1, 'Host'), player(3, 'Luis')] }), 1, false)
    expect(view?.away).toEqual({ '2': 'left' })
    expect(view?.session.config.players.map((p) => p.name)).toEqual(['Host', 'Ana', 'Luis'])
  })

  it('back again: the normal state returns', () => {
    const away = room(threeGame(), { players: three([{}, { presence: 'inactive' }]) })
    const back: RoomEvent = {
      type: 'event',
      name: 'PLAYER_RECONNECTED',
      version: 7,
      server_time: '2026-10-28T12:00:00.000Z',
      actor: null,
      payload: { participant_id: 2, was_inactive: true },
      state: room(threeGame(), { players: three() }),
    }
    expect(triviaViewFrom(away, 1, false)?.away).toEqual({ '2': 'inactive' })
    const state = applyEvent(applyEvent(initialRoomState(1), { ...back, state: away, version: 6 }), back)
    expect(triviaViewFrom(state.room!, 1, false)?.away).toEqual({})
  })

  it('the choice before Confirm is seen on every device while the question is open', () => {
    const chosen = room(game({ selected_option_id: 'c' }))
    expect(triviaViewFrom(chosen, 2, false)?.selectedOptionId).toBe('c')
    expect(triviaViewFrom(chosen, 1, false)?.selectedOptionId).toBe('c')
    // Nothing chosen yet (or an older server without the field): nothing shown.
    expect(triviaViewFrom(room(game({ selected_option_id: null })), 2, false)?.selectedOptionId).toBeNull()
    expect(triviaViewFrom(room(game()), 2, false)?.selectedOptionId).toBeNull()
  })

  it('a choice is never an answer: the session has none until the server judges one', () => {
    const view = triviaViewFrom(room(game({ selected_option_id: 'a' })), 2, false)
    expect(view?.session.phase).toBe('question')
    expect(view?.session.answers).toEqual([])
    expect(view?.canAct).toBe(false)
  })

  it('once answered, the answer is the confirmed option and no choice is shown', () => {
    const answered = game({
      phase: 'feedback',
      question: QUESTION,
      asked: [QUESTION],
      deadline_at: null,
      selected_option_id: 'a',
      answers: [{ ...TIMED_OUT, selected_option_id: 'b', timed_out: false }],
    })
    const view = triviaViewFrom(room(answered), 2, false)
    expect(view?.selectedOptionId).toBeNull()
    expect(view?.session.answers.at(-1)?.selectedOptionId).toBe('b')
  })

  const choosing = (extra: Partial<RoomTriviaGame> = {}) =>
    game({ phase: 'choose', roll: { kind: 'choose' }, category_id: null, question: null, deadline_at: null, ...extra })

  it('the category before Confirm is seen on every device while choosing, and only then', () => {
    const chosen = room(choosing({ selected_category_id: 'extreme-weather' }))
    expect(triviaViewFrom(chosen, 2, false)?.selectedCategoryId).toBe('extreme-weather')
    expect(triviaViewFrom(chosen, 1, false)?.selectedCategoryId).toBe('extreme-weather')
    // Not the choice: still choosing, no category in the turn.
    expect(triviaViewFrom(chosen, 2, false)?.session.phase).toBe('choose')
    expect(triviaViewFrom(chosen, 2, false)?.session.turn?.categoryId).toBeUndefined()
    expect(triviaViewFrom(room(choosing()), 2, false)?.selectedCategoryId).toBeNull()
    expect(triviaViewFrom(room(game({ selected_category_id: 'extreme-weather' })), 2, false)?.selectedCategoryId).toBeNull()
  })

  it('a change of category is not announced (the screen shows it)', () => {
    const event: RoomEvent = {
      type: 'event',
      name: 'CATEGORY_SELECTION_CHANGED',
      version: 6,
      server_time: '2026-10-28T12:00:00.000Z',
      actor: 1,
      payload: { participant_id: 1 },
      state: room(choosing({ selected_category_id: 'climate-science' })),
    }
    expect(eventAnnouncement(event, room(choosing()), 2)).toBeNull()
  })

  it('a change of choice is not announced (the screen shows it)', () => {
    const event: RoomEvent = {
      type: 'event',
      name: 'OPTION_SELECTED',
      version: 6,
      server_time: '2026-10-28T12:00:00.000Z',
      actor: 1,
      payload: { participant_id: 1 },
      state: room(game({ selected_option_id: 'b' })),
    }
    expect(eventAnnouncement(event, room(game()), 2)).toBeNull()
    const state = applyEvent({ ...initialRoomState(2), announcement: 'Your turn.' }, event)
    expect(state.announcement).toBe('Your turn.')
    expect(state.room?.game?.selected_option_id).toBe('b')
  })
})

describe('the header during a game on several devices', () => {
  const at = (snapshot: RoomSnapshot, extra: Partial<ReturnType<typeof initialRoomState>> = {}) => ({
    ...initialRoomState(1),
    room: snapshot,
    ...extra,
  })

  it('a game being played has the Menu (with Leave the game), not the account', () => {
    expect(gameInProgress(at(room(game())))).toBe(true)
    expect(gameInProgress(at(room(game({ phase: 'feedback' }))))).toBe(true)
  })

  it('the lobby, the results and a room this device is out of do not', () => {
    expect(gameInProgress(initialRoomState(1))).toBe(false)
    expect(gameInProgress(at(room(null, { status: 'lobby' })))).toBe(false)
    expect(gameInProgress(at(room(game({ phase: 'completed' }), { status: 'finished' })))).toBe(false)
    expect(gameInProgress(at(room(game()), { ended: 'left' }))).toBe(false)
    expect(gameInProgress(at(room(game(), { status: 'closed' })))).toBe(false)
  })
})
