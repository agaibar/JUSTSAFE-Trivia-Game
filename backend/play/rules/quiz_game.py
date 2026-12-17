"""
The Quiz on the server (Multiplayer by turns, C5): the session and its transitions, a mirror
of the TypeScript engine (src/core/quiz/quizEngine.ts, questionPlan.ts). Pure: content and
randomness are passed in (`random` is a function returning a number in [0, 1)).

The session has the same camelCase shape as the TypeScript `QuizSession`, so the shared
scenarios compare them directly. Server-only additions: `turn` (the option the active
player has chosen but not confirmed, SELECT_OPTION) and `winnerId` (always None: the Quiz
has no winner) once the game is over.

Turns go round the table from the player drawn to go first, every player answering the same
number of questions (a right answer does not keep the turn, unlike Trivia).
"""

from math import floor


def shuffle(items: list, random) -> list:
    """Fisher-Yates on a copy, exactly as src/core/random.ts shuffle (same randoms, same order)."""
    result = list(items)
    for i in range(len(result) - 1, 0, -1):
        j = floor(random() * (i + 1))
        result[i], result[j] = result[j], result[i]
    return result


def pool(questions: list[dict], category_ids: list[str], difficulty: str) -> list[dict]:
    """Questions of the selected categories and difficulty ('both' = Basic + Challenge)."""
    return [
        q
        for q in questions
        if q['categoryId'] in category_ids and (difficulty == 'both' or q['difficulty'] == difficulty)
    ]


def available(questions: list[dict], category_ids: list[str], difficulty: str) -> bool:
    """Every selected category has a question for the difficulty (TS: checkQuizAvailability)."""
    if not category_ids:
        return False
    found = {q['categoryId'] for q in pool(questions, category_ids, difficulty)}
    return all(c in found for c in category_ids)


def _draw(questions: list[dict], count: int, random) -> list[str]:
    """`count` questions, none repeated until all were used (then a new shuffle)."""
    ids: list[str] = []
    while len(ids) < count:
        ids.extend(q['id'] for q in shuffle(questions, random))
    return ids[:count]


def plan_questions(questions: list[dict], config: dict, random) -> dict[str, list[str]]:
    """
    Each player's questions, in asking order (TS: planQuizQuestions, the same draws). One
    deck per category for the whole game, dealt to the players in seat order: no question
    is asked twice in a game until the category runs out (then the least used come back).
    """
    categories = config['categoryIds']
    if not available(questions, categories, config['difficulty']):
        raise ValueError('There are no questions for this Quiz configuration.')
    selected = pool(questions, categories, config['difficulty'])
    players = config['players']
    per_player = config['questionsPerPlayer']
    base = per_player // len(categories)
    extras = set(shuffle(categories, random)[: per_player % len(categories)])
    dealt: dict[str, list[str]] = {p['id']: [] for p in players}
    for category_id in categories:
        count = base + (1 if category_id in extras else 0)
        deck = _draw([q for q in selected if q['categoryId'] == category_id], count * len(players), random)
        for seat, player in enumerate(players):
            dealt[player['id']].extend(deck[seat * count : (seat + 1) * count])
    # Mix categories within each player's round.
    return {player['id']: shuffle(dealt[player['id']], random) for player in players}


def new_session(config: dict, questions: list[dict], random) -> dict:
    """
    `config`: {players: [{id, name}] in seat order, questionsPerPlayer, categoryIds,
    difficulty, timePerQuestion, firstPlayerIndex} (TS: createQuizSession).
    """
    first = config.get('firstPlayerIndex', 0)
    if not 0 <= first < len(config['players']):
        raise ValueError('firstPlayerIndex must be a player')
    return {
        'config': config,
        'questionIdsByPlayer': plan_questions(questions, config, random),
        'turnIndex': 0,
        'phase': 'question',
        'answers': [],
    }


def total_turns(state: dict) -> int:
    return len(state['config']['players']) * state['config']['questionsPerPlayer']


def is_last_turn(state: dict) -> bool:
    return state['turnIndex'] >= total_turns(state) - 1


