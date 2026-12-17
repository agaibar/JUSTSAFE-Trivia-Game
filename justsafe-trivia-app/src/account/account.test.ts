import { describe, expect, it, vi } from 'vitest'
import {
  holderName,
  initialAccountState,
  parseAccountLink,
  rememberSignedIn,
  signInDevice,
  signOutDevice,
  stateAfterSessionCheck,
  wasSignedInHere,
} from '@/account/accountState'
import {
  ACCOUNTS_UNAVAILABLE,
  emailErrors,
  formatCount,
  formErrors,
  isEmailRegistered,
  newPasswordErrors,
  parseBirthYear,
  registrationErrors,
  signInErrors,
  SIGN_OUT_EXPLANATION,
  SIGNED_OUT,
} from '@/account/accountText'
import { COUNTRY_CODES, countryName, countryOptions } from '@/account/countries'
import { belongsToAccount, newClientGameId, RETRY_DELAY_MS, saveWithOneRetry } from '@/account/saveGame'
import { initialPlayerNames, withAccountName } from '@/components/quiz/playerNames'
import { ApiError } from '@/services/apiClient'
import type { Account, FinishedGame } from '@/types/account'

const account: Account = {
  email: 'maria@example.org',
  emailVerified: true,
  profile: { displayName: 'María', country: 'ES', birthYear: null, photoUrl: null },
}

function memoryStorage() {
  const data = new Map<string, string>()
  return {
    getItem: (k: string) => data.get(k) ?? null,
    setItem: (k: string, v: string) => void data.set(k, v),
    removeItem: (k: string) => void data.delete(k),
  }
}

describe('account state', () => {
  it('a device where nobody signed in starts as a guest, without asking the backend', () => {
    const storage = memoryStorage()
    expect(wasSignedInHere(storage)).toBe(false)
    expect(initialAccountState(false)).toEqual({ status: 'guest' })
  })

  it('a device where someone signed in starts by checking the session', () => {
    const storage = memoryStorage()
    rememberSignedIn(true, storage)
    expect(wasSignedInHere(storage)).toBe(true)
    expect(initialAccountState(true)).toEqual({ status: 'checking' })
    rememberSignedIn(false, storage)
    expect(wasSignedInHere(storage)).toBe(false)
  })

  it('blocked storage never breaks anything', () => {
    const blocked = {
      getItem: () => {
        throw new Error('blocked')
      },
      setItem: () => {
        throw new Error('blocked')
      },
      removeItem: () => {
        throw new Error('blocked')
      },
    }
    expect(wasSignedInHere(blocked)).toBe(false)
    expect(() => rememberSignedIn(true, blocked)).not.toThrow()
  })

  it('a session check gives authenticated, guest or unavailable', () => {
    expect(stateAfterSessionCheck(account)).toEqual({ status: 'authenticated', account })
    expect(stateAfterSessionCheck(null)).toEqual({ status: 'guest' })
    expect(stateAfterSessionCheck('unavailable')).toEqual({ status: 'unavailable' })
  })

  it('only a signed-in account with a display name suggests a name for Player 1', () => {
    expect(holderName({ status: 'authenticated', account })).toBe('María')
    const unnamed = { ...account, profile: { ...account.profile, displayName: '  ' } }
    expect(holderName({ status: 'authenticated', account: unnamed })).toBeUndefined()
    expect(holderName({ status: 'guest' })).toBeUndefined()
    expect(holderName({ status: 'unavailable' })).toBeUndefined()
  })
})

describe('links from the account emails', () => {
  it('reads #verify-email/<uid>/<token> and #reset-password/<uid>/<token>', () => {
    expect(parseAccountLink('#verify-email/MQ/cd1x2y-0123456789abcdef')).toEqual({
      kind: 'verify-email',
      uid: 'MQ',
      token: 'cd1x2y-0123456789abcdef',
    })
    expect(parseAccountLink('#reset-password/Mjc/abc-123/')).toEqual({
      kind: 'reset-password',
      uid: 'Mjc',
      token: 'abc-123',
    })
  })

  it('ignores anything else (no partial or injected values)', () => {
    for (const hash of [
      '',
      '#',
      '#profile',
      '#verify-email/MQ',
      '#verify-email//x',
      '#verify-email/MQ/a b',
      '#verify-email/MQ/<script>',
      '#delete/MQ/x',
    ]) {
      expect(parseAccountLink(hash)).toBeNull()
    }
  })
})

