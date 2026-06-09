import { fetchObservabilityStats } from '@/lib/observability/stats'
import { resolveDigestRecipients } from '@/lib/observability/recipients'
import { renderDigestEmail } from '@/lib/observability/digest-email'
import { sendEmail } from '@/lib/observability/resend'

export async function sendDigest(): Promise<{ sent: number; failed: number; skipped: boolean }> {
  const { data, error } = await fetchObservabilityStats()
  if (!data) {
    console.warn('[digest] no stats, skipping send', { error })
    return { sent: 0, failed: 0, skipped: true }
  }

  const recipients = await resolveDigestRecipients()
  if (recipients.length === 0) {
    console.warn('[digest] no recipients, skipping send')
    return { sent: 0, failed: 0, skipped: true }
  }

  const appUrl = process.env.NEXT_PUBLIC_APP_URL ?? ''
  // Must match the 7-day window used in the HogQL queries in stats.ts
  const periodLabel = 'last 7 days'
  const html = renderDigestEmail(data, { appUrl, periodLabel })
  const subject = `Expense Claims — Observability Digest (${periodLabel})`

  let sent = 0
  let failed = 0
  for (const r of recipients) {
    try {
      await sendEmail({ to: r.email, subject, html })
      sent++
    } catch (e) {
      failed++
      console.error('[digest] send failed', { userId: r.id, error: (e as Error).message })
    }
  }
  // (The spec's optional `digest_sent` PostHog event is intentionally omitted:
  // the { sent, failed, skipped } summary the cron route logs is sufficient.)
  return { sent, failed, skipped: false }
}
