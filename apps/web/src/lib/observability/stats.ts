export type ScreenDwellTime = { screen_name: string; avg_seconds: number; visits: number }
export type LoadPerformanceEntry = { screen_name: string; p50_ms: number; p95_ms: number; samples: number }
export type CacheHitRate = { query_key: string; hits: number; total: number; rate: number }
export type EventCount = { event: string; count: number; trend: number }
export type ActiveUserEntry = { date: string; unique_users: number }
export type ErrorRateEntry = { date: string; errors: number; total_events: number }
export type ObservabilityStats = {
  screenDwellTimes: ScreenDwellTime[]
  loadPerformance: LoadPerformanceEntry[]
  cacheHitRates: CacheHitRate[]
  eventCounts: EventCount[]
  activeUsers: ActiveUserEntry[]
  errorRates: ErrorRateEntry[]
}

// Read env at call time (so tests can set/clear it). This module is server-only
// (Server Action + cron route); NEXT_PUBLIC_POSTHOG_HOST is read here on the
// server but carries the prefix because the same host is used client-side by
// PostHog's browser init.
function getKeys() {
  return {
    host: process.env.NEXT_PUBLIC_POSTHOG_HOST ?? 'https://us.i.posthog.com',
    apiKey: process.env.POSTHOG_PROJECT_API_KEY ?? '',
    projectId: process.env.POSTHOG_PROJECT_ID ?? '',
  }
}

async function queryPostHog(hogql: string): Promise<unknown[][]> {
  const { host, apiKey, projectId } = getKeys()
  const res = await fetch(`${host}/api/projects/${projectId}/query`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${apiKey}` },
    body: JSON.stringify({ query: { kind: 'HogQLQuery', query: hogql } }),
  })
  if (!res.ok) return []
  const json = await res.json()
  return json.results ?? []
}

export async function fetchObservabilityStats(): Promise<{ data: ObservabilityStats | null; error: string | null }> {
  const { apiKey, projectId } = getKeys()
  if (!apiKey || !projectId) return { data: null, error: null }

  try {
    const [dwellRows, loadRows, cacheRows, eventRows, activeRows, errorRows] = await Promise.all([
      queryPostHog(`
        SELECT properties.$screen_name as screen_name,
          avg(dateDiff('second', timestamp, next_timestamp)) as avg_seconds, count() as visits
        FROM (
          SELECT properties.$screen_name, timestamp,
            leadInFrame(timestamp, 1) OVER (PARTITION BY distinct_id ORDER BY timestamp) as next_timestamp
          FROM events WHERE event = '$screen' AND timestamp > now() - interval 7 day
        )
        WHERE next_timestamp IS NOT NULL GROUP BY screen_name ORDER BY visits DESC LIMIT 20
      `),
      queryPostHog(`
        SELECT properties.screen_name as screen_name,
          quantile(0.5)(toFloat64(properties.duration_ms)) as p50_ms,
          quantile(0.95)(toFloat64(properties.duration_ms)) as p95_ms, count() as samples
        FROM events WHERE event = 'screen_load_time' AND timestamp > now() - interval 7 day
        GROUP BY screen_name ORDER BY samples DESC LIMIT 20
      `),
      queryPostHog(`
        SELECT properties.query_key as query_key,
          countIf(event = 'query_cache_hit') as hits, count() as total,
          round(countIf(event = 'query_cache_hit') / count() * 100, 1) as rate
        FROM events WHERE event IN ('query_cache_hit', 'screen_load_time') AND timestamp > now() - interval 7 day
        GROUP BY query_key HAVING total > 5 ORDER BY total DESC LIMIT 20
      `),
      queryPostHog(`
        SELECT event, count() as count,
          count() - countIf(timestamp > now() - interval 7 day AND timestamp < now() - interval 3.5 day) as trend
        FROM events
        WHERE event IN ('login_success', 'login_failed', 'claim_submitted', 'claim_approved', 'claim_rejected', 'receipt_upload_failed')
          AND timestamp > now() - interval 7 day
        GROUP BY event ORDER BY count DESC
      `),
      queryPostHog(`
        SELECT toDate(timestamp) as date, count(DISTINCT distinct_id) as unique_users
        FROM events WHERE timestamp > now() - interval 7 day GROUP BY date ORDER BY date ASC
      `),
      queryPostHog(`
        SELECT toDate(timestamp) as date,
          countIf(event = 'receipt_upload_failed' OR event = 'login_failed') as errors, count() as total_events
        FROM events WHERE timestamp > now() - interval 7 day GROUP BY date ORDER BY date ASC
      `),
    ])

    return {
      data: {
        screenDwellTimes: dwellRows.map(([screen_name, avg_seconds, visits]) => ({
          screen_name: String(screen_name), avg_seconds: Number(avg_seconds), visits: Number(visits),
        })),
        loadPerformance: loadRows.map(([screen_name, p50_ms, p95_ms, samples]) => ({
          screen_name: String(screen_name), p50_ms: Number(p50_ms), p95_ms: Number(p95_ms), samples: Number(samples),
        })),
        cacheHitRates: cacheRows.map(([query_key, hits, total, rate]) => ({
          query_key: String(query_key), hits: Number(hits), total: Number(total), rate: Number(rate),
        })),
        eventCounts: eventRows.map(([event, count, trend]) => ({
          event: String(event), count: Number(count), trend: Number(trend),
        })),
        activeUsers: activeRows.map(([date, unique_users]) => ({
          date: String(date), unique_users: Number(unique_users),
        })),
        errorRates: errorRows.map(([date, errors, total_events]) => ({
          date: String(date), errors: Number(errors), total_events: Number(total_events),
        })),
      },
      error: null,
    }
  } catch (e) {
    return { data: null, error: (e as Error).message }
  }
}
