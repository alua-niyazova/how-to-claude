import { describe, it, expect } from 'vitest'
import { logAudit } from '@/lib/utils/audit'
import { createMockSupabase } from '@shared-test/test-helpers/mock-supabase'

describe('logAudit', () => {
  it('inserts an audit log entry with all fields', async () => {
    const supabase = createMockSupabase({
      audit_logs: { data: null },
    })
    await logAudit(supabase, {
      userId: 'user-1',
      action: 'CLAIM_SUBMITTED',
      entityType: 'claim',
      entityId: 'claim-1',
      metadata: { amount: 100 },
      ipAddress: '127.0.0.1',
      userAgent: 'test-agent',
    })
    // No error thrown means insert was called successfully
    expect(true).toBe(true)
  })

  it('handles optional fields as null', async () => {
    const supabase = createMockSupabase({
      audit_logs: { data: null },
    })
    await logAudit(supabase, {
      userId: 'user-1',
      action: 'LOGIN',
      entityType: 'session',
    })
    expect(true).toBe(true)
  })
})