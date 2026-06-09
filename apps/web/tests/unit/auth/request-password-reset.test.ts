import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'

// requestPasswordReset reads NEXT_PUBLIC_APP_URL at call time to build redirectTo.
process.env.NEXT_PUBLIC_APP_URL = 'http://localhost:3000'

const supabaseMock = {
  auth: {
    resetPasswordForEmail: vi.fn(),
  },
}

vi.mock('@/lib/supabase/server', () => ({
  createClient: vi.fn(async () => supabaseMock),
}))
vi.mock('@/lib/supabase/admin', () => ({
  createAdminClient: vi.fn(() => ({})),
}))

import { requestPasswordReset } from '@/app/actions/auth'

function formData(fields: Record<string, string>) {
  const f = new FormData()
  for (const [k, v] of Object.entries(fields)) f.append(k, v)
  return f
}

beforeEach(() => {
  vi.clearAllMocks()
})

// Restore any console spies even if a test throws before its own mockRestore.
afterEach(() => {
  vi.restoreAllMocks()
})

describe('requestPasswordReset', () => {
  it('returns generic success when Supabase accepts the request', async () => {
    supabaseMock.auth.resetPasswordForEmail.mockResolvedValueOnce({ data: {}, error: null })
    const result = await requestPasswordReset(null, formData({ email: 'real@company.hk' }))
    expect(result).toEqual({ success: true })
  })

  it('returns the SAME generic success when Supabase errors (no enumeration / no raw message)', async () => {
    const spy = vi.spyOn(console, 'error').mockImplementation(() => {})
    supabaseMock.auth.resetPasswordForEmail.mockResolvedValueOnce({
      data: null,
      error: { message: 'User not found in auth.users' },
    })
    const result = await requestPasswordReset(null, formData({ email: 'ghost@company.hk' }))
    expect(result).toEqual({ success: true })
    expect(JSON.stringify(result)).not.toContain('not found')
    // Assert the real error is actually logged (with content), so dropping the
    // error argument would fail the test.
    expect(spy).toHaveBeenCalledWith(
      '[requestPasswordReset]',
      expect.objectContaining({ message: 'User not found in auth.users' })
    )
  })

  it('passes the callback redirectTo with next=/reset-password', async () => {
    supabaseMock.auth.resetPasswordForEmail.mockResolvedValueOnce({ data: {}, error: null })
    await requestPasswordReset(null, formData({ email: 'real@company.hk' }))
    expect(supabaseMock.auth.resetPasswordForEmail).toHaveBeenCalledWith('real@company.hk', {
      redirectTo: 'http://localhost:3000/api/auth/callback?next=/reset-password',
    })
  })
})
