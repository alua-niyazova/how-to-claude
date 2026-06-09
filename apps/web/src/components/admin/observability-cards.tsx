import type { ObservabilityStats } from '@/app/actions/observability'

interface ObservabilityCardsProps {
  stats: ObservabilityStats
}

export function ObservabilityCards({ stats }: ObservabilityCardsProps) {
  // DAU: latest day's unique users
  const latestEntry = stats.activeUsers[stats.activeUsers.length - 1]
  const dau = latestEntry?.unique_users ?? 0

  // Total events (7d): sum of all event counts
  const totalEvents = stats.eventCounts.reduce((sum, e) => sum + e.count, 0)

  // Error rate: sum errors / sum total_events across all days
  const totalErrors = stats.errorRates.reduce((sum, r) => sum + r.errors, 0)
  const totalAllEvents = stats.errorRates.reduce((sum, r) => sum + r.total_events, 0)
  const errorRate =
    totalAllEvents > 0 ? ((totalErrors / totalAllEvents) * 100).toFixed(2) + '%' : '0%'

  const items = [
    {
      label: 'Daily Active Users',
      value: String(dau),
      sub: latestEntry ? latestEntry.date : 'Latest day',
    },
    {
      label: 'Total Events (7d)',
      value: totalEvents.toLocaleString(),
      sub: 'Tracked event types',
    },
    {
      label: 'Error Rate (7d)',
      value: errorRate,
      sub: 'Failed logins + upload failures',
    },
  ]

  return (
    <div className="grid grid-cols-1 gap-3 sm:grid-cols-3 md:gap-4">
      {items.map(({ label, value, sub }) => (
        <div
          key={label}
          className="rounded-[14px] bg-card-soft p-5 shadow-soft"
        >
          <div className="mb-2 text-[11px] font-bold uppercase tracking-[0.08em] text-text-3">
            {label}
          </div>
          <div className="mb-1 text-[28px] font-extrabold leading-none tracking-[-0.04em] text-text-1">
            {value}
          </div>
          <div className="text-[12px] text-text-2">{sub}</div>
        </div>
      ))}
    </div>
  )
}
