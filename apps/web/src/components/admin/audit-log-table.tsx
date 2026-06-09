'use client'

import { useState, useTransition } from 'react'
import { Search, SlidersHorizontal } from 'lucide-react'
import { cn } from '@/lib/utils'
import { getAuditLogs } from '@/app/actions/audit-log'
import type { AuditLogRow } from '@/app/actions/audit-log'

type EntityKey = 'ALL' | 'ExpenseClaim' | 'user' | 'category' | 'department' | 'policy_rule'

const ENTITY_OPTIONS: { value: EntityKey; label: string }[] = [
  { value: 'ALL',          label: 'All Events' },
  { value: 'ExpenseClaim', label: 'Claim' },
  { value: 'user',         label: 'User' },
  { value: 'department',   label: 'Department' },
  { value: 'category',     label: 'Category' },
  { value: 'policy_rule',  label: 'Policy' },
]

const ENTITY_CFG: Record<string, { bg: string; fg: string; icon: string }> = {
  ExpenseClaim: { bg: '#F0FDF4',                  fg: '#15803D',          icon: '🧾' },
  user:         { bg: 'var(--brand-light)',       fg: 'var(--brand)',     icon: '👤' },
  department:   { bg: '#EFF6FF',                  fg: '#1D4ED8',          icon: '🏢' },
  category:     { bg: '#F5F3FF',                  fg: '#6D28D9',          icon: '🏷' },
  policy_rule:  { bg: '#FFF7ED',                  fg: '#C2410C',          icon: '⚙' },
  default:      { bg: '#F3F4F6',                  fg: '#374151',          icon: '·' },
}

interface AuditLogTableProps {
  initialLogs: AuditLogRow[]
  initialTotal: number
  users: { id: string; name: string }[]
}