def current_index(state: dict, turn_index: int | None = None) -> int:
    """The seat of the player whose turn it is (TS: getCurrentTurn)."""
    players = state['config']['players']
    turn = state['turnIndex'] if turn_index is None else turn_index
    return (turn + state['config'].get('firstPlayerIndex', 0)) % len(players)


def current_player_id(state: dict) -> str:
    return state['config']['players'][current_index(state)]['id']


def question_number(state: dict) -> int:
    """1-based: this question among the player's own."""
    return state['turnIndex'] // len(state['config']['players']) + 1


def current_question_id(state: dict) -> str:
    return state['questionIdsByPlayer'][current_player_id(state)][question_number(state) - 1]


def turn_order(state: dict) -> list[str]:
    """The players in the order they play: from the first, round the table (TS: turnOrder)."""
    players = state['config']['players']
    first = state['config'].get('firstPlayerIndex', 0)
    return [p['id'] for p in players[first:] + players[:first]]


def _answer(state: dict, question: dict, option_id: str | None) -> dict:
    answer = {
        'playerId': current_player_id(state),
        'questionId': question['id'],
        'categoryId': question['categoryId'],
        'selectedOptionId': option_id,
        'isCorrect': option_id is not None and question['correctOptionId'] == option_id,
    }
    if option_id is None:
        answer['timedOut'] = True
    return answer


def _without_turn(state: dict) -> dict:
    session = dict(state)
    session.pop('turn', None)
    return session


def transition(state: dict, action: dict, questions: list[dict]) -> dict:
    """
    The only way to change a session (TS: quizTransition). An action that does not apply to
    the phase is ignored: the same session comes back.
    """
    kind = action.get('type')
    if kind in ('ANSWER', 'TIMEOUT'):
        if state['phase'] != 'question':
            return state
        question = next((q for q in questions if q['id'] == current_question_id(state)), None)
        if question is None:
            return state
        option_id = action.get('optionId') if kind == 'ANSWER' else None
        if kind == 'ANSWER' and option_id not in [o['id'] for o in question['options']]:
            return state
        after = _without_turn(state)
        return {**after, 'phase': 'feedback', 'answers': [*state['answers'], _answer(state, question, option_id)]}
    if kind == 'CONTINUE':
        if state['phase'] != 'feedback':
            return state
        if is_last_turn(state):
            return {**state, 'phase': 'completed'}
        return {**state, 'phase': 'question', 'turnIndex': state['turnIndex'] + 1}
    return state


# --- Server-only: the timer, absences and the end ----------------------------------------


def timeout(state: dict, questions: list[dict]) -> dict:
    """
    The question's time ran out. An option the player had selected (SELECT_OPTION) but not
    confirmed is their answer, exactly as if confirmed (decision of 2026-12-15, replacing
    D9); with none, not answered (no option, not correct). Then its learning state.
    """
    selected = (state.get('turn') or {}).get('selectedOptionId')
    if selected is not None and state['phase'] == 'question':
        answered = transition(state, {'type': 'ANSWER', 'optionId': selected}, questions)
        if answered is not state:
            return answered
    return transition(state, {'type': 'TIMEOUT'}, questions)


def past_gone(state: dict, active: list[bool]) -> dict:
    """
    From a new turn (phase `question`): past every turn whose player is gone (away too long,
    or left). Their questions stay unanswered. With no turn left for anyone, the game is over.
    """
    if state['phase'] != 'question' or not any(active):
        return state if any(active) else finish(state)
    turn = state['turnIndex']
    while turn < total_turns(state) and not active[current_index(state, turn)]:
        turn += 1
    if turn >= total_turns(state):
        return finish({**state, 'turnIndex': total_turns(state) - 1})
    return {**state, 'turnIndex': turn}


def skip(state: dict, active: list[bool]) -> dict:
    """The active player is gone: their turn passes at once (nothing of it is kept)."""
    after = _without_turn(state)
    if is_last_turn(state):
        return finish(after)
    return past_gone({**after, 'phase': 'question', 'turnIndex': state['turnIndex'] + 1}, active)


def finish(state: dict, winner_id: str | None = None) -> dict:
    """The game is over: every turn played, or nobody left to play. The Quiz has no winner."""
    return {**_without_turn(state), 'phase': 'completed', 'winnerId': None}
