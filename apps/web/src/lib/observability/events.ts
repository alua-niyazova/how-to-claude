import posthog from 'posthog-js'

type AmountBucket = '<100' | '100-500' | '500-1000' | '1000-5000' | '>5000'

function bucketAmount(amount: number): AmountBucket {
  if (amount < 100) return '<100'
  if (amount < 500) return '100-500'
  if (amount < 1000) return '500-1000'
  if (amount < 5000) return '1000-5000'
  return '>5000'
}

function capture(event: string, properties?: Record<string, unknown>) {
  if (posthog.__loaded) {
    posthog.capture(event, properties)
  }
}

export function trackLoginSuccess() {
  capture('login_success', { platform: 'web' })
}

export function trackLoginFailed(reason: string) {
  capture('login_failed', { reason, platform: 'web' })
}

export function trackClaimSubmitted(opts: {
  amount: number
  hasReceipt: boolean
  category: string
}) {
  capture('claim_submitted', {
    amount_bucket: bucketAmount(opts.amount),
    has_receipt: opts.hasReceipt,
    category: opts.category,
    platform: 'web',
  })
}

export function trackClaimApproved() {
  capture('claim_approved', { role: 'manager', platform: 'web' })
}

export function trackClaimRejected() {
  capture('claim_rejected', { role: 'manager', platform: 'web' })
}

export function trackReceiptUploadFailed(reason: string, fileSize?: number, mime?: string) {
  capture('receipt_upload_failed', { reason, file_size: fileSize, mime, platform: 'web' })
}

export function trackScreenLoadTime(screenName: string, durationMs: number) {
  capture('screen_load_time', {
    screen_name: screenName,
    duration_ms: durationMs,
    platform: 'web',
  })
}

export function trackQueryCacheHit(queryKey: string) {
  capture('query_cache_hit', {
    query_key: queryKey,
    platform: 'web',
  })
}

export function trackApiCallDuration(endpoint: string, durationMs: number, status: number) {
  capture('api_call_duration', {
    endpoint,
    duration_ms: durationMs,
    status,
    platform: 'web',
  })
}
