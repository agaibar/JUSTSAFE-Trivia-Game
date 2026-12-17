"""
One way in to both games' rules for the room services (play/rooms.py, play/actions.py,
play/serializers.py): Trivia (C2, rules/trivia_game.py) and the Quiz by turns (C5,
rules/quiz_game.py). The game is known from its state: a Quiz session plans its questions
(`questionIdsByPlayer`); a Trivia session has a seat index (`playerIndex`).
"""

from play.rules import quiz_game, trivia_game


def is_quiz(state: dict) -> bool:
    return 'questionIdsByPlayer' in state


def current_index(state: dict) -> int:
    """The seat (index in config.players) of the player whose turn it is."""
    return quiz_game.current_index(state) if is_quiz(state) else state['playerIndex']


def current_player_id(state: dict) -> str:
    return quiz_game.current_player_id(state) if is_quiz(state) else trivia_game.current_player_id(state)


def question_id(state: dict) -> str | None:
    """The question of this turn, if it has one (Trivia: once drawn)."""
    if is_quiz(state):
        return quiz_game.current_question_id(state) if state['phase'] in ('question', 'feedback') else None
    return (state.get('turn') or {}).get('questionId')


def turn_order(state: dict) -> list[str]:
    """The players' ids in the order they play, from the one drawn to start (the same on every device)."""
    if is_quiz(state):
        return quiz_game.turn_order(state)
    # Trivia: the seat drawn to roll first, kept by the server when the game starts (rooms.start_game).
    players = state['config']['players']
    first = state.get('firstPlayerIndex', 0)
    return [p['id'] for p in players[first:] + players[:first]]


def timeout(state: dict, questions: list[dict]) -> dict:
    return quiz_game.timeout(state, questions) if is_quiz(state) else trivia_game.timeout(state, questions)


def after_feedback(state: dict, active: list[bool]) -> dict:
    """
    Continue after an answer's learning state: the turn rule, then past any seat whose player
    is gone. Trivia: the next player rolls. Quiz: the next turn's question, or the end.
    """
    if is_quiz(state):
        after = quiz_game.transition(state, {'type': 'CONTINUE'}, [])
        return quiz_game.past_gone(after, active)
    # CONTINUE after an answer needs no content and no randomness.
    after = trivia_game.transition(state, {'type': 'CONTINUE'}, [], None)
    if after['phase'] != 'roll':
        return after
    index = trivia_game.next_active_index(after['playerIndex'], active)
    return after if index is None else {**after, 'playerIndex': index}


def skip(state: dict, active: list[bool]) -> dict:
    return quiz_game.skip(state, active) if is_quiz(state) else trivia_game.skip(state, active)


def finish(state: dict, winner_id: str | None) -> dict:
    return quiz_game.finish(state) if is_quiz(state) else trivia_game.finish(state, winner_id)