describe('error messages for people', () => {
  it('an unreachable backend is one plain sentence, never a technical error', () => {
    expect(formErrors(new ApiError('Failed to fetch', undefined, 'unavailable'))).toEqual({
      form: ACCOUNTS_UNAVAILABLE,
      fields: {},
    })
    expect(formErrors(new TypeError('x is undefined')).form).toBe(ACCOUNTS_UNAVAILABLE)
  })

  it('field reasons go to their fields; general reasons to the form', () => {
    const duplicate = new ApiError('400', 400, 'rejected', { email: ['An account with this email already exists.'] })
    expect(formErrors(duplicate, ['email', 'password'])).toEqual({
      form: undefined,
      fields: { email: 'An account with this email already exists.' },
    })
    const wrong = new ApiError('400', 400, 'rejected', { non_field_errors: ['Email or password is incorrect.'] })
    expect(formErrors(wrong, ['email', 'password']).form).toBe('Email or password is incorrect.')
  })

  it('too many attempts, an ended session and unknown reasons have their own plain messages', () => {
    expect(formErrors(new ApiError('429', 429, 'rejected')).form).toMatch(/Too many attempts/)
    expect(formErrors(new ApiError('403', 403, 'rejected', { detail: ['Not authenticated.'] })).form).toMatch(
      /sign in again/,
    )
    expect(formErrors(new ApiError('403', 403, 'rejected', { detail: ['CSRF Failed: x'] })).form).toMatch(/try again/)
    expect(formErrors(new ApiError('400', 400, 'rejected', { other: ['?'] }), ['email']).form).toMatch(/try again/)
  })
})

describe('signing out', () => {
  it('says that the account and saved games are not deleted', () => {
    expect(SIGN_OUT_EXPLANATION).toMatch(/account and saved game data will not be deleted/)
  })

  // 2026-12-09: the device forgets the account (and shows the Welcome screen) only once the
  // backend has ended the session.
  it('the session ended on the backend: then, and only then, signed out here', async () => {
    const order: string[] = []
    await signOutDevice(
      async () => {
        order.push('backend')
      },
      () => order.push('device'),
    )
    expect(order).toEqual(['backend', 'device'])
  })

  it('refused or not reached: still signed in here, and the caller is told', async () => {
    const signedOut = vi.fn()
    const refusal = new Error('refused')
    await expect(signOutDevice(() => Promise.reject(refusal), signedOut)).rejects.toBe(refusal)
    expect(signedOut).not.toHaveBeenCalled()
  })

  it('is announced without promising a guest game: the Welcome screen comes next', () => {
    expect(SIGNED_OUT).toBe('You are signed out.')
  })
})

describe('signing in again after signing out (2026-12-15)', () => {
  // Signed out, the Welcome screen comes back; signing in from it ends the Welcome, which
  // remounts the account dialog elsewhere. The form must close in the same update, or the new
  // dialog says "An account is already signed in" for the account just entered.
  it('accepted: the account is signed in here, then the form closes — in that order', async () => {
    const order: string[] = []
    const account = await signInDevice(
      async () => 'ana',
      (a) => {
        order.push(`signed in ${a}`)
        return a
      },
      () => order.push('form closed'),
    )
    expect(account).toBe('ana')
    expect(order).toEqual(['signed in ana', 'form closed'])
  })

  it('refused: nothing changes, the form stays open to say why', async () => {
    const signedIn = vi.fn()
    const closeForm = vi.fn()
    const refusal = new Error('wrong password')
    await expect(signInDevice(() => Promise.reject(refusal), signedIn, closeForm)).rejects.toBe(refusal)
    expect(signedIn).not.toHaveBeenCalled()
    expect(closeForm).not.toHaveBeenCalled()
  })
})

describe('an email that is already registered', () => {
  it('is recognised by the backend’s code, not by its wording', () => {
    const registered = new ApiError('400', 400, 'rejected', {
      email: ['This email is already registered.'],
      code: ['email_registered'],
    })
    expect(isEmailRegistered(registered)).toBe(true)
    expect(isEmailRegistered(new ApiError('400', 400, 'rejected', { email: ['Enter a valid email address.'] }))).toBe(
      false,
    )
    expect(isEmailRegistered(new ApiError('down', undefined, 'unavailable'))).toBe(false)
    expect(isEmailRegistered(new Error('x'))).toBe(false)
  })
})

