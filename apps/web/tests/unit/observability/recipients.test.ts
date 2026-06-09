import { describe, it, expect, vi, beforeEach } from 'vitest'

// Chainable Supabase query-builder mock. Each `.from(table)` returns a builder
// whose terminal call resolves to the queued result for that table.
const results: Record<string, { data: unknown; error?: unknown }> = {}
function builder(table: string) {
  const b: Record<string, unknown> = {}
  for (const m of ['select', 'eq', 'in', 'order']) {
    b[m] = vi.fn(() => b)
  }
  // Make the builder awaitable: it resolves to the queued result.
  ;(b as { then: unknown }).then = (resolve: (v: unknown) => void) =>
    resolve(results[table])
  return b
}
const adminMock = { from: vi.fn((t: string) => builder(t)) }
vi.mock('@/lib/supabase/admin', () => ({ createAdminClient: () => adminMock }))

import { resolveDigestRecipients } from '@/lib/observability/recipients'

beforeEach(() => {
  vi.clearAllMocks()
  for (const k of Object.keys(results)) delete results[k]
})

describe('resolveDigestRecipients', () => {
  it('returns deduped active USER_MANAGE holders with email', async () => {
    results['role_permissions'] = { data: [{ role_id: 'r1' }] }
    results['user_roles'] = { data: [{ user_id: 'u1' }, { user_id: 'u1' }, { user_id: 'u2' }] }
    results['users'] = { data: [
      { id: 'u1', email: 'admin1@co.hk' },
      { id: 'u2', email: 'admin2@co.hk' },
    ] }
    const out = await resolveDigestRecipients()
    expect(out).toEqual([
      { id: 'u1', email: 'admin1@co.hk' },
      { id: 'u2', email: 'admin2@co.hk' },
    ])
  })

  it('returns [] when no role grants USER_MANAGE', async () => {
    results['role_permissions'] = { data: [] }
    expect(await resolveDigestRecipients()).toEqual([])
  })

  it('drops rows with no email', async () => {
    results['role_permissions'] = { data: [{ role_id: 'r1' }] }
    results['user_roles'] = { data: [{ user_id: 'u1' }] }
    results['users'] = { data: [{ id: 'u1', email: '' }] }
    expect(await resolveDigestRecipients()).toEqual([])
  })

  it('returns [] and logs when a query errors (does not throw)', async () => {
    const errSpy = vi.spyOn(console, 'error').mockImplementation(() => {})
    results['role_permissions'] = { data: [{ role_id: 'r1' }] }
    results['user_roles'] = { data: [{ user_id: 'u1' }] }
    results['users'] = { data: null, error: { message: 'DB timeout' } }
    expect(await resolveDigestRecipients()).toEqual([])
    expect(errSpy).toHaveBeenCalled()
    errSpy.mockRestore()
  })
})
