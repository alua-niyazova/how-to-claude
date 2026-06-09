import { captureEvent } from './posthog'

type AmountBucket = '<100' | '100-500' | '500-1000' | '1000-5000' | '>5000'

function bucketAmount(amount: number): AmountBucket {
  if (amount < 100) return '<100'
  if (amount < 500) return '100-500'
  if (amount < 1000) return '500-1000'
  if (amount < 5000) return '1000-5000'
  return '>5000'
}

export function trackLoginSuccess() {
  captureEvent('login_success', { platform: 'mobile' })
}

export function trackLoginFailed(reason: string) {
  captureEvent('login_failed', { reason, platform: 'mobile' })
}

export function trackClaimSubmitted(opts: {
  amount: number
  hasReceipt: boolean
  category: string
}) {
  captureEvent('claim_submitted', {
    amount_bucket: bucketAmount(opts.amount),
    has_receipt: opts.hasReceipt,
    category: opts.category,
    platform: 'mobile',
  })
}

export function trackClaimApproved() {
  captureEvent('claim_approved', { role: 'manager', platform: 'mobile' })
}

export function trackClaimRejected() {
  captureEvent('claim_rejected', { role: 'manager', platform: 'mobile' })
}

export function trackReceiptUploadFailed(reason: string, fileSize?: number, mime?: string) {
  captureEvent('receipt_upload_failed', {
    reason,
    ...(fileSize !== undefined ? { file_size: fileSize } : {}),
    ...(mime !== undefined ? { mime } : {}),
    platform: 'mobile',
  })
}

export function trackScreenLoadTime(screenName: string, durationMs: number) {
  captureEvent('screen_load_time', {
    screen_name: screenName,
    duration_ms: durationMs,
    platform: 'mobile',
  })
}

export function trackQueryCacheHit(queryKey: string) {
  captureEvent('query_cache_hit', {
    query_key: queryKey,
    platform: 'mobile',
  })
}

export function trackApiCallDuration(endpoint: string, durationMs: number, status: number) {
  captureEvent('api_call_duration', {
    endpoint,
    duration_ms: durationMs,
    status,
    platform: 'mobile',
  })
}
