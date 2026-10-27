"""
The server's game rules for Multiplayer: pure Python (no Django, no I/O, no clock, no
randomness of their own — random numbers are passed in). They mirror the TypeScript
rules of Single Player / One Device (justsafe-trivia-app/src/core); both sides must pass
the shared scenarios in shared/rule-scenarios/.

C0 covers the Trivia rules that already exist on both sides (die, turn, Kit). The game
transitions come with Trivia Multiplayer (C2) and the Quiz with C5.
"""
