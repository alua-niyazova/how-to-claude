import type { ScreenDwellTime, LoadPerformanceEntry } from '@/app/actions/observability'

function formatDuration(seconds: number): string {
  if (seconds < 60) {
    return `${Math.round(seconds)}s`
  }
  const m = Math.floor(seconds / 60)
  const s = Math.round(seconds % 60)
  return s > 0 ? `${m}m ${s}s` : `${m}m`
}

interface ScreenPerformanceTableProps {
  dwellTimes: ScreenDwellTime[]
  loadPerformance: LoadPerformanceEntry[]
}

export function ScreenPerformanceTable({ dwellTimes, loadPerformance }: ScreenPerformanceTableProps) {
  return (
    <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
      {/* Screen Dwell Times */}
      <div className="rounded-[14px] bg-card-soft p-5 shadow-soft">
        <div className="mb-1 text-[13px] font-bold text-text-1">Screen Dwell Times (7d)</div>
        <div className="mb-4 text-[12px] text-text-3">Average time spent per screen</div>

        {dwellTimes.length === 0 ? (
          <div className="py-6 text-center text-[13px] text-text-3">No dwell time data available.</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left">
              <thead>
                <tr className="border-b border-[var(--border-soft)]">
                  <th className="pb-2 text-[11px] font-bold uppercase tracking-[0.08em] text-text-3">
                    Screen
                  </th>
                  <th className="pb-2 text-right text-[11px] font-bold uppercase tracking-[0.08em] text-text-3">
                    Avg Time
                  </th>
                  <th className="pb-2 text-right text-[11px] font-bold uppercase tracking-[0.08em] text-text-3">
                    Visits
                  </th>
                </tr>
              </thead>
              <tbody>
                {dwellTimes.map((row) => (
                  <tr
                    key={row.screen_name}
                    className="border-b border-[var(--border-soft)] last:border-0"
                  >
                    <td className="py-2.5 text-[13px] text-text-1">{row.screen_name}</td>
                    <td className="py-2.5 text-right text-[13px] text-text-2">
                      {formatDuration(row.avg_seconds)}
                    </td>
                    <td className="py-2.5 text-right text-[13px] text-text-2">
                      {row.visits.toLocaleString()}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Load Performance */}
      <div className="rounded-[14px] bg-card-soft p-5 shadow-soft">
        <div className="mb-1 text-[13px] font-bold text-text-1">Load Performance (7d)</div>
        <div className="mb-4 text-[12px] text-text-3">Page/screen load latency percentiles</div>

        {loadPerformance.length === 0 ? (
          <div className="py-6 text-center text-[13px] text-text-3">No load performance data available.</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left">
              <thead>
                <tr className="border-b border-[var(--border-soft)]">
                  <th className="pb-2 text-[11px] font-bold uppercase tracking-[0.08em] text-text-3">
                    Screen
                  </th>
                  <th className="pb-2 text-right text-[11px] font-bold uppercase tracking-[0.08em] text-text-3">
                    P50
                  </th>
                  <th className="pb-2 text-right text-[11px] font-bold uppercase tracking-[0.08em] text-text-3">
                    P95
                  </th>
                  <th className="pb-2 text-right text-[11px] font-bold uppercase tracking-[0.08em] text-text-3">
                    Samples
                  </th>
                </tr>
              </thead>
              <tbody>
                {loadPerformance.map((row) => (
                  <tr
                    key={row.screen_name}
                    className="border-b border-[var(--border-soft)] last:border-0"
                  >
                    <td className="py-2.5 text-[13px] text-text-1">{row.screen_name}</td>
                    <td className="py-2.5 text-right text-[13px] text-text-2">
                      {Math.round(row.p50_ms)}ms
                    </td>
                    <td className="py-2.5 text-right text-[13px] text-text-2">
                      {Math.round(row.p95_ms)}ms
                    </td>
                    <td className="py-2.5 text-right text-[13px] text-text-2">
                      {row.samples.toLocaleString()}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  )
}
