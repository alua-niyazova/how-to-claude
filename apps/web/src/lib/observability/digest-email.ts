// apps/web/src/lib/observability/digest-email.ts
import type { ObservabilityStats } from '@/lib/observability/stats'

const BRAND = '#571A64'

export function escapeHtml(s: string): string {
  return s
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')
}

function num(n: number): string {
  return Number.isFinite(n) ? String(n) : '—'
}

// Cells must be pre-escaped: string fields via escapeHtml(), numeric fields via num()/String(). Cells are interpolated raw.
function table(title: string, headers: string[], rows: string[][]): string {
  const head = headers.map((h) => `<th align="left" style="padding:6px 10px;border-bottom:2px solid ${BRAND};font-size:12px;color:${BRAND};">${escapeHtml(h)}</th>`).join('')
  const body = rows.length === 0
    ? `<tr><td colspan="${headers.length}" style="padding:10px;color:#888;font-size:13px;">No data this period</td></tr>`
    : rows.map((cells) =>
        `<tr>${cells.map((c) => `<td style="padding:6px 10px;border-bottom:1px solid #eee;font-size:13px;">${c}</td>`).join('')}</tr>`
      ).join('')
  return `
    <h2 style="font-size:15px;color:#222;margin:24px 0 8px;">${escapeHtml(title)}</h2>
    <table cellspacing="0" cellpadding="0" style="width:100%;border-collapse:collapse;">
      <thead><tr>${head}</tr></thead>
      <tbody>${body}</tbody>
    </table>`
}

export function renderDigestEmail(
  stats: ObservabilityStats,
  opts: { appUrl: string; periodLabel: string },
): string {
  const dashboardUrl = `${opts.appUrl}/admin/observability`

  const sections = [
    table('Active users (daily)', ['Date', 'Unique users'],
      stats.activeUsers.map((r) => [escapeHtml(r.date), num(r.unique_users)])),
    table('Key events', ['Event', 'Count', 'Last 3.5d'],
      stats.eventCounts.map((r) => [escapeHtml(r.event), num(r.count), num(r.trend)])),
    table('Load performance', ['Screen', 'p50 (ms)', 'p95 (ms)', 'Samples'],
      stats.loadPerformance.map((r) => [escapeHtml(r.screen_name), num(Math.round(r.p50_ms)), num(Math.round(r.p95_ms)), num(r.samples)])),
    table('Error rates (daily)', ['Date', 'Errors', 'Total events'],
      stats.errorRates.map((r) => [escapeHtml(r.date), num(r.errors), num(r.total_events)])),
    table('Cache hit rates', ['Query key', 'Hits', 'Total', 'Rate (%)'],
      stats.cacheHitRates.map((r) => [escapeHtml(r.query_key), num(r.hits), num(r.total), num(r.rate)])),
    table('Screen dwell times', ['Screen', 'Avg seconds', 'Visits'],
      stats.screenDwellTimes.map((r) => [escapeHtml(r.screen_name), Number.isFinite(r.avg_seconds) ? r.avg_seconds.toFixed(1) : '—', num(r.visits)])),
  ].join('')

  return `<!DOCTYPE html>
<html><body style="margin:0;background:#f6f6f8;font-family:-apple-system,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;">
  <div style="max-width:640px;margin:0 auto;padding:24px;">
    <div style="background:${BRAND};color:#fff;padding:18px 20px;border-radius:8px 8px 0 0;">
      <div style="font-size:18px;font-weight:600;">Observability Digest</div>
      <div style="font-size:13px;opacity:.85;">Expense Claims · ${escapeHtml(opts.periodLabel)}</div>
    </div>
    <div style="background:#fff;padding:8px 20px 24px;border-radius:0 0 8px 8px;">
      ${sections}
      <p style="margin-top:24px;">
        <a href="${escapeHtml(dashboardUrl)}"
           style="display:inline-block;background:${BRAND};color:#fff;text-decoration:none;padding:10px 16px;border-radius:6px;font-size:14px;">
          View full dashboard →
        </a>
      </p>
    </div>
  </div>
</body></html>`
}
