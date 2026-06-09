/**
 * Dev helper: render a sample observability digest and send it via the real
 * Resend path, so you can confirm email delivery + appearance without needing
 * PostHog data or a USER_MANAGE recipient in the DB.
 *
 * Usage (from apps/web):
 *   node --env-file=.env.local scripts/send-test-digest.ts you@example.com
 *
 * Requires RESEND_API_KEY and DIGEST_FROM_EMAIL in .env.local. In Resend
 * sandbox (DIGEST_FROM_EMAIL=onboarding@resend.dev), the recipient MUST be the
 * email you signed up to Resend with — otherwise Resend rejects it.
 */
import { renderDigestEmail } from '../src/lib/observability/digest-email.ts'
import { sendEmail } from '../src/lib/observability/resend.ts'

const to = process.argv[2]
if (!to) {
  console.error('Usage: node --env-file=.env.local scripts/send-test-digest.ts <recipient-email>')
  process.exit(1)
}

const sampleStats = {
  activeUsers: [
    { date: '2026-05-31', unique_users: 8 },
    { date: '2026-06-01', unique_users: 11 },
    { date: '2026-06-02', unique_users: 9 },
  ],
  eventCounts: [
    { event: 'claim_submitted', count: 24, trend: 13 },
    { event: 'claim_approved', count: 19, trend: 10 },
    { event: 'login_success', count: 57, trend: 30 },
    { event: 'login_failed', count: 3, trend: 1 },
  ],
  loadPerformance: [
    { screen_name: 'dashboard', p50_ms: 120, p95_ms: 340, samples: 42 },
    { screen_name: 'claims', p50_ms: 95, p95_ms: 280, samples: 31 },
  ],
  errorRates: [
    { date: '2026-06-01', errors: 1, total_events: 210 },
    { date: '2026-06-02', errors: 0, total_events: 188 },
  ],
  cacheHitRates: [{ query_key: 'claims-list', hits: 80, total: 100, rate: 80 }],
  screenDwellTimes: [{ screen_name: 'dashboard', avg_seconds: 14.2, visits: 42 }],
}

const html = renderDigestEmail(sampleStats, {
  appUrl: process.env.NEXT_PUBLIC_APP_URL ?? 'http://localhost:3000',
  periodLabel: 'last 7 days (SAMPLE)',
})

sendEmail({ to, subject: 'Expense Claims — Observability Digest (SAMPLE)', html })
  .then(() => console.log(`✓ Sent sample digest to ${to}`))
  .catch((e) => {
    console.error('✗ Send failed:', (e as Error).message)
    process.exit(1)
  })
