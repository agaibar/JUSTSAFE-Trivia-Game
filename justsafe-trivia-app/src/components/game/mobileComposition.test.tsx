import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import PlayerBadge from '@/components/quiz/PlayerBadge'
import { ResultPlayerCard } from '@/components/results/ResultPlayers'
import StickyAction from '@/components/game/StickyAction'
import { SEE_QUESTIONS } from '@/history/historyText'
import NameField from '@/components/multiplayer/NameField'
import PlayersOverview from '@/components/quiz/PlayersOverview'
import { CHANCE_TO_LEARN, encouragementShort } from '@/components/quiz/quizText'
import { freeSeatsText } from '@/multiplayer/lobbyText'
import { Star } from 'lucide-react'
import { AchievementMark } from '@/components/results/ResultPlayers'
import FundingLineShort from '@/components/layout/FundingLineShort'
import { FUNDING_LINE_SHORT } from '@/legal/euFunding'
import { LOCAL_PROFILE_INTRO } from '@/history/historyText'
import NameText from '@/components/game/NameText'

const noop = () => {}

// Mobile review (2026-11-24): what phones and tablets show differently must keep every name,
// state and label for screen readers, and nothing of it may show from 1024px.
describe('mobile composition keeps accessibility and desktop', () => {
  it('a colour circle shows its initial below 1024px only, and stays decorative', () => {
    const html = renderToStaticMarkup(<PlayerBadge number={2} color="pink" label="In" />)
    expect(html).toContain('aria-hidden="true"')
    expect(html).toMatch(/<span class="lg:hidden">In<\/span>/)
  })

  it('without a label the circle is as before (no text)', () => {
    const html = renderToStaticMarkup(<PlayerBadge number={2} color="pink" />)
    expect(html).not.toContain('lg:hidden')
  })

  it('a closed result card stays one real button with its name and state', () => {
    const html = renderToStaticMarkup(
      <ResultPlayerCard number={1} name="Maricarmen" headingLevel={3} summary="3 questions" visual={<span />} open={false} onToggle={noop}>
        {() => null}
      </ResultPlayerCard>,
    )
    expect(html).toContain('aria-expanded="false"')
    expect(html).toContain(`aria-label="${SEE_QUESTIONS}: Maricarmen"`)
    // Its visible words are for screen readers only on phones and tablets (the chevron shows it).
    expect(html).toContain('max-lg:sr-only')
  })

  it('an open result card shows its words and no compact layout', () => {
    const html = renderToStaticMarkup(
      <ResultPlayerCard number={1} name="Maricarmen" headingLevel={3} summary="3 questions" visual={<span />} open onToggle={noop}>
        {() => <p>Details</p>}
      </ResultPlayerCard>,
    )
    expect(html).toContain('aria-expanded="true"')
    expect(html).not.toContain('result-card-compact')
  })

  it('a sticky action is an ordinary block until it is pinned (never stuck when rendered)', () => {
    const html = renderToStaticMarkup(<StickyAction>Confirm</StickyAction>)
    expect(html).not.toContain('data-stuck=')
    expect(html).toContain('max-lg:sticky')
  })

  // Second round (2026-11-25).
  it('a missing room name is said at the field: described, invalid, shown below 1024px only', () => {
    const html = renderToStaticMarkup(<NameField value="" onChange={noop} hint="Shown to the other players." error="Enter your name." />)
    expect(html).toContain('aria-invalid="true"')
    expect(html).toMatch(/aria-describedby="[^"]*-hint [^"]*-error"/)
    expect(html).toMatch(/class="[^"]*text-destructive[^"]*lg:hidden[^"]*"/)
  })

  it('without an error the name field is as before', () => {
    const html = renderToStaticMarkup(<NameField value="Ana" onChange={noop} />)
    expect(html).not.toContain('aria-invalid')
    expect(html).not.toContain('aria-describedby')
  })

  it('the One device Quiz keeps every score in words for screen readers', () => {
    const html = renderToStaticMarkup(
      <PlayersOverview
        activePlayerId="b"
        players={[
          { id: 'b', name: 'Luis', number: 2, color: 'green', score: { correct: 1, answered: 2 } },
          { id: 'a', name: 'Ana', number: 1, color: 'blue', score: { correct: 2, answered: 3 } },
        ]}
      />,
    )
    // The compact "2/3" is decorative; the words stay (screen readers only below 1024px).
    expect(html).toContain('2 correct of 3')
    expect(html.replace(/<!-- -->/g, '')).toMatch(/<span aria-hidden="true"[^>]*lg:hidden[^>]*>2\/3<\/span>/)
    // The player answering: under the others on phones and tablets.
    expect(html).toContain('max-lg:order-last')
  })

  it('short texts for phones', () => {
    expect(encouragementShort({ correct: 1, answered: 5 })).toBe(CHANCE_TO_LEARN)
    expect(encouragementShort({ correct: 5, answered: 5 })).toMatch(/^Excellent!/)
    expect(freeSeatsText(1)).toBe('1 free seat')
    expect(freeSeatsText(3)).toBe('3 free seats')
  })

  // Third round (2026-11-25).
  it('an achievement by the name is a mark on phones; its words stay for screen readers', () => {
    const html = renderToStaticMarkup(
      <ResultPlayerCard
        number={1}
        name="Maricarmen Inmaculada de los Santos"
        headingLevel={2}
        tags={<span>Most correct answers</span>}
        nameMark={<AchievementMark icon={Star} />}
        summary="7 / 8"
        open={false}
        onToggle={noop}
      >
        {() => null}
      </ResultPlayerCard>,
    )
    // The mark: decorative, after the name, never from 1024px.
    expect(html).toMatch(/<span aria-hidden="true" class="shrink-0 lg:hidden">/)
    // The words: for screen readers only below 1024px, seen as before from 1024px.
    expect(html).toMatch(/class="[^"]*max-lg:sr-only[^"]*"><span>Most correct answers<\/span>/)
    // The name stays on one line (its ellipsis leaves the mark in view).
    expect(html).toContain('max-lg:flex-initial')
  })

  it('the funding line keeps its words whole, stacked on phones', () => {
    const html = renderToStaticMarkup(<FundingLineShort />)
    const text = html.replace(/<[^>]+>/g, '')
    expect(text.replace(/\s+/g, ' ')).toContain('Horizon Europe')
    expect(text).toContain('GA 101215174')
    expect(FUNDING_LINE_SHORT).toBe('Horizon Europe · GA 101215174')
  })

  it("the device profile's sentence never says who else can see it", () => {
    expect(`${LOCAL_PROFILE_INTRO}.`).toBe('You can play without an account. This profile is kept on this device only.')
  })

  // Fourth round (2026-11-25): waiting, turn and choice messages keep one line.
  it('a message with a name keeps one line: only the name gives way, the sentence is whole', () => {
    const html = renderToStaticMarkup(<NameText text="Waiting for Luis Alejandro Ferná to answer…" name="Luis Alejandro Ferná" />)
    expect(html).toContain('title="Waiting for Luis Alejandro Ferná to answer…"')
    expect(html).toContain('whitespace-pre')
    expect(html).toMatch(/<span class="shrink-0">Waiting for <\/span><span class="min-w-0 truncate">Luis Alejandro Ferná<\/span><span class="shrink-0"> to answer…<\/span>/)
  })
})
