import { describe, it, expect, vi, beforeEach } from 'vitest'
import { createMockSupabase } from '@shared-test/test-helpers/mock-supabase'

/**
 * Regression tests for migration 00011_audit_triggers.sql + the Server-Action
 * de-duplication that landed in the same commit.
 *
 * The database trigger now writes exactly one audit_logs row per row-CRUD on
 * categories/departments/policy_rules/users. The Server Actions must NOT also
 * write audit_logs for those same mutations — otherwise we double-write.
 *
 * Each test mocks `requirePermission` to return a wrapped supabase whose
 * `from` is a spy. After the Server Action runs, we assert the spy was never
 * called with `'audit_logs'`. If someone re-adds a `logAudit(...)` call for
 * one of the de-duplicated mutations, these tests will fail loud.
 *
 * The two surviving logAudit calls (updateUser USER_ROLES_UPDATED gated on
 * actual role change, bulkImportUsers USER_IMPORTED summary) are not tested
 * here — they wrap user_roles mutations and bulk-import summaries, which the
 * trigger cannot see, so they intentionally stay.
 */

type SpyFrom = ReturnType<typeof vi.fn>

function wrap(supabase: ReturnType<typeof createMockSupabase>): {
  supabase: ReturnType<typeof createMockSupabase>
  fromSpy: SpyFrom
} {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const originalFrom = (supabase.from as any).bind(supabase)
  const fromSpy = vi.fn((table: string) => originalFrom(table))
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  ;(supabase as any).from = fromSpy
  return { supabase, fromSpy }
}

const mockActor = { id: 'actor-1', supabase_auth_id: 'auth-1', department_id: 'dept-1' }

vi.mock('@/lib/auth/permissions', () => ({
  requirePermission: vi.fn(),
}))

describe('audit-trigger de-duplication (migration 00011)', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('createCategory does not write to audit_logs (the trigger does)', async () => {
    const { supabase, fromSpy } = wrap(createMockSupabase())
    const { requirePermission } = await import('@/lib/auth/permissions')
    vi.mocked(requirePermission).mockResolvedValue({ supabase, user: {} as never, actor: mockActor })

    const { createCategory } = await import('@/app/actions/categories')
    const fd = new FormData()
    fd.set('name', 'Travel')
    fd.set('description', '')
    await createCategory(null, fd)

    expect(fromSpy).toHaveBeenCalledWith('categories')
    expect(fromSpy).not.toHaveBeenCalledWith('audit_logs')
  })

  it('updateCategory does not write to audit_logs', async () => {
    const { supabase, fromSpy } = wrap(createMockSupabase())
    const { requirePermission } = await import('@/lib/auth/permissions')
    vi.mocked(requirePermission).mockResolvedValue({ supabase, user: {} as never, actor: mockActor })

    const { updateCategory } = await import('@/app/actions/categories')
    const fd = new FormData()
    fd.set('id', 'cat-1')
    fd.set('name', 'Travel renamed')
    fd.set('description', '')
    await updateCategory(null, fd)

    expect(fromSpy).not.toHaveBeenCalledWith('audit_logs')
  })

  it('deactivateCategory does not write to audit_logs', async () => {
    const { supabase, fromSpy } = wrap(createMockSupabase())
    const { requirePermission } = await import('@/lib/auth/permissions')
    vi.mocked(requirePermission).mockResolvedValue({ supabase, user: {} as never, actor: mockActor })

    const { deactivateCategory } = await import('@/app/actions/categories')
    await deactivateCategory('cat-1')

    expect(fromSpy).not.toHaveBeenCalledWith('audit_logs')
  })

  it('createDepartment does not write to audit_logs', async () => {
    const { supabase, fromSpy } = wrap(createMockSupabase())
    const { requirePermission } = await import('@/lib/auth/permissions')
    vi.mocked(requirePermission).mockResolvedValue({ supabase, user: {} as never, actor: mockActor })

    const { createDepartment } = await import('@/app/actions/departments')
    const fd = new FormData()
    fd.set('name', 'Engineering')
    await createDepartment(null, fd)

    expect(fromSpy).toHaveBeenCalledWith('departments')
    expect(fromSpy).not.toHaveBeenCalledWith('audit_logs')
  })

  it('deactivateDepartment does not write to audit_logs', async () => {
    const { supabase, fromSpy } = wrap(createMockSupabase())
    const { requirePermission } = await import('@/lib/auth/permissions')
    vi.mocked(requirePermission).mockResolvedValue({ supabase, user: {} as never, actor: mockActor })

    const { deactivateDepartment } = await import('@/app/actions/departments')
    await deactivateDepartment('dept-1')

    expect(fromSpy).not.toHaveBeenCalledWith('audit_logs')
  })

  it('createPolicyRule does not write to audit_logs', async () => {
    const { supabase, fromSpy } = wrap(createMockSupabase({
      policy_rules: { data: { id: 'p1' }, error: null },
    }))
    const { requirePermission } = await import('@/lib/auth/permissions')
    vi.mocked(requirePermission).mockResolvedValue({ supabase, user: {} as never, actor: mockActor })

    const { createPolicyRule } = await import('@/app/actions/policy-rules')
    const fd = new FormData()
    fd.set('name', 'Travel cap')
    fd.set('type', 'MONTHLY_LIMIT')
    fd.set('category_id', '__all__')
    fd.set('department_id', '__all__')
    fd.set('max_amount', '500')
    await createPolicyRule(null, fd)

    expect(fromSpy).toHaveBeenCalledWith('policy_rules')
    expect(fromSpy).not.toHaveBeenCalledWith('audit_logs')
  })

  it('updatePolicyRule does not write to audit_logs', async () => {
    const { supabase, fromSpy } = wrap(createMockSupabase())
    const { requirePermission } = await import('@/lib/auth/permissions')
    vi.mocked(requirePermission).mockResolvedValue({ supabase, user: {} as never, actor: mockActor })

    const { updatePolicyRule } = await import('@/app/actions/policy-rules')
    const fd = new FormData()
    fd.set('id', 'p1')
    fd.set('name', 'Travel cap')
    fd.set('type', 'MONTHLY_LIMIT')
    fd.set('category_id', '__all__')
    fd.set('department_id', '__all__')
    fd.set('max_amount', '500')
    await updatePolicyRule(null, fd)

    expect(fromSpy).not.toHaveBeenCalledWith('audit_logs')
  })

  it('deactivatePolicyRule does not write to audit_logs', async () => {
    const { supabase, fromSpy } = wrap(createMockSupabase())
    const { requirePermission } = await import('@/lib/auth/permissions')
    vi.mocked(requirePermission).mockResolvedValue({ supabase, user: {} as never, actor: mockActor })

    const { deactivatePolicyRule } = await import('@/app/actions/policy-rules')
    await deactivatePolicyRule('p1')

    expect(fromSpy).not.toHaveBeenCalledWith('audit_logs')
  })
})
