import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@supabase/supabase-js'
import { list } from '@vercel/blob'
import { timingSafeStrEqual } from '@/lib/utils/timing-safe'

const REQUIRED_ENV_VARS = [
  'NEXT_PUBLIC_SUPABASE_URL',
  'NEXT_PUBLIC_SUPABASE_ANON_KEY',
  'SUPABASE_SERVICE_ROLE_KEY',
  'BLOB_READ_WRITE_TOKEN',
  'NEXT_PUBLIC_APP_URL',
]

type CheckResult =
  | { status: 'ok'; latency_ms: number }
  | { status: 'error'; latency_ms: number; error: string }

type EnvCheckResult =
  | { status: 'ok' }
  | { status: 'error'; missing: string[] }

async function checkDatabase(): Promise<CheckResult> {
  const start = Date.now()
  try {
    const supabase = createClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
      { auth: { autoRefreshToken: false, persistSession: false } }
    )
    const { error } = await supabase.from('expense_claims').select('id').limit(1)
    if (error) throw new Error(error.message)
    return { status: 'ok', latency_ms: Date.now() - start }
  } catch (err) {
    return { status: 'error', latency_ms: Date.now() - start, error: String(err instanceof Error ? err.message : err) }
  }
}

async function checkAuth(): Promise<CheckResult> {
  const start = Date.now()
  try {
    const res = await fetch(
      `${process.env.NEXT_PUBLIC_SUPABASE_URL}/auth/v1/health`,
      {
        signal: AbortSignal.timeout(3000),
        headers: { apikey: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY! },
      }
    )
    if (!res.ok) throw new Error(`HTTP ${res.status}`)
    return { status: 'ok', latency_ms: Date.now() - start }
  } catch (err) {
    return { status: 'error', latency_ms: Date.now() - start, error: String(err instanceof Error ? err.message : err) }
  }
}

async function checkStorage(): Promise<CheckResult> {
  const start = Date.now()
  try {
    await list({ limit: 1 })
    return { status: 'ok', latency_ms: Date.now() - start }
  } catch (err) {
    return { status: 'error', latency_ms: Date.now() - start, error: String(err instanceof Error ? err.message : err) }
  }
}

function checkEnv(): EnvCheckResult {
  const missing = REQUIRED_ENV_VARS.filter((v) => !process.env[v])
  return missing.length > 0 ? { status: 'error', missing } : { status: 'ok' }
}

export async function GET(request: NextRequest) {
  const secret = process.env.HEALTH_CHECK_SECRET
  if (secret) {
    const authHeader = request.headers.get('authorization')
    const querySecret = request.nextUrl.searchParams.get('secret')
    const provided = authHeader?.startsWith('Bearer ') ? authHeader.slice(7) : querySecret
    if (!provided || !timingSafeStrEqual(provided, secret)) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }
  }

  const envCheck = checkEnv()
  const [dbResult, authResult, storageResult] = await Promise.allSettled([
    checkDatabase(),
    checkAuth(),
    checkStorage(),
  ])

  const database = dbResult.status === 'fulfilled' ? dbResult.value : { status: 'error' as const, latency_ms: 0, error: 'Unexpected failure' }
  const auth = authResult.status === 'fulfilled' ? authResult.value : { status: 'error' as const, latency_ms: 0, error: 'Unexpected failure' }
  const storage = storageResult.status === 'fulfilled' ? storageResult.value : { status: 'error' as const, latency_ms: 0, error: 'Unexpected failure' }

  const criticalFailure = envCheck.status === 'error' || database.status === 'error' || auth.status === 'error'
  const storageFailure = storage.status === 'error'

  const overallStatus = criticalFailure ? 'error' : storageFailure ? 'degraded' : 'ok'

  return NextResponse.json(
    {
      status: overallStatus,
      timestamp: new Date().toISOString(),
      checks: { env: envCheck, database, auth, storage },
    },
    { status: criticalFailure ? 503 : 200 }
  )
}
