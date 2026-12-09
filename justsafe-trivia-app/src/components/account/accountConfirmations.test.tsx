// The Profile's confirmations (2026-12-09): what their buttons do. The dialog itself is
// replaced by a recorder of its buttons, so each one can be pressed without a DOM.
import type { ComponentProps, ReactNode } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import DeleteAccountDialog from '@/components/account/DeleteAccountDialog'
import SignOutDialog from '@/components/account/SignOutDialog'

type Item = { children?: ReactNode; onClick?: () => void; type?: string }
const items: Item[] = []
const dialogs: { stacked?: boolean; onOpenChange: (open: boolean) => void }[] = []

vi.mock('@/components/layout/MenuDialog', () => ({
  MenuDialog: (props: { stacked?: boolean; onOpenChange: (open: boolean) => void; children: ReactNode }) => {
    dialogs.push(props)
    return <>{props.children}</>
  },
  MenuItem: (props: ComponentProps<'button'>) => {
    items.push(props as Item)
    return null
  },
}))

beforeEach(() => {
  items.length = 0
  dialogs.length = 0
})

const press = (label: string) => items.find((i) => i.children === label)?.onClick?.()

describe('Sign out confirmation', () => {
  it('stacked over the Profile; Cancel only closes it, Sign out signs out', () => {
    const onOpenChange = vi.fn()
    const onSignOut = vi.fn()
    renderToStaticMarkup(<SignOutDialog open onOpenChange={onOpenChange} onSignOut={onSignOut} />)
    expect(dialogs[0].stacked).toBe(true)
    press('Cancel')
    expect(onOpenChange).toHaveBeenCalledWith(false)
    expect(onSignOut).not.toHaveBeenCalled()
    press('Sign out')
    expect(onSignOut).toHaveBeenCalledOnce()
  })
})

describe('Delete account confirmation', () => {
  it('stacked over the Profile; Cancel only closes it — the account stays', () => {
    const onOpenChange = vi.fn()
    const onDelete = vi.fn(async () => {})
    renderToStaticMarkup(<DeleteAccountDialog open onOpenChange={onOpenChange} onDelete={onDelete} />)
    expect(dialogs[0].stacked).toBe(true)
    press('Cancel')
    expect(onOpenChange).toHaveBeenCalledWith(false)
    expect(onDelete).not.toHaveBeenCalled()
    // Deleting is the form's submit (with the password), never a plain click handler.
    const destructive = items.find((i) => i.children === 'Delete my account')
    expect(destructive?.type).toBe('submit')
    expect(destructive?.onClick).toBeUndefined()
  })
})
