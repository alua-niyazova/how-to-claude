'use server'

import { requirePermission } from '@/lib/auth/permissions'
import { fetchObservabilityStats } from '@/lib/observability/stats'

export type {
  ScreenDwellTime, LoadPerformanceEntry, CacheHitRate,
  EventCount, ActiveUserEntry, ErrorRateEntry, ObservabilityStats,
} from '@/lib/observability/stats'

import type { ObservabilityStats } from '@/lib/observability/stats'

export async function getObservabilityStats(): Promise<{ data: ObservabilityStats | null; error: string | null }> {
  try {
    await requirePermission('USER_MANAGE')
  } catch (e) {
    return { data: null, error: (e as Error).message }
  }
  return fetchObservabilityStats()
}
