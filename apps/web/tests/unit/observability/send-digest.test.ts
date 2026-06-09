import { describe, it, expect, vi, beforeEach } from 'vitest'

process.env.NEXT_PUBLIC_APP_URL = 'https://app.example'

const fetchStatsMock = vi.fn()
const resolveRecipientsMock = vi.fn()
const sendEmailMock = vi.fn()

vi.mock('@/lib/observability/stats', () => ({
  fetchObservabilityStats: (...a: unknown[]) => fetchStatsMock(...a),
}))
vi.mock('@/lib/observability/recipients', () => ({
  resolveDigestRecipients: (...a: unknown[]) => resolveRecipientsMock(...a),
}))
vi.mock('@/lib/observability/resend', () => ({
  sendEmail: (...a: unknown[]) => sendEmailMock(...a),
}))

import { sendDigest } from '@/lib/observability/send-digest'

const fullStats = {
  screenDwellTimes: [], loadPerformance: [], cacheHitRates: [],
  eventCounts: [], activeUsers: [], errorRates: [],
}

beforeEach(() => {
  vi.clearAllMocks()
  sendEmailMock.mockResolvedValue(undefined)
})

describe('sendDigest', () => {
  it('skips when stats data is null', async () => {
    fetchStatsMock.mockResolvedValue({ data: null, error: null })
    const res = await sendDigest()
    expect(res).toEqual({ sent: 0, failed: 0, skipped: true })
    expect(sendEmailMock).not.toHaveBeenCalled()
  })

  it('skips when there are no recipients', async () => {
    fetchStatsMock.mockResolvedValue({ data: fullStats, error: null })
    resolveRecipientsMock.mockResolvedValue([])
    const res = await sendDigest()
    expect(res).toEqual({ sent: 0, failed: 0, skipped: true })
    expect(sendEmailMock).not.toHaveBeenCalled()
  })

  it('sends one email per recipient and counts successes', async () => {
    fetchStatsMock.mockResolvedValue({ data: fullStats, error: null })
    resolveRecipientsMock.mockResolvedValue([
      { id: 'u1', email: 'a@co.hk' }, { id: 'u2', email: 'b@co.hk' },
    ])
    const res = await sendDigest()
    expect(sendEmailMock).toHaveBeenCalledTimes(2)
    expect(sendEmailMock).toHaveBeenNthCalledWith(1, expect.objectContaining({ to: 'a@co.hk' }))
    expect(sendEmailMock).toHaveBeenNthCalledWith(2, expect.objectContaining({ to: 'b@co.hk' }))
    expect(res).toEqual({ sent: 2, failed: 0, skipped: false })
  })

  it('continues past a failed recipient', async () => {
    fetchStatsMock.mockResolvedValue({ data: fullStats, error: null })
    resolveRecipientsMock.mockResolvedValue([
      { id: 'u1', email: 'a@co.hk' }, { id: 'u2', email: 'b@co.hk' },
    ])
    sendEmailMock.mockRejectedValueOnce(new Error('bounce'))
    const res = await sendDigest()
    expect(res).toEqual({ sent: 1, failed: 1, skipped: false })
  })
})
