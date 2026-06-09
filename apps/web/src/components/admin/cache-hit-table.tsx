import type { CacheHitRate } from '@/app/actions/observability'

interface CacheHitTableProps {
  cacheHitRates: CacheHitRate[]
}

function RateBadge({ rate }: { rate: number }) {
  const color =
    rate >= 50
      ? 'bg-emerald-100 text-emerald-700'
      : rate >= 20
        ? 'bg-amber-100 text-amber-700'
        : 'bg-red-100 text-red-600'

  return (
    <span className={`inline-block rounded-full px-2 py-0.5 text-[11px] font-bold ${color}`}>
      {rate.toFixed(1)}%
    </span>
  )
}

export function CacheHitTable({ cacheHitRates }: CacheHitTableProps) {
  return (
    <div className="rounded-[14px] bg-card-soft p-5 shadow-soft">
      <div className="mb-1 text-[13px] font-bold text-text-1">Cache Hit Rates (7d)</div>
      <div className="mb-4 text-[12px] text-text-3">Query-level cache efficiency</div>

      {cacheHitRates.length === 0 ? (
        <div className="py-6 text-center text-[13px] text-text-3">No cache data available.</div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-left">
            <thead>
              <tr className="border-b border-[var(--border-soft)]">
                <th className="pb-2 text-[11px] font-bold uppercase tracking-[0.08em] text-text-3">
                  Query Key
                </th>
                <th className="pb-2 text-right text-[11px] font-bold uppercase tracking-[0.08em] text-text-3">
                  Hits
                </th>
                <th className="pb-2 text-right text-[11px] font-bold uppercase tracking-[0.08em] text-text-3">
                  Total
                </th>
                <th className="pb-2 text-right text-[11px] font-bold uppercase tracking-[0.08em] text-text-3">
                  Hit Rate
                </th>
              </tr>
            </thead>
            <tbody>
              {cacheHitRates.map((row) => (
                <tr
                  key={row.query_key}
                  className="border-b border-[var(--border-soft)] last:border-0"
                >
                  <td className="py-2.5 font-mono text-[12px] text-text-1">{row.query_key}</td>
                  <td className="py-2.5 text-right text-[13px] text-text-2">
                    {row.hits.toLocaleString()}
                  </td>
                  <td className="py-2.5 text-right text-[13px] text-text-2">
                    {row.total.toLocaleString()}
                  </td>
                  <td className="py-2.5 text-right">
                    <RateBadge rate={row.rate} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}
