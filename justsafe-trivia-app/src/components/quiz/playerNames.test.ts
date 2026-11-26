import { describe, expect, it } from 'vitest'
import { playerInitials } from '@/components/quiz/playerNames'

describe('playerInitials', () => {
  it('gives default names P and their number', () => {
    expect(playerInitials(['Player 1', 'Player 2', 'Player 3', 'Player 4'])).toEqual(['P1', 'P2', 'P3', 'P4'])
  })

  it('gives other names their initial, upper case, accents kept', () => {
    expect(playerInitials(['ana', 'Óscar', 'Player 3'])).toEqual(['A', 'Ó', 'P3'])
  })

  it('tells shared initials apart by their first two letters', () => {
    expect(playerInitials(['Alejandro', 'Ana', 'Inmaculada', 'Maricarmen'])).toEqual(['Al', 'An', 'I', 'M'])
  })

  it('falls back to the initial and the number when two letters are shared too', () => {
    expect(playerInitials(['Ana', 'Anabel', 'Pedro', 'Player 4'])).toEqual(['A1', 'A2', 'P', 'P4'])
  })
})

describe('playerInitials in turn order', () => {
  it('reads the number from a default name, not from its place', () => {
    expect(playerInitials(['Player 4', 'Maricarmen', 'Player 2'])).toEqual(['P4', 'M', 'P2'])
  })
})
