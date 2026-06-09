'use client'

import { useMemo, useState } from 'react'
import dynamic from 'next/dynamic'
import Link from 'next/link'
import { useSearchParams } from 'next/navigation'
import { Search, SlidersHorizontal, Users } from 'lucide-react'
import { cn } from '@/lib/utils'
import { useIsMobile } from '@/lib/hooks/use-is-mobile'
import { formatHKD, formatDate } from '@expense/shared/formatters'
import { StatusPill, type ClaimStatusValue } from '@/components/ui/status-pill'
import type { ClaimRow } from '@/app/actions/claims'

const SpendingOverTime = dynamic(
  () => import('@/components/dashboard/spending-over-time').then((m) => m.SpendingOverTime),
  { ssr: false },
)
const SpendingByEmployee = dynamic(
  () => import('@/components/dashboard/spending-by-employee').then((m) => m.SpendingByEmployee),
  { ssr: false },
)
const SpendingByCategory = dynamic(
  () => import('@/components/dashboard/spending-by-category').then((m) => m.SpendingByCategory),
  { ssr: false },
)

type StatusFilter = 'ALL' | ClaimStatusValue
const STATUS_FILTERS: StatusFilter[] = ['ALL', 'PENDING', 'APPROVED', 'REJECTED', 'CANCELLED']

function statusLabel(s: StatusFilter): string {
  return s === 'ALL' ? 'All statuses' : s.charAt(0) + s.slice(1).toLowerCase()
}

interface TeamManagerProps {
  claims: ClaimRow[]
}

