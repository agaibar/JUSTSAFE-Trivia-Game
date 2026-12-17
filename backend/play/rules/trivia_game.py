"""
The Trivia game on the server (Multiplayer, C2): the session and its transitions, a mirror
of the TypeScript engine (src/core/trivia/triviaEngine.ts, questionDraw.ts). Pure: content
and randomness are passed in (`random` is a function returning a number in [0, 1)).

The session has the same camelCase shape as the TypeScript `TriviaSession`, so the shared
scenarios compare them directly. Server-only additions: an answer's `timedOut` (and its
`selectedOptionId` null), `skippedIds` (questions shown to a player who was then skipped)
and `winnerId` once the game is over.

With the four Kit pieces a player's turns roll the final die (categories only; the turn and
its answer carry `final: true`); answering that final question right wins.
"""

from math import floor

from play.rules.trivia import Answer, die_faces, final_die_faces, is_kit_complete, next_player_index, roll_die


def new_session(
    players: list[dict], category_ids: list[str], difficulty: str, parts_per_piece: int, first_player_index: int = 0
) -> dict:
    """
    `players`: [{id, name}] in turn order (TS: createTriviaSession). `first_player_index`:
    who rolls first (drawn at random for each game: draw_first_player); the order and the
    players' numbers stay as they are.
    """
    if not 0 <= first_player_index < len(players):
        raise ValueError('first_player_index must be a player')
    return {
        'config': {
            'players': players,
            'categoryIds': category_ids,
            'difficulty': difficulty,
            'partsPerPiece': parts_per_piece,
        },
        'turnIndex': 0,
        'playerIndex': first_player_index,
        'phase': 'roll',
        'answers': [],
    }


def draw_first_player(player_count: int, random) -> int:
    """Who rolls first, every player equally likely (TS: drawFirstPlayer). One player: 0."""
    return 0 if player_count <= 1 else floor(random() * player_count)


def current_player_id(state: dict) -> str:
    return state['config']['players'][state['playerIndex']]['id']


def _answers(state: dict) -> list[Answer]:
    return [Answer(a['playerId'], a['categoryId'], a['isCorrect']) for a in state['answers']]


def kit_complete(state: dict, player_id: str) -> bool:
    """This player has the four pieces: their turns roll the final die (TS: isKitComplete)."""
    config = state['config']
    return is_kit_complete(config['categoryIds'], config['partsPerPiece'], _answers(state), player_id)


def has_won(state: dict, player_id: str) -> bool:
    """This player answered their final question right: the Kit is complete (TS: hasWon)."""
    return any(a['playerId'] == player_id and a.get('final') and a['isCorrect'] for a in state['answers'])


def _final(state: dict) -> dict:
    """The answer's mark when its turn is a final question."""
    return {'final': True} if state.get('turn', {}).get('final') else {}


def draw_question(questions: list[dict], difficulty: str, category_id: str, asked_ids: list[str], random) -> str | None:
    """
    A random question of the category and difficulty among those asked the fewest times in
    the game (TS: drawTriviaQuestion). `asked_ids`: every question asked so far in the game,
    to any player, so none comes twice until the category runs out.
    """
    pool = [
        q for q in questions if q['categoryId'] == category_id and (difficulty == 'both' or q['difficulty'] == difficulty)
    ]
    if not pool:
        return None
    fewest = min(asked_ids.count(q['id']) for q in pool)
    candidates = [q for q in pool if asked_ids.count(q['id']) == fewest]
    return candidates[floor(random() * len(candidates))]['id']


def asked_in_game(state: dict) -> list[str]:
    """
    Every question asked so far in the game, to any player (TS: askedInGame). Server
    only: also those shown and then skipped (the player was gone), kept in `skippedIds`.
    """
    return [a['questionId'] for a in state['answers']] + state.get('skippedIds', [])


def _to_question(state: dict, category_id: str, questions: list[dict], random) -> dict:
    asked = asked_in_game(state)
    question_id = draw_question(questions, state['config']['difficulty'], category_id, asked, random)
    if question_id is None or 'turn' not in state:
        return state
    return {**state, 'phase': 'question', 'turn': {**state['turn'], 'categoryId': category_id, 'questionId': question_id}}


def _next_turn(state: dict, player_index: int) -> dict:
    session = {**state, 'phase': 'roll', 'turnIndex': state['turnIndex'] + 1, 'playerIndex': player_index}
    session.pop('turn', None)
    return session


