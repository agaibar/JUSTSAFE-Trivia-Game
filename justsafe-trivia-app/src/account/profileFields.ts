// Data minimisation (MVP, 2026-11-17): an account asks only for an email, a password and
// an optional display name. The optional photo, country and birth year are not asked for
// until the data protection review confirms they are needed (BACKLOG: GDPR). Their code
// and backend fields are kept, so turning this on brings them back without a migration.
export const EXTRA_PROFILE_FIELDS = false

// The first letter of a name, for an avatar without a photo.
export function initialOf(name: string): string {
  return (name.trim()[0] ?? '?').toLocaleUpperCase()
}
