'use client'

import { useMemo, useState } from 'react'
import Link from 'next/link'
import { Plus, Search, SlidersHorizontal } from 'lucide-react'
import { cn } from '@/lib/utils'
import { formatHKD, formatDate } from '@expense/shared/formatters'
import { useIsMobile } from '@/lib/hooks/use-is-mobile'
import { StatusPill, type ClaimStatusValue } from '@/components/ui/status-pill'
import type { ClaimRow } from '@/app/actions/claims'

type TabValue = 'ALL' | ClaimStatusValue
const TABS: TabValue[] = ['ALL', 'PENDING', 'APPROVED', 'REJECTED', 'DRAFT', 'CANCELLED']
const STATUS_FILTERS: ClaimStatusValue[] = ['PENDING', 'APPROVED', 'REJECTED', 'DRAFT', 'CANCELLED']

function tabLabel(t: TabValue) {
  return t === 'ALL' ? 'All' : t.charAt(0) + t.slice(1).toLowerCase()
}

interface ClaimsManagerProps {
  claims: ClaimRow[]
  categories: string[]
}

export function ClaimsManager({ claims, categories }: ClaimsManagerProps) {
  const isMobile = useIsMobile()
  const [tab, setTab] = useState<TabValue>('ALL')
  const [search, setSearch] = useState('')
  const [catFilter, setCatFilter] = useState<'ALL' | string>('ALL')
  const [statusFilter, setStatusFilter] = useState<'ALL' | ClaimStatusValue>('ALL')
  const [filtersOpen, setFiltersOpen] = useState(false)

  const counts = useMemo(() => {
    const map = new Map<TabValue, number>()
    map.set('ALL', claims.length)
    for (const t of TABS.slice(1)) {
      map.set(t, claims.filter((c) => c.status === t).length)
    }
    return map
  }, [claims])

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase()
    return claims
      .filter((c) => (tab === 'ALL' ? true : c.status === tab))
      .filter((c) => {
        if (q && !(c.description ?? '').toLowerCase().includes(q)) return false
        if (catFilter !== 'ALL' && (c.categories?.name ?? '') !== catFilter) return false
        if (statusFilter !== 'ALL' && c.status !== statusFilter) return false
        return true
      })
  }, [claims, tab, search, catFilter, statusFilter])

  const hasFilters = search !== '' || catFilter !== 'ALL' || statusFilter !== 'ALL'

  const clearFilters = () => {
    setSearch('')
    setCatFilter('ALL')
    setStatusFilter('ALL')
    setFiltersOpen(false)
  }

  return (
    <div className="bg-page">
      {/* Page header */}
      <div className="flex flex-wrap items-center gap-3 px-4 pb-4 pt-7 md:px-10">
        <h1 className="flex-1 text-[20px] font-extrabold tracking-[-0.03em] text-text-1 md:text-[24px]">
          My Claims
        </h1>

        {isMobile ? (
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => setFiltersOpen((o) => !o)}
              className="flex h-9 items-center gap-1.5 rounded-lg border-[1.5px] border-[var(--border-neutral)] bg-card-soft px-3.5 text-[13px] font-semibold text-text-2"
            >
              <SlidersHorizontal className="h-3.5 w-3.5" />
              Filter{hasFilters ? ' ·' : ''}
            </button>
            <Link
              href="/claims/new"
              className="bg-brand-grad flex h-9 items-center rounded-lg px-3.5 text-[13px] font-bold text-white shadow-[0_3px_12px_rgba(87,26,100,0.21)]"
            >
              + New
            </Link>
          </div>
        ) : (
          <>
            <div className="relative flex items-center">
              <Search className="pointer-events-none absolute left-3 h-3.5 w-3.5 text-text-3" />
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search description…"
                className="h-[38px] w-[220px] rounded-lg border-[1.5px] border-[var(--border-neutral)] bg-card-soft pl-9 pr-3 text-[13px] text-text-1 outline-none focus:border-brand focus:shadow-[0_0_0_3px_rgba(87,26,100,0.1)]"
              />
            </div>
            <SelectFilter
              value={catFilter}
              onChange={setCatFilter}
              options={['ALL', ...categories]}
              renderOption={(o) => (o === 'ALL' ? 'All categories' : o)}
            />
            <SelectFilter
              value={statusFilter}
              onChange={(v) => setStatusFilter(v as 'ALL' | ClaimStatusValue)}
              options={['ALL', ...STATUS_FILTERS]}
              renderOption={(o) => (o === 'ALL' ? 'All statuses' : tabLabel(o as TabValue))}
            />
            {hasFilters && (
              <button
                type="button"
                onClick={clearFilters}
                className="h-[38px] rounded-lg border border-[var(--border-soft)] bg-card-soft px-3 text-[13px] text-text-2 hover:text-text-1"
              >
                Clear
              </button>
            )}
            <Link
              href="/claims/new"
              className="bg-brand-grad flex h-[38px] shrink-0 items-center gap-1 rounded-[9px] px-4.5 text-[13px] font-bold text-white shadow-[0_3px_12px_rgba(87,26,100,0.21)]"
            >
              <Plus className="h-3.5 w-3.5" />
              New Claim
            </Link>
          </>
        )}
      </div>

      {/* Mobile filter drawer */}
      {isMobile && filtersOpen && (
        <div className="mx-4 mb-3 rounded-[10px] border border-[var(--border-soft)] bg-card-soft p-3.5 shadow-soft">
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
            <SelectFilter
              fluid
              value={catFilter}
              onChange={setCatFilter}
              options={['ALL', ...categories]}
              renderOption={(o) => (o === 'ALL' ? 'All categories' : o)}
            />
            <SelectFilter
              fluid
              value={statusFilter}
              onChange={(v) => setStatusFilter(v as 'ALL' | ClaimStatusValue)}
              options={['ALL', ...STATUS_FILTERS]}
              renderOption={(o) => (o === 'ALL' ? 'All statuses' : tabLabel(o as TabValue))}
            />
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

      <div className="px-4 pb-7 md:px-10">
        <div className="overflow-hidden rounded-[14px] bg-card-soft shadow-soft">
          {/* Tabs */}
          <div className="flex overflow-x-auto border-b border-[var(--border-soft)] px-1.5 [scrollbar-width:none]">
            {TABS.map((t) => {
              const active = t === tab
              const cnt = counts.get(t) ?? 0
              return (
                <button
                  key={t}
                  type="button"
                  onClick={() => setTab(t)}
                  className={cn(
                    'flex h-[46px] shrink-0 items-center gap-1.5 whitespace-nowrap px-3.5 text-[13px] -mb-px',
                    'border-b-[2.5px] transition-colors',
                    active
                      ? 'border-brand font-bold text-brand'
                      : 'border-transparent font-medium text-text-2 hover:text-text-1',
                  )}
                >
                  {tabLabel(t)}
                  <span
                    className={cn(
                      'rounded-full px-[7px] py-[2px] text-[11px] font-bold leading-none',
                      active ? 'bg-brand-light text-brand' : 'bg-[#F3F4F6] text-text-3',
                    )}
                  >
                    {cnt}
                  </span>
                </button>
              )
            })}
          </div>

          {hasFilters && (
            <div className="border-b border-[var(--border-soft)] bg-[#FAFAFA] px-[18px] py-2 text-[12px] text-text-2">
              {filtered.length} result{filtered.length !== 1 ? 's' : ''} matching filters
            </div>
          )}

          <ClaimsList claims={filtered} isMobile={isMobile} />
        </div>
      </div>
    </div>
  )
}

