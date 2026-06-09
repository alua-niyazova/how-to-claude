import { useQuery } from '@tanstack/react-query'
import { supabase } from '@/lib/supabase'

export type MobileObservabilityStats = {
  eventCounts: { event: string; count: number }[]
  loadPerformance: { screen_name: string; p50_ms: number; p95_ms: number; samples: number }[]
  activeUsers: { date: string; unique_users: number }[]
}

export function useObservabilityStats() {
  return useQuery({
    queryKey: ['observability'],
    queryFn: async (): Promise<MobileObservabilityStats | null> => {
      const { data: { session } } = await supabase.auth.getSession()
      if (!session) throw new Error('Not authenticated')

      const base = process.env.EXPO_PUBLIC_API_BASE_URL
      if (!base) throw new Error('EXPO_PUBLIC_API_BASE_URL not set')

      // Hard timeout — without it, an unreachable API_BASE_URL (e.g. dev
      // server's Mac IP changed) leaves the screen on "Loading…" forever.
      const controller = new AbortController()
      const timer = setTimeout(() => controller.abort(), 10_000)
      try {
        const res = await fetch(`${base}/api/observability`, {
          headers: { Authorization: `Bearer ${session.access_token}` },
          signal: controller.signal,
        })
        if (!res.ok) throw new Error(`HTTP ${res.status}`)
        const json = await res.json()
        return json.data ?? null
      } catch (err) {
        if (err instanceof Error && err.name === 'AbortError') {
          throw new Error(`Request timed out — server unreachable at ${base}`)
        }
        throw err
      } finally {
        clearTimeout(timer)
      }
    },
    retry: false,
    staleTime: 5 * 60 * 1000,
  })
}
