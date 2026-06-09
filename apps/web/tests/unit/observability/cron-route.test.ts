// apps/web/tests/unit/observability/cron-route.test.ts
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { NextRequest } from 'next/server'

const sendDigestMock = vi.fn()
vi.mock('@/lib/observability/send-digest', () => ({
  sendDigest: (...a: unknown[]) => sendDigestMock(...a),
}))

import { GET } from '@/app/api/cron/observability-digest/route'

function req(auth?: string) {
  return new NextRequest('https://app.example/api/cron/observability-digest', {
    headers: auth ? { authorization: auth } : {},
  })
}

beforeEach(() => {
  vi.clearAllMocks()
  process.env.CRON_SECRET = 's3cret'
  sendDigestMock.mockResolvedValue({ sent: 2, failed: 0, skipped: false })
})
afterEach(() => vi.restoreAllMocks())

describe('GET /api/cron/observability-digest', () => {
  it('401 without a token', async () => {
    const res = await GET(req())
    expect(res.status).toBe(401)
    expect(sendDigestMock).not.toHaveBeenCalled()
  })

  it('401 with wrong token', async () => {
    const res = await GET(req('Bearer nope'))
    expect(res.status).toBe(401)
  })

  it('500 when CRON_SECRET is unset', async () => {
    delete process.env.CRON_SECRET
    const res = await GET(req('Bearer s3cret'))
    expect(res.status).toBe(500)
    expect(sendDigestMock).not.toHaveBeenCalled()
  })

  it('200 with summary on correct token', async () => {
    const res = await GET(req('Bearer s3cret'))
    expect(res.status).toBe(200)
    expect(await res.json()).toEqual({ sent: 2, failed: 0, skipped: false })
  })

  it('500 when sendDigest throws', async () => {
    sendDigestMock.mockRejectedValue(new Error('PostHog down'))
    const res = await GET(req('Bearer s3cret'))
    expect(res.status).toBe(500)
    expect(await res.json()).toEqual({ error: 'Digest job failed' })
  })
})
