import { randomInt } from 'node:crypto'

export function generateTempPassword(): string {
  const chars = 'ABCDEFGHJKMNPQRSTUVWXYZabcdefghjkmnpqrstuvwxyz23456789'
  return Array.from({ length: 12 }, () => chars[randomInt(chars.length)]).join('')
}

export type NewPasswordResult = { password: string } | { error: string }

/**
 * Validate a new-password form submission server-side. The /set-password and
 * /reset-password screens render a "Confirm password" field, but the client
 * `minLength` attribute is not a security control — re-check here.
 *
 * Lives here rather than in the `'use server'` actions module: every export of
 * a Server Action file becomes a callable endpoint and must be async, so a
 * synchronous helper does not belong there.
 */
export function readNewPassword(formData: FormData): NewPasswordResult {
  const password = (formData.get('password') as string | null) ?? ''
  const confirm = (formData.get('confirm') as string | null) ?? ''
  if (password.length < 8) return { error: 'Password must be at least 8 characters.' }
  if (password !== confirm) return { error: 'Passwords do not match.' }
  return { password }
}
