'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { cn } from '@/lib/utils'

const TABS = [
  { id: 'analytics', label: 'Analytics', href: '/finance/analytics' },
  { id: 'claims',    label: 'All Claims', href: '/finance/claims' },
  { id: 'export',    label: 'Export',    href: '/finance/export' },
] as const

export function FinanceTabNav() {
  const pathname = usePathname()
  return (
    <div className="mb-6 flex border-b border-[var(--border-soft)] overflow-x-auto [scrollbar-width:none]">
      {TABS.map((t) => {
        const active = pathname === t.href
        return (
          <Link
            key={t.id}
            href={t.href}
            className={cn(
              'h-[42px] shrink-0 whitespace-nowrap px-5 text-[13px] -mb-px',
              'flex items-center border-b-[2.5px] transition-colors',
              active
                ? 'border-brand font-bold text-brand'
                : 'border-transparent font-medium text-text-2 hover:text-text-1',
            )}
          >
            {t.label}
          </Link>
        )
      })}
    </div>
  )
}

interface FinancePageHeaderProps {
  total: number | null
  monthLabel: string
  /** Action area shown on the right (e.g. Export CSV button). */
  action?: React.ReactNode
}

export function FinancePageHeader({ total, monthLabel, action }: FinancePageHeaderProps) {
  return (
    <div className="mb-5 flex flex-col items-start justify-between gap-3 md:flex-row md:items-end">
      <div>
        <div className="mb-2.5 text-[11px] font-bold uppercase tracking-[0.12em] text-text-3">
          Finance · {monthLabel}
        </div>
        {total === null ? (
          <h1 className="text-[28px] font-extrabold tracking-[-0.04em] text-text-1 md:text-[34px]">
            Finance
          </h1>
        ) : (
          <>
            <h1 className="text-[32px] font-extrabold leading-none tracking-[-0.05em] text-text-1 md:text-[44px]">
              {formatHKDLite(total)}
            </h1>
            <div className="mt-2 text-[13px] text-text-3">Total approved spend this month</div>
          </>
        )}
      </div>
      {action}
    </div>
  )
}

function formatHKDLite(n: number): string {
  return 'HK$ ' + Number(n).toLocaleString('en-HK', { maximumFractionDigits: 0 })
}
