import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'

process.env.POSTHOG_PROJECT_API_KEY = 'phk_test'
process.env.POSTHOG_PROJECT_ID = '1'
process.env.NEXT_PUBLIC_POSTHOG_HOST = 'https://us.i.posthog.com'

const requirePermissionMock = vi.fn()
vi.mock('@/lib/auth/permissions', () => ({
  requirePermission: (...args: unknown[]) => requirePermissionMock(...args),
}))

import { fetchObservabilityStats } from '@/lib/observability/stats'
import { getObservabilityStats } from '@/app/actions/observability'

beforeEach(() => {
  vi.clearAllMocks()
  requirePermissionMock.mockResolvedValue(undefined)
})
afterEach(() => vi.restoreAllMocks())

describe('fetchObservabilityStats', () => {
  it('returns null data when PostHog env is missing', async () => {
    const prevKey = process.env.POSTHOG_PROJECT_API_KEY
    delete process.env.POSTHOG_PROJECT_API_KEY
    const res = await fetchObservabilityStats()
    expect(res).toEqual({ data: null, error: null })
    process.env.POSTHOG_PROJECT_API_KEY = prevKey
  })

  it('maps PostHog rows into typed stats', async () => {
    // Six Promise.all queries in order: screenDwellTimes, loadPerformance,
    // cacheHitRates, eventCounts, activeUsers, errorRates.
    const rowsByCall = [
      [['home', 12.5, 3]],                  // screenDwellTimes: screen_name, avg_seconds, visits
      [['dashboard', 100, 200, 9]],          // loadPerformance: screen_name, p50_ms, p95_ms, samples
      [['claims', 8, 10, 80.0]],             // cacheHitRates: query_key, hits, total, rate
      [['claim_submitted', 5, 2]],           // eventCounts: event, count, trend
      [['2026-06-01', 12]],                  // activeUsers: date, unique_users
      [['2026-06-01', 1, 50]],              // errorRates: date, errors, total_events
    ]
    let call = 0
    vi.stubGlobal('fetch', vi.fn().mockImplementation(() =>
      Promise.resolve({ ok: true, json: () => Promise.resolve({ results: rowsByCall[call++] }) }),
    ))
    const res = await fetchObservabilityStats()
    expect(res.error).toBeNull()
    expect(res.data?.screenDwellTimes[0]).toEqual({ screen_name: 'home', avg_seconds: 12.5, visits: 3 })
    expect(res.data?.loadPerformance[0].p95_ms).toBe(200)
    expect(res.data?.cacheHitRates[0].rate).toBe(80)
    expect(res.data?.eventCounts[0].event).toBe('claim_submitted')
    expect(res.data?.activeUsers[0].unique_users).toBe(12)
    expect(res.data?.errorRates[0].total_events).toBe(50)
    vi.unstubAllGlobals()
  })
})

describe('getObservabilityStats', () => {
  it('returns the permission error when requirePermission throws', async () => {
    requirePermissionMock.mockRejectedValueOnce(new Error('Forbidden'))
    const res = await getObservabilityStats()
    expect(res).toEqual({ data: null, error: 'Forbidden' })
  })
})
