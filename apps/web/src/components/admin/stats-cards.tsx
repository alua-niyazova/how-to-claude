import type { AdminStats } from '@/app/actions/admin-stats'

interface StatsCardsProps {
  stats: AdminStats
}

export function StatsCards({ stats }: StatsCardsProps) {
  const items: { label: string; value: number; sub: string }[] = [
    { label: 'Active Users',     value: stats.totalActiveUsers,    sub: 'All roles' },
    { label: 'Pending Claims',   value: stats.pendingClaimsCount,  sub: 'Awaiting review' },
    { label: 'Claims This Month',value: stats.claimsThisMonth,     sub: 'Submitted in window' },
    { label: 'Policy Violations',value: stats.violationsThisMonth, sub: 'Flagged this month' },
  ]

  return (
    <div className="grid grid-cols-2 gap-3 md:grid-cols-4 md:gap-4">
      {items.map(({ label, value, sub }) => (
        <div
          key={label}
          className="rounded-[14px] bg-card-soft p-4 shadow-soft md:px-5 md:py-5"
        >
          <div className="mb-2 text-[10px] font-bold uppercase tracking-[0.09em] text-text-3">
            {label}
          </div>
          <div className="mb-1 text-[24px] font-extrabold leading-none tracking-[-0.04em] text-text-1 md:text-[28px]">
            {value}
          </div>
          <div className="text-[12px] text-text-2">{sub}</div>
        </div>
      ))}
    </div>
  )
}
