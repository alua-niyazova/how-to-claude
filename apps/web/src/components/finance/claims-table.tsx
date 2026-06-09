'use client'

import { useMemo, useState } from 'react'
import Link from 'next/link'
import { Search, SlidersHorizontal, Download } from 'lucide-react'
import { cn } from '@/lib/utils'
import { useIsMobile } from '@/lib/hooks/use-is-mobile'
import { formatHKD, formatDate } from '@expense/shared/formatters'
import type { ClaimRow } from '@/app/actions/claims'
import type { Category } from '@/app/actions/categories'
import type { Department } from '@/app/actions/departments'

interface FinanceClaimsTableProps {
  claims: ClaimRow[]
  categories: Category[]
  departments: Department[]
}

export function FinanceClaimsTable({ claims, categories, departments }: FinanceClaimsTableProps) {
  const isMobile = useIsMobile()
  const [categoryFilter, setCategoryFilter] = useState('ALL')
  const [departmentFilter, setDepartmentFilter] = useState('ALL')
  const [dateFrom, setDateFrom] = useState('')
  const [dateTo, setDateTo] = useState('')
  const [search, setSearch] = useState('')
  const [filtersOpen, setFiltersOpen] = useState(false)

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase()
    return claims.filter((c) => {
      if (categoryFilter !== 'ALL' && c.category_id !== categoryFilter) return false
      if (dateFrom && c.expense_date < dateFrom) return false
      if (dateTo && c.expense_date > dateTo) return false
      if (departmentFilter !== 'ALL') {
        const claimant = c.claimant as { department_id: string } | null
        if (claimant?.department_id !== departmentFilter) return false
      }
      if (q) {
        const claimant = c.claimant as { name: string } | null
        const catName = (c.categories as { name: string } | null)?.name ?? ''
        if (
          !claimant?.name.toLowerCase().includes(q) &&
          !catName.toLowerCase().includes(q) &&
          !(c.description ?? '').toLowerCase().includes(q)
        )
          return false
      }
      return true
    })
  }, [claims, categoryFilter, departmentFilter, dateFrom, dateTo, search])

  const hasFilters =
    categoryFilter !== 'ALL' || departmentFilter !== 'ALL' || !!dateFrom || !!dateTo || !!search

  const clearFilters = () => {
    setCategoryFilter('ALL')
    setDepartmentFilter('ALL')
    setDateFrom('')
    setDateTo('')
    setSearch('')
    setFiltersOpen(false)
  }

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
          <Link
            href="/finance/export"
            className="bg-brand-grad ml-auto flex h-9 items-center gap-1.5 rounded-lg px-3.5 text-[13px] font-bold text-white shadow-[0_3px_12px_rgba(87,26,100,0.21)]"
          >
            <Download className="h-3.5 w-3.5" />
            Export
          </Link>
        </div>
      ) : (
        <div className="mb-4 flex flex-wrap items-end gap-2.5">
          <div className="relative flex items-center">
            <Search className="pointer-events-none absolute left-3 h-3.5 w-3.5 text-text-3" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Employee, category, description…"
              className="h-[38px] w-[280px] rounded-lg border-[1.5px] border-[var(--border-neutral)] bg-card-soft pl-9 pr-3 text-[13px] text-text-1 outline-none focus:border-brand focus:shadow-[0_0_0_3px_rgba(87,26,100,0.1)]"
            />
          </div>
          <Selector
            value={categoryFilter}
            onChange={setCategoryFilter}
            placeholder="ALL"
            renderPlaceholder={() => 'All categories'}
            options={categories.map((c) => ({ value: c.id, label: c.name }))}
          />
          <Selector
            value={departmentFilter}
            onChange={setDepartmentFilter}
            placeholder="ALL"
            renderPlaceholder={() => 'All departments'}
            options={departments.map((d) => ({ value: d.id, label: d.name }))}
          />
          <input
            type="date"
            value={dateFrom}
            onChange={(e) => setDateFrom(e.target.value)}
            className="h-[38px] cursor-pointer rounded-lg border-[1.5px] border-[var(--border-neutral)] bg-card-soft px-2.5 text-[13px] outline-none focus:border-brand"
            placeholder="From"
            aria-label="From date"
          />
          <input
            type="date"
            value={dateTo}
            onChange={(e) => setDateTo(e.target.value)}
            className="h-[38px] cursor-pointer rounded-lg border-[1.5px] border-[var(--border-neutral)] bg-card-soft px-2.5 text-[13px] outline-none focus:border-brand"
            placeholder="To"
            aria-label="To date"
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
          <span className="ml-auto text-[12px] text-text-3">
            {filtered.length} claim{filtered.length !== 1 ? 's' : ''}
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
            <Selector
              fluid
              value={categoryFilter}
              onChange={setCategoryFilter}
              placeholder="ALL"
              renderPlaceholder={() => 'All categories'}
              options={categories.map((c) => ({ value: c.id, label: c.name }))}
            />
            <Selector
              fluid
              value={departmentFilter}
              onChange={setDepartmentFilter}
              placeholder="ALL"
              renderPlaceholder={() => 'All departments'}
              options={departments.map((d) => ({ value: d.id, label: d.name }))}
            />
            <div className="grid grid-cols-2 gap-2">
              <input
                type="date"
                value={dateFrom}
                onChange={(e) => setDateFrom(e.target.value)}
                className="h-9 cursor-pointer rounded-lg border-[1.5px] border-[var(--border-neutral)] bg-page px-2.5 text-[13px] outline-none focus:border-brand"
                aria-label="From date"
              />
              <input
                type="date"
                value={dateTo}
                onChange={(e) => setDateTo(e.target.value)}
                className="h-9 cursor-pointer rounded-lg border-[1.5px] border-[var(--border-neutral)] bg-page px-2.5 text-[13px] outline-none focus:border-brand"
                aria-label="To date"
              />
            </div>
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
        {filtered.length === 0 ? (
          <div className="px-5 py-12 text-center text-[14px] text-text-3">No claims found.</div>
        ) : isMobile ? (
          <MobileList claims={filtered} />
        ) : (
          <DesktopTable claims={filtered} />
        )}
        <div className="border-t border-[var(--border-soft)] px-[18px] py-2.5 text-[12px] text-text-3">
          {filtered.length} claim{filtered.length !== 1 ? 's' : ''}
        </div>
      </div>
    </div>
  )
}

