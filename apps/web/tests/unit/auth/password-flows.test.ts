import { describe, it, expect, vi, beforeEach } from 'vitest'

vi.mock('next/navigation', () => ({
  redirect: vi.fn((url: string) => {
    const err = new Error(`NEXT_REDIRECT;${url}`)
    ;(err as Error & { digest?: string }).digest = `NEXT_REDIRECT;replace;${url};307`
    throw err
  }),
}))

const supabaseMock = {
  auth: {
    updateUser: vi.fn(),
    refreshSession: vi.fn(),
  },
}

const adminMock = {
  auth: {
    admin: {
      updateUserById: vi.fn(),
    },
  },
}

vi.mock('@/lib/supabase/server', () => ({
  createClient: vi.fn(async () => supabaseMock),
}))

vi.mock('@/lib/supabase/admin', () => ({
  createAdminClient: vi.fn(() => adminMock),
}))

import { setPassword, resetPassword } from '@/app/actions/auth'
import { readNewPassword } from '@/lib/utils/password'

beforeEach(() => {
  vi.clearAllMocks()
  supabaseMock.auth.updateUser.mockResolvedValue({
    data: { user: { id: 'auth-user-1' } },
    error: null,
  })
  supabaseMock.auth.refreshSession.mockResolvedValue({ data: null, error: null })
  adminMock.auth.admin.updateUserById.mockResolvedValue({ data: null, error: null })
})

function formData(fields: Record<string, string>) {
  const f = new FormData()
  for (const [k, v] of Object.entries(fields)) f.append(k, v)
  return f
}

describe('readNewPassword', () => {
  it('rejects passwords shorter than 8 characters', () => {
    expect(readNewPassword(formData({ password: 'short', confirm: 'short' }))).toEqual({
      error: 'Password must be at least 8 characters.',
    })
  })

  it('rejects when password and confirm do not match', () => {
    expect(readNewPassword(formData({ password: 'newpw1234', confirm: 'different1' }))).toEqual({
      error: 'Passwords do not match.',
    })
  })

  it('rejects when confirm is missing', () => {
    expect(readNewPassword(formData({ password: 'newpw1234' }))).toEqual({
      error: 'Passwords do not match.',
    })
  })

  it('returns the password when valid and matching', () => {
    expect(readNewPassword(formData({ password: 'newpw1234', confirm: 'newpw1234' }))).toEqual({
      password: 'newpw1234',
    })
  })
})

describe('setPassword', () => {
  it('clears requiresPasswordChange in app_metadata, refreshes session, then redirects', async () => {
    await expect(
      setPassword(null, formData({ password: 'newpw1234', confirm: 'newpw1234' }))
    ).rejects.toThrow(/NEXT_REDIRECT/)

    expect(supabaseMock.auth.updateUser).toHaveBeenCalledWith({ password: 'newpw1234' })
    expect(adminMock.auth.admin.updateUserById).toHaveBeenCalledWith('auth-user-1', {
      app_metadata: { requiresPasswordChange: null },
    })
    expect(supabaseMock.auth.refreshSession).toHaveBeenCalled()
  })

  it('returns a validation error and never calls Supabase when confirm mismatches', async () => {
    const result = await setPassword(null, formData({ password: 'newpw1234', confirm: 'nope' }))
    expect(result).toEqual({ error: 'Passwords do not match.' })
    expect(supabaseMock.auth.updateUser).not.toHaveBeenCalled()
  })

  it('returns the error when updateUser fails (no admin or refresh call)', async () => {
    supabaseMock.auth.updateUser.mockResolvedValueOnce({ data: null, error: { message: 'Password too weak' } })

    const result = await setPassword(null, formData({ password: 'newpw1234', confirm: 'newpw1234' }))

    expect(result).toEqual({ error: 'Password too weak' })
    expect(adminMock.auth.admin.updateUserById).not.toHaveBeenCalled()
    expect(supabaseMock.auth.refreshSession).not.toHaveBeenCalled()
  })

  it('returns the error when clearing requiresPasswordChange fails (no redirect)', async () => {
    adminMock.auth.admin.updateUserById.mockResolvedValueOnce({ data: null, error: { message: 'meta write failed' } })

    const result = await setPassword(null, formData({ password: 'newpw1234', confirm: 'newpw1234' }))

    expect(result).toEqual({ error: 'meta write failed' })
    expect(supabaseMock.auth.refreshSession).not.toHaveBeenCalled()
  })
})

describe('resetPassword', () => {
  it('clears requiresPasswordChange in app_metadata, refreshes session, then redirects', async () => {
    await expect(
      resetPassword(null, formData({ password: 'newpw1234', confirm: 'newpw1234' }))
    ).rejects.toThrow(/NEXT_REDIRECT/)

    expect(supabaseMock.auth.updateUser).toHaveBeenCalledWith({ password: 'newpw1234' })
    expect(adminMock.auth.admin.updateUserById).toHaveBeenCalledWith('auth-user-1', {
      app_metadata: { requiresPasswordChange: null },
    })
    expect(supabaseMock.auth.refreshSession).toHaveBeenCalled()
  })

  it('returns a validation error and never calls Supabase when password is too short', async () => {
    const result = await resetPassword(null, formData({ password: 'short', confirm: 'short' }))
    expect(result).toEqual({ error: 'Password must be at least 8 characters.' })
    expect(supabaseMock.auth.updateUser).not.toHaveBeenCalled()
  })

  it('returns the error when updateUser fails', async () => {
    supabaseMock.auth.updateUser.mockResolvedValueOnce({ data: null, error: { message: 'Token expired' } })

    const result = await resetPassword(null, formData({ password: 'newpw1234', confirm: 'newpw1234' }))

    expect(result).toEqual({ error: 'Token expired' })
    expect(adminMock.auth.admin.updateUserById).not.toHaveBeenCalled()
  })
})
