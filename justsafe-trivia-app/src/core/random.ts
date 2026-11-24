import { PLAYER_COLORS, type PlayerColor } from '@/types/quiz'

// Randomness is passed in, never taken from Math.random inside game rules, so every
// draw can be reproduced in tests (seededRandom) and later on a host or server.

// Returns a number in [0, 1), like Math.random.
export type Random = () => number

// Small deterministic generator (mulberry32) for tests and reproducible games.
export function seededRandom(seed: number): Random {
  let state = seed >>> 0
  return () => {
    state = (state + 0x6d2b79f5) >>> 0
    let t = state
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

// Fisher–Yates on a copy; the input is never changed.
export function shuffle<T>(items: readonly T[], random: Random): T[] {
  const result = [...items]
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1))
    ;[result[i], result[j]] = [result[j], result[i]]
  }
  return result
}

// Who plays first in a new local game (Trivia and the Quiz): every player equally likely;
// one player, no draw. Trivia's server rules draw the same way
// (backend/play/rules/trivia_game.py draw_first_player).
export function drawFirstPlayer(playerCount: number, random: Random): number {
  return playerCount <= 1 ? 0 : Math.floor(random() * playerCount)
}

// A new game's configuration with its first player drawn (the set-up's, or Play again's):
// the players keep their order and numbers.
export function withFirstPlayerDrawn<T extends { players: readonly unknown[]; firstPlayerIndex?: number }>(
  config: T,
  random: Random,
): T {
  return { ...config, firstPlayerIndex: drawFirstPlayer(config.players.length, random) }
}

// The players in the order they play: from the first player, round the table in set-up
// order (as the Quiz's getCurrentTurn and Trivia's nextPlayerIndex go).
export function turnOrder<T>(players: readonly T[], firstPlayerIndex = 0): T[] {
  const first = players.length > 0 ? firstPlayerIndex % players.length : 0
  return [...players.slice(first), ...players.slice(0, first)]
}

// Each player's identity colour for a new game with several players: a different one of
// the four for each, in a random order. One player: none (nothing to tell apart).
export function drawPlayerColors(playerCount: number, random: Random): (PlayerColor | undefined)[] {
  if (playerCount <= 1) return Array.from({ length: playerCount }, () => undefined)
  return shuffle(PLAYER_COLORS, random).slice(0, playerCount)
}