def transition(state: dict, action: dict, questions: list[dict], random) -> dict:
    """
    The only way to change a session (TS: triviaTransition). An action that does not apply
    to the phase is ignored: the same session comes back.
    """
    phase = state['phase']
    kind = action.get('type')
    if kind == 'ROLL':
        if phase != 'roll':
            return state
        category_ids = state['config']['categoryIds']
        if kit_complete(state, current_player_id(state)):
            # The four pieces: the final die (categories only) for the final question.
            return {**state, 'phase': 'rolled', 'turn': {'roll': roll_die(final_die_faces(category_ids), random()), 'final': True}}
        return {**state, 'phase': 'rolled', 'turn': {'roll': roll_die(die_faces(category_ids), random())}}
    if kind == 'CHOOSE_CATEGORY':
        if phase != 'choose' or action.get('categoryId') not in state['config']['categoryIds']:
            return state
        return _to_question(state, action['categoryId'], questions, random)
    if kind == 'ANSWER':
        if phase != 'question':
            return state
        question = next((q for q in questions if q['id'] == state['turn'].get('questionId')), None)
        if question is None or action.get('optionId') not in [o['id'] for o in question['options']]:
            return state
        answer = {
            'playerId': current_player_id(state),
            'questionId': question['id'],
            'categoryId': question['categoryId'],
            'selectedOptionId': action['optionId'],
            'isCorrect': question['correctOptionId'] == action['optionId'],
            **_final(state),
        }
        return {**state, 'phase': 'feedback', 'answers': [*state['answers'], answer]}
    if kind == 'CONTINUE':
        if phase == 'rolled' and 'turn' in state:
            roll = state['turn']['roll']
            if roll['kind'] == 'category':
                return _to_question(state, roll['categoryId'], questions, random)
            return {**state, 'phase': 'choose'}
        if phase != 'feedback' or not state['answers']:
            return state
        if has_won(state, current_player_id(state)):
            return {**state, 'phase': 'completed'}
        last = state['answers'][-1]
        players = len(state['config']['players'])
        return _next_turn(state, next_player_index(state['playerIndex'], players, last['isCorrect']))
    return state


# --- Server-only: the timer, absences and the end ----------------------------------------


def timeout(state: dict, questions: list[dict] = ()) -> dict:
    """
    The question's time ran out. An option the player had selected (SELECT_OPTION) but not
    confirmed is their answer, exactly as if confirmed (decision of 2026-12-15, replacing
    D9); with none, a wrong answer with no option. Then its learning state.
    """
    if state['phase'] != 'question':
        return state
    turn = state['turn']
    selected = turn.get('selectedOptionId')
    if selected is not None:
        answered = transition(state, {'type': 'ANSWER', 'optionId': selected}, list(questions), None)
        if answered is not state:
            return answered
    answer = {
        'playerId': current_player_id(state),
        'questionId': turn['questionId'],
        'categoryId': turn['categoryId'],
        'selectedOptionId': None,
        'isCorrect': False,
        'timedOut': True,
        **_final(state),
    }
    return {**state, 'phase': 'feedback', 'answers': [*state['answers'], answer]}


def next_active_index(start: int, active: list[bool]) -> int | None:
    """The first seat from `start` (wrapping round) whose player is still in the game."""
    for step in range(len(active)):
        index = (start + step) % len(active)
        if active[index]:
            return index
    return None


def skip(state: dict, active: list[bool]) -> dict:
    """
    The active player is gone (away too long, or left): the turn passes at once to the next
    player still in the game, whatever the phase; nothing of the open turn is kept. The
    caller ends the game instead when nobody is left (next_active_index is None).
    """
    players = len(state['config']['players'])
    index = next_active_index((state['playerIndex'] + 1) % players, active)
    question_id = state.get('turn', {}).get('questionId')
    if question_id is not None and state['phase'] == 'question':
        # Shown but never answered: it still counts as asked in this game.
        state = {**state, 'skippedIds': [*state.get('skippedIds', []), question_id]}
    return _next_turn(state, state['playerIndex'] if index is None else index)


def finish(state: dict, winner_id: str | None) -> dict:
    """The game is over: won by `winner_id`, or nobody is left to play (None)."""
    return {**state, 'phase': 'completed', 'winnerId': winner_id}
