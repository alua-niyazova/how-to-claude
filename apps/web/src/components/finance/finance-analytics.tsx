'use client'

import dynamic from 'next/dynamic'
import { useMemo } from 'react'
import { useIsMobile } from '@/lib/hooks/use-is-mobile'
import { formatHKD, formatDate } from '@expense/shared/formatters'
import { cn } from '@/lib/utils'
import type { ClaimRow } from '@/app/actions/claims'

const SpendingByCategory = dynamic(
  () => import('@/components/dashboard/spending-by-category').then((m) => m.SpendingByCategory),
  { ssr: false },
)
const SpendingOverTime = dynamic(
  () => import('@/components/dashboard/spending-over-time').then((m) => m.SpendingOverTime),
  { ssr: false },
)

interface FinanceAnalyticsProps {
  claims: ClaimRow[]
}

export function FinanceAnalytics({ claims }: FinanceAnalyticsProps) {
  const isMobile = useIsMobile()

  const { kpis, recent } = useMemo(() => {
    const now = new Date()
    const thisYM = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`
    const prev = new Date(now.getFullYear(), now.getMonth() - 1, 1)
    const prevYM = `${prev.getFullYear()}-${String(prev.getMonth() + 1).padStart(2, '0')}`

    const thisMonthClaims = claims.filter((c) => c.expense_date.startsWith(thisYM))
    const prevMonthClaims = claims.filter((c) => c.expense_date.startsWith(prevYM))

    const thisMonthTotal = thisMonthClaims.reduce((s, c) => s + Number(c.amount), 0)
    const prevMonthTotal = prevMonthClaims.reduce((s, c) => s + Number(c.amount), 0)

    const delta =
      prevMonthTotal === 0
        ? null
        : ((thisMonthTotal - prevMonthTotal) / prevMonthTotal) * 100

    const monthLabel = now.toLocaleString('en-HK', { month: 'short', year: 'numeric' })

    const recent = [...claims]
      .sort((a, b) => (a.approved_at && b.approved_at ? b.approved_at.localeCompare(a.approved_at) : 0))
      .slice(0, 6)

    return {
      kpis: [
        {
          label: 'Claims This Month',
          value: thisMonthClaims.length.toString(),
          note: `vs ${prevMonthClaims.length} last month`,
        },
        {
          label: 'Total Approved',
          value: formatHKD(thisMonthTotal),
          note: monthLabel,
        },
        {
          label: 'vs Last Month',
          value: delta === null ? '—' : `${delta >= 0 ? '↑' : '↓'} ${Math.abs(delta).toFixed(0)}%`,
          note: `${formatHKD(thisMonthTotal)} vs ${formatHKD(prevMonthTotal)}`,
          tone: delta === null ? 'neutral' : delta >= 0 ? 'positive' : 'negative',
        },
      ] as const,
      recent,
    }
  }, [claims])

  return (
    <div className="px-4 pb-7 md:px-10">
      {/* KPI cards */}
      <div className="mb-5 grid grid-cols-1 gap-3 md:grid-cols-3 md:gap-4">
        {kpis.map((k) => (
          <div
            key={k.label}
            className="rounded-[14px] bg-card-soft p-5 shadow-soft md:px-6 md:py-5"
          >
            <div className="mb-2.5 text-[11px] font-bold uppercase tracking-[0.07em] text-text-3">
              {k.label}
            </div>
            <div
              className={cn(
                'mb-1.5 text-[24px] font-extrabold leading-none tracking-[-0.04em] md:text-[32px]',
                'tone' in k && k.tone === 'positive' && 'text-[#15803D]',
                'tone' in k && k.tone === 'negative' && 'text-[#B91C1C]',
                !('tone' in k) && 'text-text-1',
              )}
            >
              {k.value}
            </div>
            <div className="text-[12px] text-text-3">{k.note}</div>
          </div>
        ))}
      </div>

      {/* Charts */}
      <div className={cn('grid gap-4', isMobile ? 'grid-cols-1' : 'grid-cols-[300px_1fr]')}>
        <div className="rounded-[14px] bg-card-soft p-6 shadow-soft">
          <div className="mb-1 text-[13px] font-bold text-text-1">By Category</div>
          <div className="mb-4 text-[12px] text-text-3">Approved claims only</div>
          <div className="flex justify-center">
            <div className="w-full max-w-xs">
              <SpendingByCategory claims={claims} />
            </div>
          </div>
        </div>
        <div className="flex flex-col gap-4">
          <div className="rounded-[14px] bg-card-soft p-6 shadow-soft">
            <div className="mb-1 flex items-baseline justify-between">
              <div className="text-[13px] font-bold text-text-1">Spend Over Time</div>
              <div className="text-[12px] text-text-3">Last 6 months · HKD</div>
            </div>
            <div className="mt-4">
              <SpendingOverTime claims={claims} />
            </div>
          </div>
          <div className="rounded-[14px] bg-card-soft p-6 shadow-soft">
            <div className="mb-3 text-[13px] font-bold text-text-1">Recent Approved</div>
            {recent.length === 0 ? (
              <div className="py-6 text-center text-[13px] text-text-3">
                No approved claims yet.
              </div>
            ) : (
              <table className="w-full border-collapse text-[14px]">
                <tbody>
                  {recent.map((c, i) => {
                    const claimant = c.claimant as { name: string } | null
                    const cat = c.categories as { name: string } | null
                    return (
                      <tr
                        key={c.id}
                        className={cn(
                          i < recent.length - 1 && 'border-b border-[var(--border-soft)]',
                        )}
                      >
                        <td className="py-2 pr-3 text-[13px] font-semibold text-text-1">
                          {claimant?.name ?? '—'}
                        </td>
                        <td className="px-3 py-2 text-[13px] text-text-2 whitespace-nowrap">
                          {cat?.name ?? '—'}
                        </td>
                        <td className="max-w-[200px] truncate px-3 py-2 text-[13px] text-text-2">
                          {c.description ?? '—'}
                        </td>
                        <td className="whitespace-nowrap py-2 pl-3 text-right text-[13px] text-text-3">
                          {c.approved_at ? formatDate(c.approved_at) : '—'}
                        </td>
                        <td className="whitespace-nowrap py-2 pl-3 text-right text-[14px] font-extrabold tracking-[-0.02em] text-text-1 tabular-nums">
                          {formatHKD(Number(c.amount))}
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