export function TeamManager({ claims }: TeamManagerProps) {
  const isMobile = useIsMobile()
  const searchParams = useSearchParams()
  const defaultTab = searchParams.get('tab') === 'claims' ? 'claims' : 'overview'
  const [tab, setTab] = useState<'overview' | 'claims'>(defaultTab)

  const [statusFilter, setStatusFilter] = useState<StatusFilter>('ALL')
  const [search, setSearch] = useState('')
  const [filtersOpen, setFiltersOpen] = useState(false)

  const thisMonthPrefix = useMemo(() => {
    const now = new Date()
    return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`
  }, [])

  const approvedClaims = useMemo(() => claims.filter((c) => c.status === 'APPROVED'), [claims])
  const pendingCount = useMemo(() => claims.filter((c) => c.status === 'PENDING').length, [claims])
  const approvedThisMonth = useMemo(
    () =>
      approvedClaims
        .filter((c) => c.expense_date.startsWith(thisMonthPrefix))
        .reduce((sum, c) => sum + Number(c.amount), 0),
    [approvedClaims, thisMonthPrefix],
  )
  const teamSize = useMemo(() => new Set(claims.map((c) => c.claimant_id)).size, [claims])

  const visibleClaims = useMemo(() => {
    const q = search.trim().toLowerCase()
    return claims
      .filter((c) => c.status !== 'DRAFT')
      .filter((c) => (statusFilter === 'ALL' ? true : c.status === statusFilter))
      .filter((c) => {
        if (!q) return true
        const claimant = (c.claimant as { name: string } | null)?.name ?? ''
        return (
          (c.description ?? '').toLowerCase().includes(q) ||
          claimant.toLowerCase().includes(q)
        )
      })
  }, [claims, statusFilter, search])

  const hasFilters = search !== '' || statusFilter !== 'ALL'
  const clearFilters = () => {
    setSearch('')
    setStatusFilter('ALL')
    setFiltersOpen(false)
  }

  return (
    <div className="bg-page">
      <div className="px-4 pt-7 md:px-10">
        <div className="mb-1 text-[11px] font-bold uppercase tracking-[0.12em] text-text-3">
          Department
        </div>
        <h1 className="mb-5 text-[22px] font-extrabold tracking-[-0.04em] text-text-1 md:text-[30px]">
          My Team
        </h1>

        <div className="mb-6 flex border-b border-[var(--border-soft)]">
          {(['overview', 'claims'] as const).map((id) => {
            const active = tab === id
            return (
              <button
                key={id}
                type="button"
                onClick={() => setTab(id)}
                className={cn(
                  'h-[42px] px-5 text-[13px] -mb-px',
                  'border-b-[2.5px] transition-colors',
                  active
                    ? 'border-brand font-bold text-brand'
                    : 'border-transparent font-medium text-text-2 hover:text-text-1',
                )}
              >
                {id === 'overview' ? 'Overview' : 'Claims'}
              </button>
            )
          })}
        </div>
      </div>

      {tab === 'overview' && (
        <OverviewPane
          pendingCount={pendingCount}
          approvedThisMonth={approvedThisMonth}
          teamSize={teamSize}
          approvedClaims={approvedClaims}
        />
      )}

      {tab === 'claims' && (
        <ClaimsPane
          claims={visibleClaims}
          isMobile={isMobile}
          search={search}
          setSearch={setSearch}
          statusFilter={statusFilter}
          setStatusFilter={setStatusFilter}
          filtersOpen={filtersOpen}
          setFiltersOpen={setFiltersOpen}
          hasFilters={hasFilters}
          clearFilters={clearFilters}
        />
      )}
    </div>
  )
}

/* ───── Overview ───── */

function OverviewPane({
  pendingCount,
  approvedThisMonth,
  teamSize,
  approvedClaims,
}: {
  pendingCount: number
  approvedThisMonth: number
  teamSize: number
  approvedClaims: ClaimRow[]
}) {
  return (
    <div className="px-4 pb-7 md:px-10">
      {/* KPI cards */}
      <div className="mb-5 grid grid-cols-1 gap-3 md:grid-cols-3 md:gap-4">
        <KpiCard label="Pending Approvals" value={pendingCount.toString()} sub="Awaiting review" />
        <KpiCard
          label="Approved This Month"
          value={formatHKD(approvedThisMonth)}
          sub="Approved spending"
        />
        <KpiCard label="Team Members" value={teamSize.toString()} sub="Active claimants" />
      </div>

      {/* Spending over time */}
      <div className="mb-4 rounded-[14px] bg-card-soft p-5 shadow-soft md:p-6">
        <div className="mb-1 text-[13px] font-bold text-text-1">Approved Spending Over Time</div>
        <div className="mb-4 text-[12px] text-text-3">Last 6 months · HKD</div>
        <SpendingOverTime claims={approvedClaims} />
      </div>

      {/* Two-column charts */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <div className="rounded-[14px] bg-card-soft p-5 shadow-soft md:p-6">
          <div className="mb-1 text-[13px] font-bold text-text-1">Spending by Employee</div>
          <div className="mb-4 text-[12px] text-text-3">Approved claims only</div>
          <SpendingByEmployee claims={approvedClaims} />
        </div>
        <div className="rounded-[14px] bg-card-soft p-5 shadow-soft md:p-6">
          <div className="mb-1 text-[13px] font-bold text-text-1">Spending by Category</div>
          <div className="mb-4 text-[12px] text-text-3">Approved claims only</div>
          <div className="flex justify-center">
            <div className="w-full max-w-xs">
              <SpendingByCategory claims={approvedClaims} />
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

function KpiCard({ label, value, sub }: { label: string; value: string; sub: string }) {
  return (
    <div className="rounded-[14px] bg-card-soft p-5 shadow-soft md:px-6 md:py-5">
      <div className="mb-2 text-[10px] font-bold uppercase tracking-[0.09em] text-text-3">
        {label}
      </div>
      <div className="mb-1 text-[24px] font-extrabold leading-none tracking-[-0.04em] text-text-1 md:text-[30px]">
        {value}
      </div>
      <div className="text-[12px] text-text-2">{sub}</div>
    </div>
  )
}

/* ───── Claims tab ───── */

interface ClaimsPaneProps {
  claims: ClaimRow[]
  isMobile: boolean
  search: string
  setSearch: (v: string) => void
  statusFilter: StatusFilter
  setStatusFilter: (v: StatusFilter) => void
  filtersOpen: boolean
  setFiltersOpen: (v: boolean | ((p: boolean) => boolean)) => void
  hasFilters: boolean
  clearFilters: () => void
}

function ClaimsPane({
  claims,
  isMobile,
  search,
  setSearch,
  statusFilter,
  setStatusFilter,
  filtersOpen,
  setFiltersOpen,
  hasFilters,
  clearFilters,
}: ClaimsPaneProps) {
  return (
    <div className="px-4 pb-7 md:px-10">
      {/* Filter row */}
      {isMobile ? (
        <div className="mb-3 flex items-center gap-2">
          <button
            type="button"
            onClick={() => setFiltersOpen((o) => !o)}
            className="flex h-9 items-center gap-1.5 rounded-lg border-[1.5px] border-[var(--border-neutral)] bg-card-soft px-3.5 text-[13px] font-semibold text-text-2"
          >
            <SlidersHorizontal className="h-3.5 w-3.5" />
            Filter{hasFilters ? ' ·' : ''}
          </button>
          <span className="ml-auto text-[12px] text-text-3">
            {claims.length} claim{claims.length !== 1 ? 's' : ''}
          </span>
        </div>
      ) : (
        <div className="mb-4 flex flex-wrap items-center gap-2.5">
          <div className="relative flex items-center">
            <Search className="pointer-events-none absolute left-3 h-3.5 w-3.5 text-text-3" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search claims…"
              className="h-[38px] w-[240px] rounded-lg border-[1.5px] border-[var(--border-neutral)] bg-card-soft pl-9 pr-3 text-[13px] text-text-1 outline-none focus:border-brand focus:shadow-[0_0_0_3px_rgba(87,26,100,0.1)]"
            />
          </div>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as StatusFilter)}
            className={cn(
              'h-[38px] cursor-pointer rounded-lg border-[1.5px] border-[var(--border-neutral)] bg-card-soft px-2.5 text-[13px] outline-none focus:border-brand',
              statusFilter === 'ALL' ? 'text-text-3' : 'text-text-1',
            )}
          >
            {STATUS_FILTERS.map((s) => (
              <option key={s} value={s}>
                {statusLabel(s)}
              </option>
            ))}
          </select>
          {hasFilters && (
            <button
              type="button"
              onClick={clearFilters}
              className="h-[38px] rounded-lg border border-[var(--border-soft)] bg-card-soft px-3 text-[13px] text-text-2 hover:text-text-1"
            >
              Clear
            </button>
          )}
          <span className="ml-auto text-[12px] text-text-3">
            {claims.length} claim{claims.length !== 1 ? 's' : ''}
          </span>
        </div>
      )}

      {/* Mobile filter drawer */}
      {isMobile && filtersOpen && (
        <div className="mb-3 rounded-[10px] border border-[var(--border-soft)] bg-card-soft p-3.5 shadow-soft">
          <div className="flex flex-col gap-2.5">
            <div className="relative">
              <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-text-3" />
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search…"
                className="h-9 w-full rounded-lg border-[1.5px] border-[var(--border-neutral)] bg-page pl-8 pr-3 text-[13px] outline-none focus:border-brand"
              />
            </div>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value as StatusFilter)}
              className={cn(
                'h-9 w-full cursor-pointer rounded-lg border-[1.5px] border-[var(--border-neutral)] bg-page px-2.5 text-[13px] outline-none focus:border-brand',
                statusFilter === 'ALL' ? 'text-text-3' : 'text-text-1',
              )}
            >
              {STATUS_FILTERS.map((s) => (
                <option key={s} value={s}>
                  {statusLabel(s)}
                </option>
              ))}
            </select>
            {hasFilters && (
              <button
                type="button"
                onClick={clearFilters}
                className="h-9 rounded-lg border border-[var(--border-soft)] bg-card-soft text-[13px] text-text-2"
              >
                Clear filters
              </button>
            )}
          </div>
        </div>
      )}

      <div className="overflow-hidden rounded-[14px] bg-card-soft shadow-soft">
        {claims.length === 0 ? (
          <EmptyState />
        ) : isMobile ? (
          <MobileList claims={claims} />
        ) : (
          <DesktopTable claims={claims} />
        )}
      </div>
    </div>
  )
}

function EmptyState() {
  return (
    <div className="flex flex-col items-center gap-3.5 px-5 py-14 text-center">
      <div className="flex h-12 w-12 items-center justify-center rounded-full bg-brand-hero">
        <Users className="h-5 w-5 text-brand" />
      </div>
      <div>
        <div className="text-[15px] font-bold text-text-1">No claims match</div>
        <div className="mt-1 text-[13px] text-text-2">Try clearing filters or check back later.</div>
      </div>
    </div>
  )
}

function MobileList({ claims }: { claims: ClaimRow[] }) {
  return (
    <div>
      {claims.map((c, i) => {
        const claimant = c.claimant as { name: string } | null
        const cat = c.categories as { name: string } | null
        return (
          <Link
            key={c.id}
            href={`/claims/${c.id}`}
            className={cn(
              'block px-4 py-4 transition-colors hover:bg-[#FAF5FD]',
              i < claims.length - 1 && 'border-b border-[var(--border-soft)]',
            )}
          >
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0 flex-1">
                <div className="mb-1 text-[13px] font-bold text-text-1">{claimant?.name ?? '—'}</div>
                <div className="mb-1.5 flex items-center gap-2">
                  <span className="rounded-[5px] bg-brand-hero px-2 py-[2px] text-[11px] font-bold text-text-1">
                    {cat?.name ?? '—'}
                  </span>
                  <StatusPill status={c.status as ClaimStatusValue} />
                </div>
                <div className="truncate text-[12px] text-text-2">{c.description ?? '—'}</div>
                <div className="mt-1 text-[11px] text-text-3">{formatDate(c.expense_date)}</div>
              </div>
              <div className="shrink-0 text-right">
                <div className="text-[15px] font-extrabold tracking-[-0.02em] text-text-1 tabular-nums">
                  {formatHKD(Number(c.amount))}
                </div>
                <span className="text-[12px] font-bold text-brand">View →</span>
              </div>
            </div>
          </Link>
        )
      })}
    </div>
  )
}

function DesktopTable({ claims }: { claims: ClaimRow[] }) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full border-collapse text-[14px]">
        <colgroup>
          <col className="w-[160px]" />
          <col className="w-[140px]" />
          <col />
          <col className="w-[140px]" />
          <col className="w-[130px]" />
          <col className="w-[120px]" />
          <col className="w-[100px]" />
        </colgroup>
        <thead>
          <tr className="border-b border-[var(--border-soft)] bg-[#FDFBFF]">
            <Th>Claimant</Th>
            <Th>Category</Th>
            <Th>Description</Th>
            <Th align="right">Amount</Th>
            <Th>Date</Th>
            <Th>Status</Th>
            <Th align="right">{''}</Th>
          </tr>
        </thead>
        <tbody>
          {claims.map((c, i) => {
            const claimant = c.claimant as { name: string } | null
            const cat = c.categories as { name: string } | null
            return (
              <tr
                key={c.id}
                className={cn(
                  'transition-colors hover:bg-[#FAF5FD]',
                  i < claims.length - 1 && 'border-b border-[var(--border-soft)]',
                )}
              >
                <td className="whitespace-nowrap px-[18px] py-3.5 text-[13px] font-semibold text-text-1">
                  {claimant?.name ?? '—'}
                </td>
                <td className="px-[18px] py-3.5">
                  <span className="rounded-md bg-brand-hero px-2.5 py-1 text-[12px] font-bold text-text-1">
                    {cat?.name ?? '—'}
                  </span>
                </td>
                <td className="max-w-[260px] truncate px-[18px] py-3.5 text-[13px] text-text-2">
                  {c.description ?? '—'}
                </td>
                <td className="whitespace-nowrap px-[18px] py-3.5 text-right text-[14px] font-extrabold tracking-[-0.02em] text-text-1 tabular-nums">
                  {formatHKD(Number(c.amount))}
                </td>
                <td className="whitespace-nowrap px-[18px] py-3.5 text-[12px] text-text-3">
                  {formatDate(c.expense_date)}
                </td>
                <td className="px-[18px] py-3.5">
                  <StatusPill status={c.status as ClaimStatusValue} />
                </td>
                <td className="px-[18px] py-3.5 text-right">
                  <Link
                    href={`/claims/${c.id}`}
                    className="text-[13px] font-bold text-brand hover:opacity-80"
                  >
                    View →
                  </Link>
                </td>
              </tr>
            )
          })}
        </tbody>
      </table>
    </div>
  )
}

function Th({
  children,
  align = 'left',
}: {
  children: React.ReactNode
  align?: 'left' | 'right'
}) {
  return (
    <th
      className={cn(
        'px-[18px] py-2.5 text-[11px] font-bold uppercase tracking-[0.07em] text-text-3',
        align === 'right' ? 'text-right' : 'text-left',
      )}
    >
      {children}
    </th>
  )
}
