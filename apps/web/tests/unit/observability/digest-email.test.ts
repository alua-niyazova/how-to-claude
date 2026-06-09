// apps/web/tests/unit/observability/digest-email.test.ts
import { describe, it, expect } from 'vitest'
import { renderDigestEmail } from '@/lib/observability/digest-email'
import type { ObservabilityStats } from '@/lib/observability/stats'

const empty: ObservabilityStats = {
  screenDwellTimes: [], loadPerformance: [], cacheHitRates: [],
  eventCounts: [], activeUsers: [], errorRates: [],
}
const opts = { appUrl: 'https://app.example', periodLabel: 'last 7 days' }

describe('renderDigestEmail', () => {
  it('links to the dashboard', () => {
    const html = renderDigestEmail(empty, opts)
    expect(html).toContain('https://app.example/admin/observability')
  })

  it('shows a no-data line for empty tables', () => {
    const html = renderDigestEmail(empty, opts)
    expect(html).toContain('No data this period')
  })

  it('renders rows and escapes string fields', () => {
    const stats: ObservabilityStats = {
      ...empty,
      eventCounts: [{ event: 'claim_submitted', count: 5, trend: 2 }],
      loadPerformance: [{ screen_name: '<b>home</b>', p50_ms: 100, p95_ms: 200, samples: 9 }],
      cacheHitRates: [{ query_key: '<script>x</script>', hits: 1, total: 2, rate: 50 }],
    }
    const html = renderDigestEmail(stats, opts)
    expect(html).toContain('claim_submitted')
    expect(html).toContain('&lt;b&gt;home&lt;/b&gt;')
    expect(html).not.toContain('<b>home</b>')
    expect(html).toContain('&lt;script&gt;')
    expect(html).not.toContain('<script>')
  })

  it('renders an em dash for non-finite numbers', () => {
    const stats: ObservabilityStats = {
      ...empty,
      loadPerformance: [{ screen_name: 'x', p50_ms: NaN, p95_ms: Infinity, samples: 3 }],
    }
    const html = renderDigestEmail(stats, opts)
    expect(html).toContain('—')
    expect(html).not.toContain('NaN')
    expect(html).not.toContain('Infinity')
  })
})
