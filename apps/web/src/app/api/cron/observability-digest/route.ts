// apps/web/src/app/api/cron/observability-digest/route.ts
import { NextRequest, NextResponse } from 'next/server'
import { sendDigest } from '@/lib/observability/send-digest'
import { timingSafeStrEqual } from '@/lib/utils/timing-safe'

export async function GET(request: NextRequest) {
  const secret = process.env.CRON_SECRET
  if (!secret) {
    console.error('[digest] CRON_SECRET not configured; refusing to run')
    return NextResponse.json({ error: 'Not configured' }, { status: 500 })
  }

  const authHeader = request.headers.get('authorization')
  const provided = authHeader?.startsWith('Bearer ') ? authHeader.slice(7) : null
  if (!provided || !timingSafeStrEqual(provided, secret)) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  try {
    const summary = await sendDigest()
    return NextResponse.json(summary)
  } catch (e) {
    console.error('[digest] job failed', e)
    return NextResponse.json({ error: 'Digest job failed' }, { status: 500 })
  }
}
