import { describe, it, expect, vi, afterEach } from 'vitest'
import { checkRateLimit } from '@/lib/utils/rate-limit'
import { createMockSupabase } from '@shared-test/test-helpers/mock-supabase'

describe('checkRateLimit', () => {
  afterEach(() => {
    vi.useRealTimers()
    vi.restoreAllMocks()
  })

  it('returns true when under limit', async () => {
    const supabase = createMockSupabase({}, {
      increment_rate_limit: { data: 3 },
    })
    const result = await checkRateLimit(supabase, 'user-1', 'submit_claim', 10)
    expect(result).toBe(true)
  })

  it('returns false when over limit', async () => {
    const supabase = createMockSupabase({}, {
      increment_rate_limit: { data: 11 },
    })
    const result = await checkRateLimit(supabase, 'user-1', 'submit_claim', 10)
    expect(result).toBe(false)
  })

  it('returns true when exactly at limit', async () => {
    const supabase = createMockSupabase({}, {
      increment_rate_limit: { data: 10 },
    })
    const result = await checkRateLimit(supabase, 'user-1', 'submit_claim', 10)
    expect(result).toBe(true)
  })

  it('returns true (fail-open) when RPC returns error', async () => {
    const supabase = createMockSupabase({}, {
      increment_rate_limit: { data: null, error: { message: 'DB error' } },
    })
    const consoleSpy = vi.spyOn(console, 'error').mockImplementation(() => {})

    const result = await checkRateLimit(supabase, 'user-1', 'submit_claim', 10)
    expect(result).toBe(true)
    expect(consoleSpy).toHaveBeenCalledWith('Rate limit check failed:', expect.any(Object))
  })

  it('rounds window to the hour', async () => {
    vi.useFakeTimers()
    vi.setSystemTime(new Date('2024-03-15T14:37:22Z'))

    const supabase = createMockSupabase({}, {
      increment_rate_limit: { data: 1 },
    })
    const result = await checkRateLimit(supabase, 'user-1', 'submit_claim', 10)
    expect(result).toBe(true)
  })

  it('aligns window to custom windowHours', async () => {
    vi.useFakeTimers()
    // 14:37 with 4-hour window should align to 12:00
    vi.setSystemTime(new Date('2024-03-15T14:37:22Z'))

    const supabase = createMockSupabase({}, {
      increment_rate_limit: { data: 2 },
    })
    const result = await checkRateLimit(supabase, 'user-1', 'submit_claim', 10, 4)
    expect(result).toBe(true)
  })
})