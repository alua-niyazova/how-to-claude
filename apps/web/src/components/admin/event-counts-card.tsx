import type { EventCount } from '@/app/actions/observability'

const EVENT_LABELS: Record<string, string> = {
  login_success: 'Logins',
  login_failed: 'Failed Logins',
  claim_submitted: 'Claims Submitted',
  claim_approved: 'Claims Approved',
  claim_rejected: 'Claims Rejected',
  receipt_upload_failed: 'Upload Failures',
}

interface EventCountsCardProps {
  eventCounts: EventCount[]
}

function TrendIndicator({ trend }: { trend: number }) {
  if (trend > 0) {
    return (
      <span className="ml-1 text-[11px] font-bold text-emerald-600">
        ▲ +{trend}
      </span>
    )
  }
  if (trend < 0) {
    return (
      <span className="ml-1 text-[11px] font-bold text-red-500">
        ▼ {trend}
      </span>
    )
  }
  return <span className="ml-1 text-[11px] text-text-3">—</span>
}

export function EventCountsCard({ eventCounts }: EventCountsCardProps) {
  return (
    <div className="rounded-[14px] bg-card-soft p-5 shadow-soft">
      <div className="mb-1 text-[13px] font-bold text-text-1">Event Counts (7d)</div>
      <div className="mb-4 text-[12px] text-text-3">Tracked application events with week-over-week trend</div>

      {eventCounts.length === 0 ? (
        <div className="py-6 text-center text-[13px] text-text-3">No events recorded in the last 7 days.</div>
      ) : (
        <div className="grid grid-cols-2 gap-3 md:grid-cols-3">
          {eventCounts.map((e) => (
            <div
              key={e.event}
              className="rounded-[10px] border border-[var(--border-soft)] bg-page p-3"
            >
              <div className="mb-1 text-[11px] font-bold uppercase tracking-[0.08em] text-text-3">
                {EVENT_LABELS[e.event] ?? e.event}
              </div>
              <div className="flex items-baseline gap-0">
                <span className="text-[22px] font-extrabold tracking-[-0.04em] text-text-1">
                  {e.count.toLocaleString()}
                </span>
                <TrendIndicator trend={e.trend} />
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