describe('form checks', () => {
  it('sign in needs an email and a password', () => {
    expect(signInErrors({ email: 'maria@example.org', password: 'x' })).toEqual({})
    expect(Object.keys(signInErrors({ email: 'maria', password: '' }))).toEqual(['email', 'password'])
  })

  it('create account: email, 8+ characters, the same password twice, an optional short name', () => {
    const ok = {
      email: 'maria@example.org',
      confirmEmail: 'maria@example.org',
      password: 'long-enough',
      confirm: 'long-enough',
      displayName: '',
      privacyNoticeAccepted: true,
    }
    expect(registrationErrors(ok)).toEqual({})
    // The Privacy Notice box is required: unticked, no account.
    expect(registrationErrors({ ...ok, privacyNoticeAccepted: false })).toEqual({
      privacy_notice_accepted: 'To create an account, confirm that you have read the Privacy Notice.',
    })
    expect(Object.keys(registrationErrors({ ...ok, password: 'short', confirm: 'short' }))).toEqual(['password'])
    expect(Object.keys(registrationErrors({ ...ok, confirm: 'different' }))).toEqual(['confirm'])
    expect(Object.keys(registrationErrors({ ...ok, displayName: 'x'.repeat(41) }))).toEqual(['display_name'])
  })

  it('create account: the email typed twice, exactly the same', () => {
    const ok = {
      email: 'maria@example.org',
      confirmEmail: 'maria@example.org',
      password: 'long-enough',
      confirm: 'long-enough',
      displayName: '',
      privacyNoticeAccepted: true,
    }
    expect(registrationErrors({ ...ok, confirmEmail: '' })).toEqual({ confirm_email: 'Type your email again to confirm it.' })
    expect(registrationErrors({ ...ok, confirmEmail: 'maria@example.com' })).toEqual({
      confirm_email: 'The two emails are not the same.',
    })
    expect(registrationErrors({ ...ok, confirmEmail: 'Maria@example.org' })).toHaveProperty('confirm_email')
    expect(registrationErrors({ ...ok, confirmEmail: ' maria@example.org ' })).toEqual({})
    // The format is still checked on the email itself.
    expect(Object.keys(registrationErrors({ ...ok, email: 'maria', confirmEmail: 'maria' }))).toEqual(['email'])
  })

  it('forgot password needs an email; a new password needs 8+ characters, twice', () => {
    expect(emailErrors('maria@example.org')).toEqual({})
    expect(emailErrors('maria')).toHaveProperty('email')
    expect(newPasswordErrors({ password: 'long-enough', confirm: 'long-enough' })).toEqual({})
    expect(Object.keys(newPasswordErrors({ password: 'short', confirm: 'short' }))).toEqual(['new_password'])
    expect(Object.keys(newPasswordErrors({ password: 'long-enough', confirm: 'other' }))).toEqual(['confirm'])
  })

  it('the birth year is optional, a whole year from 1900 to this year', () => {
    const now = new Date('2026-10-27')
    expect(parseBirthYear('', now)).toEqual({ value: null })
    expect(parseBirthYear('  ', now)).toEqual({ value: null })
    expect(parseBirthYear('1990', now)).toEqual({ value: 1990 })
    for (const bad of ['1899', '2027', '90', '19.5', '-1990', 'abcd']) {
      expect(parseBirthYear(bad, now)).toHaveProperty('error')
    }
  })
})

describe('statistics as shown', () => {
  it('a count is always a whole number, 0 when empty — never blank, negative or NaN', () => {
    expect(formatCount(0)).toBe('0')
    expect(formatCount(1234)).toBe('1,234')
    for (const bad of [-3, Number.NaN, Infinity, undefined, null, '7']) expect(formatCount(bad)).toBe('0')
  })
})

