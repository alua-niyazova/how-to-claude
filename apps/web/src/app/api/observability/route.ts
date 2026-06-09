import { NextResponse } from 'next/server'
import { getSupabaseUserFromRequest } from '@/lib/supabase/api-auth'
import { hasPermission } from '@expense/shared/permissions'

const POSTHOG_HOST = process.env.NEXT_PUBLIC_POSTHOG_HOST ?? 'https://us.i.posthog.com'
const API_KEY = process.env.POSTHOG_PROJECT_API_KEY ?? ''
const PROJECT_ID = process.env.POSTHOG_PROJECT_ID ?? ''

async function queryPostHog(hogql: string): Promise<unknown[][]> {
  const res = await fetch(`${POSTHOG_HOST}/api/projects/${PROJECT_ID}/query`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${API_KEY}`,
    },
    body: JSON.stringify({ query: { kind: 'HogQLQuery', query: hogql } }),
  })
  if (!res.ok) return []
  const json = await res.json()
  return json.results ?? []
}

export async function GET(req: Request) {
  try {
    const { user } = await getSupabaseUserFromRequest(req)
    if (!hasPermission(user, 'USER_MANAGE')) {
      return NextResponse.json({ data: null, error: 'Forbidden' }, { status: 403 })
    }
  } catch {
    return NextResponse.json({ data: null, error: 'Unauthenticated' }, { status: 401 })
  }

  if (!API_KEY || !PROJECT_ID) {
    return NextResponse.json({ data: null, error: null })
  }

  try {
    const [eventRows, loadRows, activeRows] = await Promise.all([
      queryPostHog(`
        SELECT event, count() as count
        FROM events
        WHERE event IN ('login_success','login_failed','claim_submitted','claim_approved','claim_rejected','receipt_upload_failed')
          AND timestamp > now() - interval 7 day
        GROUP BY event ORDER BY count DESC
      `),
      queryPostHog(`
        SELECT properties.screen_name as screen_name,
          quantile(0.5)(toFloat64(properties.duration_ms)) as p50_ms,
          quantile(0.95)(toFloat64(properties.duration_ms)) as p95_ms,
          count() as samples
        FROM events WHERE event = 'screen_load_time' AND timestamp > now() - interval 7 day
        GROUP BY screen_name ORDER BY samples DESC LIMIT 10
      `),
      queryPostHog(`
        SELECT toDate(timestamp) as date, count(DISTINCT distinct_id) as unique_users
        FROM events WHERE timestamp > now() - interval 7 day
        GROUP BY date ORDER BY date ASC
      `),
    ])

    return NextResponse.json({
      data: {
        eventCounts: eventRows.map(([event, count]) => ({ event: String(event), count: Number(count) })),
        loadPerformance: loadRows.map(([s, p50, p95, n]) => ({ screen_name: String(s), p50_ms: Number(p50), p95_ms: Number(p95), samples: Number(n) })),
        activeUsers: activeRows.map(([date, users]) => ({ date: String(date), unique_users: Number(users) })),
      },
      error: null,
    })
  } catch (e) {
    // Log the real error (often a PostHog/HogQL failure) server-side; return a
    // generic message so internal details aren't exposed to the client.
    console.error('[observability]', e)
    return NextResponse.json({ data: null, error: 'Failed to load analytics' }, { status: 500 })
  }
}
