import type { AdminStats } from '@/app/actions/admin-stats'

interface RecentActivityProps {
  activity: AdminStats['recentActivity']
}

export function RecentActivity({ activity }: RecentActivityProps) {
  return (
    <div className="rounded-[14px] bg-card-soft p-5 shadow-soft md:p-6">
      <div className="mb-3 text-[13px] font-bold text-text-1">Recent Activity</div>
      {activity.length === 0 ? (
        <p className="py-6 text-center text-[13px] text-text-3">No recent activity.</p>
      ) : (
        <ul className="divide-y divide-[var(--border-soft)]">
          {activity.map((entry, i) => {
            const ts = new Date(entry.created_at)
            const date = ts.toLocaleDateString('en-HK')
            const time = ts.toLocaleTimeString('en-HK', { hour: '2-digit', minute: '2-digit' })
            return (
              <li key={i} className="flex items-center gap-3 py-2.5">
                <span className="shrink-0 font-mono text-[11px] tabular-nums text-text-3">
                  {date} {time}
                </span>
                <span className="min-w-0 truncate text-[13px]">
                  <span className="font-bold text-text-1">{entry.user_name}</span>
                  <span className="text-text-2"> — {entry.action}</span>
                </span>
              </li>
            )
          })}
        </ul>
      )}
    </div>
  )
}
