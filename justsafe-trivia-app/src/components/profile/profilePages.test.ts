import { describe, expect, it, vi } from 'vitest'
import { profilePage } from '@/components/profile/profilePages'

// An opener: the button inside the Profile that opened a level (null: opened from Home).
const button = {} as HTMLButtonElement
const actions = () => ({ closeAll: vi.fn(), closeReview: vi.fn() })

describe("the Profile panel's top bar: one Back per page", () => {
  it("the Profile's own page: no page of its own (title Profile, Back closes)", () => {
    expect(profilePage(null, null, actions())).toBeNull()
  })

  it('Profile → Recent games → a game: "Back to Profile", which closes the game only', () => {
    const go = actions()
    const page = profilePage(null, { opener: button }, go)!
    expect(page).toMatchObject({ key: 'questions', title: 'Questions and answers', backLabel: 'Back to Profile' })
    page.back!()
    expect(go.closeReview).toHaveBeenCalledOnce()
    expect(go.closeAll).not.toHaveBeenCalled()
  })

  it('Profile → View last 10 games → a game: "Back to last 10 games", back to the list', () => {
    const go = actions()
    const page = profilePage({ opener: button }, { opener: button }, go)!
    expect(page).toMatchObject({ key: 'questions', title: 'Questions and answers', backLabel: 'Back to last 10 games' })
    page.back!()
    expect(go.closeReview).toHaveBeenCalledOnce()
    expect(go.closeAll).not.toHaveBeenCalled()
  })

  it('Home → Last 10 games → a game: also "Back to last 10 games"', () => {
    const page = profilePage({ opener: null }, { opener: button }, actions())!
    expect(page.backLabel).toBe('Back to last 10 games')
    expect(page.back).not.toBeNull()
  })

  it("Home → Last game: plain Back closes the panel, back to Home", () => {
    const page = profilePage(null, { opener: null }, actions())!
    expect(page).toMatchObject({ title: 'Questions and answers', back: null })
    expect(page.backLabel).toBeUndefined()
  })

  it('Last 10 games: from the Profile, Back returns to it; from Home, Back closes', () => {
    const go = actions()
    const fromProfile = profilePage({ opener: button }, null, go)!
    expect(fromProfile).toMatchObject({ key: 'last-games', title: 'Last 10 games' })
    expect(fromProfile.backLabel).toBeUndefined()
    fromProfile.back!()
    expect(go.closeAll).toHaveBeenCalledOnce()
    expect(profilePage({ opener: null }, null, actions())!.back).toBeNull()
  })
})