export function AuditLogTable({ initialLogs, initialTotal, users }: AuditLogTableProps) {
  const [logs, setLogs] = useState(initialLogs)
  const [total, setTotal] = useState(initialTotal)
  const [page, setPage] = useState(1)
  const [action, setAction] = useState('')
  const [entityType, setEntityType] = useState<EntityKey>('ALL')
  const [userId, setUserId] = useState('ALL')
  const [dateFrom, setDateFrom] = useState('')
  const [dateTo, setDateTo] = useState('')
  const [moreOpen, setMoreOpen] = useState(false)
  const [isPending, startTransition] = useTransition()

  const pageSize = 20
  const totalPages = Math.max(1, Math.ceil(total / pageSize))

  function fetchLogs(
    nextPage: number,
    overrides?: { action?: string; entityType?: EntityKey; userId?: string; dateFrom?: string; dateTo?: string },
  ) {
    const a = overrides?.action !== undefined ? overrides.action : action
    const e = overrides?.entityType !== undefined ? overrides.entityType : entityType
    const u = overrides?.userId !== undefined ? overrides.userId : userId
    const f = overrides?.dateFrom !== undefined ? overrides.dateFrom : dateFrom
    const t = overrides?.dateTo !== undefined ? overrides.dateTo : dateTo
    startTransition(async () => {
      const result = await getAuditLogs({
        action: a || undefined,
        entity_type: e === 'ALL' ? undefined : e,
        user_id: u === 'ALL' ? undefined : u,
        date_from: f || undefined,
        date_to: t || undefined,
        page: nextPage,
      })
      if (result.data) {
        setLogs(result.data)
        setTotal(result.total)
        setPage(nextPage)
      }
    })
  }

  function setEntity(next: EntityKey) {
    setEntityType(next)
    fetchLogs(1, { entityType: next })
  }

  function applyMore() {
    fetchLogs(1)
  }

  function clearAll() {
    setAction('')
    setEntityType('ALL')
    setUserId('ALL')
    setDateFrom('')
    setDateTo('')
    setMoreOpen(false)
    fetchLogs(1, { action: '', entityType: 'ALL', userId: 'ALL', dateFrom: '', dateTo: '' })
  }

  const hasMoreFilters = !!action || userId !== 'ALL' || !!dateFrom || !!dateTo

  return (
    <div className="px-4 pb-7 md:px-10">
      {/* Entity-type chips */}
      <div className="mb-3 flex flex-wrap items-center gap-2">
        {ENTITY_OPTIONS.map((o) => {
          const active = entityType === o.value
          return (
            <button
              key={o.value}
              type="button"
              onClick={() => setEntity(o.value)}
              disabled={isPending}
              className={cn(
                'h-8 rounded-lg border-[1.5px] px-3.5 text-[12px] transition-colors',
                active
                  ? 'border-brand bg-brand-light font-bold text-brand'
                  : 'border-[var(--border-neutral)] bg-card-soft font-medium text-text-2 hover:text-text-1',
              )}
            >
              {o.label}
            </button>
          )
        })}
        <button
          type="button"
          onClick={() => setMoreOpen((o) => !o)}
          className={cn(
            'flex h-8 items-center gap-1.5 rounded-lg border-[1.5px] border-[var(--border-neutral)] bg-card-soft px-3 text-[12px] font-semibold text-text-2 hover:text-text-1',
            hasMoreFilters && 'border-brand text-brand',
          )}
        >
          <SlidersHorizontal className="h-3.5 w-3.5" />
          More{hasMoreFilters ? ' ·' : ''}
        </button>
        <span className="ml-auto text-[12px] text-text-3">
          {total} entr{total === 1 ? 'y' : 'ies'}
        </span>
      </div>

      {/* Advanced filter drawer */}
      {moreOpen && (
        <div className="mb-3 rounded-[10px] border border-[var(--border-soft)] bg-card-soft p-4 shadow-soft">
          <div className="grid grid-cols-1 gap-3 md:grid-cols-2 lg:grid-cols-4">
            <div>
              <label className="mb-1 block text-[12px] font-bold tracking-[0.03em] text-text-2">
                Action
              </label>
              <div className="relative">
                <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-text-3" />
                <input
                  value={action}
                  onChange={(e) => setAction(e.target.value)}
                  placeholder="e.g. CLAIM_APPROVED"
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') applyMore()
                  }}
                  className="h-9 w-full rounded-lg border-[1.5px] border-[var(--border-neutral)] bg-card-soft pl-8 pr-3 text-[13px] outline-none focus:border-brand"
                />
              </div>
            </div>
            <div>
              <label className="mb-1 block text-[12px] font-bold tracking-[0.03em] text-text-2">
                User
              </label>
              <select
                value={userId}
                onChange={(e) => setUserId(e.target.value)}
                className={cn(
                  'h-9 w-full cursor-pointer rounded-lg border-[1.5px] border-[var(--border-neutral)] bg-card-soft px-2.5 text-[13px] outline-none focus:border-brand',
                  userId === 'ALL' ? 'text-text-3' : 'text-text-1',
                )}
              >
                <option value="ALL">All users</option>
                {users.map((u) => (
                  <option key={u.id} value={u.id}>
                    {u.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1 block text-[12px] font-bold tracking-[0.03em] text-text-2">
                From
              </label>
              <input
                type="date"
                value={dateFrom}
                onChange={(e) => setDateFrom(e.target.value)}
                className="h-9 w-full cursor-pointer rounded-lg border-[1.5px] border-[var(--border-neutral)] bg-card-soft px-2.5 text-[13px] outline-none focus:border-brand"
              />
            </div>
            <div>
              <label className="mb-1 block text-[12px] font-bold tracking-[0.03em] text-text-2">
                To
              </label>
              <input
                type="date"
                value={dateTo}
                onChange={(e) => setDateTo(e.target.value)}
                className="h-9 w-full cursor-pointer rounded-lg border-[1.5px] border-[var(--border-neutral)] bg-card-soft px-2.5 text-[13px] outline-none focus:border-brand"
              />
            </div>
          </div>
          <div className="mt-3 flex gap-2">
            <button
              type="button"
              onClick={applyMore}
              disabled={isPending}
              className="bg-brand-grad flex h-9 items-center rounded-[8px] px-4 text-[12px] font-bold text-white disabled:opacity-60"
            >
              {isPending ? 'Loading…' : 'Apply'}
            </button>
            <button
              type="button"
              onClick={clearAll}
              disabled={isPending}
              className="flex h-9 items-center rounded-[8px] border-[1.5px] border-[var(--border-neutral)] bg-card-soft px-3.5 text-[12px] font-semibold text-text-2 hover:text-text-1"
            >
              Clear all
            </button>
          </div>
        </div>
      )}

      <div className="overflow-hidden rounded-[14px] bg-card-soft shadow-soft">
        {logs.length === 0 ? (
          <div className="px-5 py-12 text-center text-[14px] text-text-3">No log entries found.</div>
        ) : (
          logs.map((log, i) => {
            const cfg = ENTITY_CFG[log.entity_type] ?? ENTITY_CFG.default
            const actor = log.user as { name: string; email: string } | null
            const ts = new Date(log.created_at)
            const stamp = `${ts.toLocaleDateString('en-HK')} ${ts.toLocaleTimeString('en-HK', { hour: '2-digit', minute: '2-digit' })}`
            return (
              <div
                key={log.id}
                className={cn(
                  'flex items-start gap-4 px-5 py-4',
                  i < logs.length - 1 && 'border-b border-[var(--border-soft)]',
                )}
              >
                <div
                  className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[9px] text-[15px]"
                  style={{ background: cfg.bg, color: cfg.fg }}
                >
                  {cfg.icon}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="mb-0.5 flex flex-wrap items-baseline gap-2">
                    <span className="font-mono text-[13px] font-bold text-text-1">{log.action}</span>
                    <span
                      className="rounded-full px-2 py-[2px] text-[11px] font-bold capitalize"
                      style={{ background: cfg.bg, color: cfg.fg }}
                    >
                      {log.entity_type}
                    </span>
                  </div>
                  <div className="text-[13px] text-text-2">
                    Entity{' '}
                    <span className="font-mono text-text-3">
                      {log.entity_id ? `${log.entity_id.slice(0, 8)}…` : '—'}
                    </span>
                  </div>
                  <div className="mt-1 text-[11px] text-text-3">
                    by{' '}
                    <span className="font-bold text-text-2">{actor?.name ?? '—'}</span>
                    {log.ip_address && <> · {log.ip_address}</>} · {stamp}
                  </div>
                </div>
              </div>
            )
          })
        )}
      </div>

      {totalPages > 1 && (
        <div className="mt-4 flex items-center justify-between">
          <p className="text-[12px] text-text-3">
            Page {page} of {totalPages}
          </p>
          <div className="flex gap-2">
            <button
              type="button"
              disabled={page <= 1 || isPending}
              onClick={() => fetchLogs(page - 1)}
              className="flex h-9 items-center rounded-[8px] border-[1.5px] border-[var(--border-neutral)] bg-card-soft px-3.5 text-[12px] font-semibold text-text-2 hover:text-text-1 disabled:opacity-50"
            >
              Previous
            </button>
            <button
              type="button"
              disabled={page >= totalPages || isPending}
              onClick={() => fetchLogs(page + 1)}
              className="flex h-9 items-center rounded-[8px] border-[1.5px] border-[var(--border-neutral)] bg-card-soft px-3.5 text-[12px] font-semibold text-text-2 hover:text-text-1 disabled:opacity-50"
            >
              Next
            </button>
          </div>
        </div>
      )}
    </div>
  )
}