describe('countries', () => {
  it('the same 249 ISO codes as the backend, each with a name, sorted by name', () => {
    expect(COUNTRY_CODES).toHaveLength(249)
    expect(new Set(COUNTRY_CODES).size).toBe(249)
    const options = countryOptions()
    expect(options.every((o) => o.name.length > 0)).toBe(true)
    expect(options.map((o) => o.name)).toEqual([...options.map((o) => o.name)].sort((a, b) => a.localeCompare(b, 'en')))
    expect(countryName('ES')).toBe('Spain')
    expect(countryName('')).toBe('')
  })
})

describe('One Device: Player 1 is the account holder', () => {
  it('the display name is suggested for Player 1 only, and stays editable', () => {
    expect(initialPlayerNames(4, undefined, 'María')).toEqual(['María', 'Player 2', 'Player 3', 'Player 4'])
    expect(initialPlayerNames(2, undefined, undefined)).toEqual(['Player 1', 'Player 2'])
    expect(initialPlayerNames(2, undefined, 'A very long display name indeed')[0]).toHaveLength(20)
  })

  it('names kept from the previous set-up win over the suggestion', () => {
    expect(initialPlayerNames(2, [{ name: 'Juan' }, { name: 'Ana' }], 'María')).toEqual(['Juan', 'Ana'])
  })

  it('a name that arrives late never replaces one somebody typed', () => {
    expect(withAccountName(['Player 1', 'Player 2'], 'María')).toEqual(['María', 'Player 2'])
    expect(withAccountName(['Lucía', 'Player 2'], 'María')).toEqual(['Lucía', 'Player 2'])
    expect(withAccountName(['Player 1'], undefined)).toEqual(['Player 1'])
  })
})

describe('saving a finished game', () => {
  const game: FinishedGame = {
    clientGameId: 'id-1',
    gameType: 'quiz',
    playMode: 'single',
    playerCount: 1,
    difficulty: 'basic',
    categories: [{ categoryId: 'climate-science', answered: 5, correct: 3 }],
  }
  const noWait = vi.fn(async () => {})

  it('saves in one go', async () => {
    const save = vi.fn(async () => ({}))
    await expect(saveWithOneRetry(game, { save, wait: noWait })).resolves.toBe('saved')
    expect(save).toHaveBeenCalledTimes(1)
  })

  it('retries once after a pause when the backend is unreachable, with the same game id', async () => {
    const save = vi
      .fn<(g: FinishedGame) => Promise<unknown>>()
      .mockRejectedValueOnce(new ApiError('down', undefined, 'unavailable'))
      .mockResolvedValueOnce({})
    const wait = vi.fn(async () => {})
    await expect(saveWithOneRetry(game, { save, wait })).resolves.toBe('saved')
    expect(wait).toHaveBeenCalledWith(RETRY_DELAY_MS)
    expect(save.mock.calls.map(([g]) => g.clientGameId)).toEqual(['id-1', 'id-1'])
  })

  it('gives up after the retry — never an endless loop', async () => {
    const save = vi.fn(async () => {
      throw new ApiError('down', 503, 'unavailable')
    })
    await expect(saveWithOneRetry(game, { save, wait: noWait })).resolves.toBe('failed')
    expect(save).toHaveBeenCalledTimes(2)
  })

  it('does not retry what the backend refused (signed out, invalid)', async () => {
    const save = vi.fn(async () => {
      throw new ApiError('403', 403, 'rejected')
    })
    await expect(saveWithOneRetry(game, { save, wait: noWait })).resolves.toBe('failed')
    expect(save).toHaveBeenCalledTimes(1)
  })

  it('belongs only to the account that started the game and is still signed in', () => {
    expect(belongsToAccount('maria@example.org', 'maria@example.org')).toBe(true)
    expect(belongsToAccount(null, 'maria@example.org')).toBe(false) // a guest's game
    expect(belongsToAccount('maria@example.org', null)).toBe(false) // signed out meanwhile
    expect(belongsToAccount('maria@example.org', 'juan@example.org')).toBe(false)
    expect(belongsToAccount(null, null)).toBe(false)
  })

  it('every game gets a UUID, also where crypto.randomUUID is missing', () => {
    const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/
    expect(newClientGameId()).toMatch(uuid)
    const withoutRandomUUID = { getRandomValues: crypto.getRandomValues.bind(crypto) }
    expect(newClientGameId(withoutRandomUUID)).toMatch(uuid)
    expect(newClientGameId(withoutRandomUUID)).not.toBe(newClientGameId(withoutRandomUUID))
  })
})