function Selector({
  value,
  onChange,
  placeholder,
  renderPlaceholder,
  options,
  fluid,
}: {
  value: string
  onChange: (v: string) => void
  placeholder: string
  renderPlaceholder: () => string
  options: { value: string; label: string }[]
  fluid?: boolean
}) {
  const isPlaceholder = value === placeholder
  return (
    <select
      value={value}
      onChange={(e) => onChange(e.target.value)}
      className={cn(
        'cursor-pointer rounded-lg border-[1.5px] border-[var(--border-neutral)] bg-card-soft text-[13px] outline-none focus:border-brand',
        fluid ? 'h-9 w-full bg-page px-2.5' : 'h-[38px] px-2.5',
        isPlaceholder ? 'text-text-3' : 'text-text-1',
      )}
    >
      <option value={placeholder}>{renderPlaceholder()}</option>
      {options.map((o) => (
        <option key={o.value} value={o.value}>
          {o.label}
        </option>
      ))}
    </select>
  )
}

function MobileList({ claims }: { claims: ClaimRow[] }) {
  return (
    <div>
      {claims.map((c, i) => {
        const claimant = c.claimant as { name: string } | null
        const cat = c.categories as { name: string } | null
        return (
          <div
            key={c.id}
            className={cn(
              'px-4 py-4',
              i < claims.length - 1 && 'border-b border-[var(--border-soft)]',
            )}
          >
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0 flex-1">
                <div className="mb-1 flex items-center gap-2">
                  <span className="rounded-[5px] bg-brand-hero px-2 py-[2px] text-[11px] font-bold text-text-1">
                    {cat?.name ?? '—'}
                  </span>
                </div>
                <div className="mb-0.5 text-[13px] font-bold text-text-1">
                  {claimant?.name ?? '—'}
                </div>
                <div className="truncate text-[12px] text-text-2">{c.description ?? '—'}</div>
              </div>
              <div className="shrink-0 text-right">
                <div className="text-[15px] font-extrabold tracking-[-0.02em] text-text-1 tabular-nums">
                  {formatHKD(Number(c.amount))}
                </div>
                <div className="mt-1 text-[11px] text-text-3">{formatDate(c.expense_date)}</div>
                {c.receipt_url && (
                  <a
                    href={`/api/receipts/${c.id}`}
                    target="_blank"
                    rel="noreferrer"
                    className="mt-1 inline-block text-[12px] font-bold text-brand"
                  >
                    Receipt →
                  </a>
                )}
              </div>
            </div>
          </div>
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
          <col className="w-[130px]" />
          <col className="w-[160px]" />
          <col className="w-[140px]" />
          <col />
          <col className="w-[140px]" />
          <col className="w-[100px]" />
        </colgroup>
        <thead>
          <tr className="border-b border-[var(--border-soft)] bg-brand-hero">
            <Th>Date</Th>
            <Th>Employee</Th>
            <Th>Category</Th>
            <Th>Description</Th>
            <Th align="right">Amount</Th>
            <Th>Receipt</Th>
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
                <td className="whitespace-nowrap px-[18px] py-3.5 text-[13px] text-text-2">
                  {formatDate(c.expense_date)}
                </td>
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
                <td className="px-[18px] py-3.5">
                  {c.receipt_url ? (
                    <a
                      href={`/api/receipts/${c.id}`}
                      target="_blank"
                      rel="noreferrer"
                      className="text-[13px] font-bold text-brand hover:opacity-80"
                    >
                      View →
                    </a>
                  ) : (
                    <span className="text-[13px] text-text-3">—</span>
                  )}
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