function SelectFilter<T extends string>({
  value,
  onChange,
  options,
  renderOption,
  fluid,
}: {
  value: T
  onChange: (v: T) => void
  options: readonly T[]
  renderOption: (o: T) => string
  fluid?: boolean
}) {
  const isPlaceholder = value === 'ALL'
  return (
    <select
      value={value}
      onChange={(e) => onChange(e.target.value as T)}
      className={cn(
        'h-[38px] cursor-pointer rounded-lg border-[1.5px] border-[var(--border-neutral)] bg-card-soft px-2.5 text-[13px] outline-none focus:border-brand',
        fluid && 'h-9 w-full bg-page',
        isPlaceholder ? 'text-text-3' : 'text-text-1',
      )}
    >
      {options.map((opt) => (
        <option key={opt} value={opt}>
          {renderOption(opt)}
        </option>
      ))}
    </select>
  )
}

function ClaimsList({ claims, isMobile }: { claims: ClaimRow[]; isMobile: boolean }) {
  if (claims.length === 0) {
    return (
      <div className="px-5 py-12 text-center text-[14px] text-text-3">No claims found.</div>
    )
  }

  if (isMobile) {
    return (
      <div>
        {claims.map((c, i) => (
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
                <div className="mb-1.5 flex items-center gap-2">
                  <span className="rounded-[5px] bg-brand-hero px-2 py-[3px] text-[11px] font-bold text-text-1">
                    {c.categories?.name ?? '—'}
                  </span>
                  <StatusPill status={c.status as ClaimStatusValue} />
                </div>
                <div className="truncate text-[13px] leading-snug text-text-2">
                  {c.description ?? '—'}
                </div>
                <div className="mt-1 text-[11px] text-text-3">{formatDate(c.expense_date)}</div>
              </div>
              <div className="shrink-0 text-right">
                <div className="text-[16px] font-extrabold tracking-[-0.02em] text-text-1 tabular-nums">
                  {formatHKD(Number(c.amount))}
                </div>
                <span className="text-[12px] font-bold text-brand">View →</span>
              </div>
            </div>
          </Link>
        ))}
      </div>
    )
  }

  return (
    <div className="overflow-x-auto">
      <table className="w-full border-collapse text-[14px]">
        <colgroup>
          <col className="w-[130px]" />
          <col className="w-[140px]" />
          <col />
          <col className="w-[140px]" />
          <col className="w-[120px]" />
          <col className="w-[100px]" />
        </colgroup>
        <thead>
          <tr className="border-b border-[var(--border-soft)] bg-[#FDFBFF]">
            <Th>Date</Th>
            <Th>Category</Th>
            <Th>Description</Th>
            <Th align="right">Amount</Th>
            <Th>Status</Th>
            <Th>{''}</Th>
          </tr>
        </thead>
        <tbody>
          {claims.map((c, i) => (
            <tr
              key={c.id}
              className={cn(
                'transition-colors hover:bg-[#FAF5FD]',
                i < claims.length - 1 && 'border-b border-[var(--border-soft)]',
              )}
            >
              <td className="whitespace-nowrap px-[18px] py-3.5 text-[13px] text-text-2">
                {formatDate(c.expense_date)}
              </td>
              <td className="px-[18px] py-3.5">
                <span className="rounded-md bg-brand-hero px-2.5 py-1 text-[12px] font-bold text-text-1">
                  {c.categories?.name ?? '—'}
                </span>
              </td>
              <td className="max-w-[260px] truncate px-[18px] py-3.5 text-[13px] text-text-2">
                {c.description ?? '—'}
              </td>
              <td className="whitespace-nowrap px-[18px] py-3.5 text-right text-[14px] font-extrabold tracking-[-0.02em] text-text-1 tabular-nums">
                {formatHKD(Number(c.amount))}
              </td>
              <td className="px-[18px] py-3.5">
                <StatusPill status={c.status as ClaimStatusValue} />
              </td>
              <td className="px-[18px] py-3.5">
                <Link
                  href={`/claims/${c.id}`}
                  className="text-[13px] font-bold text-brand hover:opacity-80"
                >
                  View →
                </Link>
              </td>
            </tr>
          ))}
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
