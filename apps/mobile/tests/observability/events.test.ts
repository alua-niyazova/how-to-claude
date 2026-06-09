process.env.EXPO_PUBLIC_SUPABASE_URL = 'https://test.supabase.co'
process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY = 'test-key'
process.env.EXPO_PUBLIC_POSTHOG_API_KEY = ''

const mockCaptureEvent = jest.fn()
jest.mock('@/lib/observability/posthog', () => ({
  captureEvent: mockCaptureEvent,
}))

const {
  trackLoginSuccess,
  trackLoginFailed,
  trackClaimSubmitted,
  trackClaimApproved,
  trackClaimRejected,
  trackReceiptUploadFailed,
  trackScreenLoadTime,
  trackQueryCacheHit,
  trackApiCallDuration,
} = require('@/lib/observability/events')

describe('observability events', () => {
  beforeEach(() => mockCaptureEvent.mockClear())

  it('trackLoginSuccess fires with platform=mobile', () => {
    trackLoginSuccess()
    expect(mockCaptureEvent).toHaveBeenCalledWith('login_success', { platform: 'mobile' })
  })

  it('trackLoginFailed includes reason', () => {
    trackLoginFailed('Invalid credentials')
    expect(mockCaptureEvent).toHaveBeenCalledWith('login_failed', {
      reason: 'Invalid credentials',
      platform: 'mobile',
    })
  })

  it('trackClaimSubmitted buckets amounts correctly', () => {
    trackClaimSubmitted({ amount: 50, hasReceipt: true, category: 'meals' })
    expect(mockCaptureEvent).toHaveBeenCalledWith('claim_submitted', expect.objectContaining({
      amount_bucket: '<100',
    }))

    mockCaptureEvent.mockClear()
    trackClaimSubmitted({ amount: 250, hasReceipt: false, category: 'transport' })
    expect(mockCaptureEvent).toHaveBeenCalledWith('claim_submitted', expect.objectContaining({
      amount_bucket: '100-500',
    }))

    mockCaptureEvent.mockClear()
    trackClaimSubmitted({ amount: 750, hasReceipt: true, category: 'travel' })
    expect(mockCaptureEvent).toHaveBeenCalledWith('claim_submitted', expect.objectContaining({
      amount_bucket: '500-1000',
    }))

    mockCaptureEvent.mockClear()
    trackClaimSubmitted({ amount: 3000, hasReceipt: true, category: 'equipment' })
    expect(mockCaptureEvent).toHaveBeenCalledWith('claim_submitted', expect.objectContaining({
      amount_bucket: '1000-5000',
    }))

    mockCaptureEvent.mockClear()
    trackClaimSubmitted({ amount: 6000, hasReceipt: true, category: 'equipment' })
    expect(mockCaptureEvent).toHaveBeenCalledWith('claim_submitted', expect.objectContaining({
      amount_bucket: '>5000',
    }))
  })

  it('trackClaimApproved fires with role=manager', () => {
    trackClaimApproved()
    expect(mockCaptureEvent).toHaveBeenCalledWith('claim_approved', { role: 'manager', platform: 'mobile' })
  })

  it('trackClaimRejected fires with role=manager', () => {
    trackClaimRejected()
    expect(mockCaptureEvent).toHaveBeenCalledWith('claim_rejected', { role: 'manager', platform: 'mobile' })
  })

  it('trackReceiptUploadFailed includes reason and optional metadata', () => {
    trackReceiptUploadFailed('HTTP 413', 5000000, 'image/jpeg')
    expect(mockCaptureEvent).toHaveBeenCalledWith('receipt_upload_failed', expect.objectContaining({
      reason: 'HTTP 413',
      platform: 'mobile',
    }))
  })

  it('trackScreenLoadTime includes screen name and duration', () => {
    trackScreenLoadTime('my-claims', 450)
    expect(mockCaptureEvent).toHaveBeenCalledWith('screen_load_time', {
      screen_name: 'my-claims',
      duration_ms: 450,
      platform: 'mobile',
    })
  })

  it('trackQueryCacheHit includes query key', () => {
    trackQueryCacheHit('claims.mine')
    expect(mockCaptureEvent).toHaveBeenCalledWith('query_cache_hit', {
      query_key: 'claims.mine',
      platform: 'mobile',
    })
  })

  it('trackApiCallDuration includes endpoint, duration, and status', () => {
    trackApiCallDuration('/api/upload', 1200, 200)
    expect(mockCaptureEvent).toHaveBeenCalledWith('api_call_duration', {
      endpoint: '/api/upload',
      duration_ms: 1200,
      status: 200,
      platform: 'mobile',
    })
  })
})
