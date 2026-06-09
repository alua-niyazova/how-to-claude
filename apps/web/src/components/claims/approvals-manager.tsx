'use client'

import { useMemo, useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { toast } from 'sonner'
import { CheckSquare } from 'lucide-react'
import { cn } from '@/lib/utils'
import { useIsMobile } from '@/lib/hooks/use-is-mobile'
import { formatHKD, formatDate } from '@expense/shared/formatters'
import { ConfirmDialog } from '@/components/ui/confirm-dialog'
import { RejectReasonDialog } from '@/components/ui/reject-reason-dialog'
import { approveClaim, rejectClaim, bulkApproveClaims } from '@/app/actions/approvals'
import type { ClaimRow } from '@/app/actions/claims'

interface ApprovalsManagerProps {
  claims: ClaimRow[]
}

type ApproveTarget = { kind: 'one'; claim: ClaimRow } | { kind: 'bulk'; ids: string[]; amount: number }
type RejectTarget = { claim: ClaimRow }

export function ApprovalsManager({ claims }: ApprovalsManagerProps) {
  const router = useRouter()
  const isMobile = useIsMobile()
  const [selected, setSelected] = useState<Set<string>>(new Set())
  const [approveTarget, setApproveTarget] = useState<ApproveTarget | null>(null)
  const [rejectTarget, setRejectTarget] = useState<RejectTarget | null>(null)
  const [isPending, startTransition] = useTransition()

  const totalAmount = useMemo(
    () => claims.reduce((s, c) => s + Number(c.amount), 0),
    [claims],
  )

  const allSelected = claims.length > 0 && selected.size === claims.length
  const selectedAmount = claims
    .filter((c) => selected.has(c.id))
    .reduce((s, c) => s + Number(c.amount), 0)

  function toggleOne(id: string) {
    setSelected((prev) => {
      const next = new Set(prev)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })
  }

  function toggleAll() {
    if (allSelected) setSelected(new Set())
    else setSelected(new Set(claims.map((c) => c.id)))
  }

  function runApprove(target: ApproveTarget) {
    setApproveTarget(null)
    if (target.kind === 'one') {
      startTransition(async () => {
        const result = await approveClaim(target.claim.id)
        if (result.error) toast.error(result.error)
        else {
          toast.success('Claim approved')
          router.refresh()
        }
      })
    } else {
      startTransition(async () => {
        const result = await bulkApproveClaims(target.ids)
        setSelected(new Set())
        if (result.error) toast.error(result.error)
        else {
          const skip = result.skipped.length > 0 ? `, skipped ${result.skipped.length}` : ''
          toast.success(`Approved ${result.approved.length} claim${result.approved.length !== 1 ? 's' : ''}${skip}`)
          router.refresh()
        }
      })
    }
  }

  function runReject(reason: string) {
    if (!rejectTarget) return
    const id = rejectTarget.claim.id
    setRejectTarget(null)
    startTransition(async () => {
      const result = await rejectClaim(id, reason)
      if (result.error) toast.error(result.error)
      else {
        toast.success('Claim rejected')
        router.refresh()
      }
    })
  }

  return (
    <div className="bg-page">
      <div className="px-4 pt-7 md:px-10">
        <h1 className="mb-5 text-[20px] font-extrabold tracking-[-0.03em] text-text-1 md:text-[24px]">
          Approvals
        </h1>

        {/* Stat strip */}
        <div className="mb-5 grid grid-cols-1 gap-3 sm:grid-cols-2 md:gap-4">
          <StatCard
            label="Pending Claims"
            value={claims.length.toString()}
            sub={`${formatHKD(totalAmount)} total`}
            tone="brand"
          />
          <StatCard
            label="Total Pending"
            value={formatHKD(totalAmount)}
            sub={claims.length > 0 ? 'Awaiting your review' : 'All caught up'}
            tone="neutral"
          />
        </div>
      </div>

      <div className="px-4 pb-7 md:px-10">
        <div className="overflow-hidden rounded-[14px] bg-card-soft shadow-soft">
          {/* Toolbar */}
          <div className="flex items-center justify-between border-b border-[var(--border-soft)] px-1.5 py-2">
            <div className="px-3 text-[13px] font-bold text-text-1">
              Pending Queue
              <span className="ml-2 rounded-full bg-brand-light px-2 py-[2px] text-[11px] font-bold leading-none text-brand">
                {claims.length}
              </span>
            </div>
            <div className="flex items-center gap-2 px-1.5">
              {selected.size > 0 ? (
                <>
                  <button
                    type="button"
                    onClick={() =>
                      setApproveTarget({
                        kind: 'bulk',
                        ids: Array.from(selected),
                        amount: selectedAmount,
                      })
                    }
                    disabled={isPending}
                    className="bg-brand-grad flex h-8 items-center rounded-[7px] px-3.5 text-[12px] font-bold text-white disabled:opacity-60"
                  >
                    Approve ({selected.size})
                  </button>
                  <button
                    type="button"
                    onClick={() => setSelected(new Set())}
                    className="flex h-8 items-center rounded-[7px] border-[1.5px] border-[var(--border-neutral)] bg-card-soft px-2.5 text-[12px] text-text-2 hover:text-text-1"
                  >
                    Clear
                  </button>
                </>
              ) : (
                claims.length > 0 && (
                  <button
                    type="button"
                    onClick={() =>
                      setApproveTarget({
                        kind: 'bulk',
                        ids: claims.map((c) => c.id),
                        amount: totalAmount,
                      })
                    }
                    disabled={isPending}
                    className="bg-brand-grad flex h-8 items-center rounded-[7px] px-3.5 text-[12px] font-bold text-white disabled:opacity-60"
                  >
                    Approve All ({claims.length})
                  </button>
                )
              )}
            </div>
          </div>

          {claims.length === 0 ? (
            <EmptyState />
          ) : isMobile ? (
            <MobileList
              claims={claims}
              selected={selected}
              onToggle={toggleOne}
              onApprove={(c) => setApproveTarget({ kind: 'one', claim: c })}
              onReject={(c) => setRejectTarget({ claim: c })}
            />
          ) : (
            <DesktopTable
              claims={claims}
              selected={selected}
              allSelected={allSelected}
              onToggle={toggleOne}
              onToggleAll={toggleAll}
              onApprove={(c) => setApproveTarget({ kind: 'one', claim: c })}
              onReject={(c) => setRejectTarget({ claim: c })}
              isPending={isPending}
            />
          )}
        </div>
      </div>

      {/* Approve confirm */}
      {approveTarget && (
        <ConfirmDialog
          open={!!approveTarget}
          onOpenChange={(o) => !o && setApproveTarget(null)}
          title={
            approveTarget.kind === 'one'
              ? 'Approve this claim?'
              : `Approve ${approveTarget.ids.length} claims?`
          }
          description={
            approveTarget.kind === 'one'
              ? `You're approving ${formatHKD(Number(approveTarget.claim.amount))} submitted by ${
                  (approveTarget.claim.claimant as { name: string } | null)?.name ?? 'this employee'
                }${approveTarget.claim.description ? ` for "${approveTarget.claim.description}"` : ''}. They will be notified once approved.`
              : `You're approving ${approveTarget.ids.length} claims totalling ${formatHKD(approveTarget.amount)}. Each submitter will be notified.`
          }
          confirmLabel={approveTarget.kind === 'one' ? 'Approve Claim' : 'Approve All'}
          onConfirm={() => runApprove(approveTarget)}
          disabled={isPending}
        />
      )}

      {/* Reject reason dialog */}
      {rejectTarget && (
        <RejectReasonDialog
          onClose={() => setRejectTarget(null)}
          description={`You're rejecting the ${formatHKD(
            Number(rejectTarget.claim.amount),
          )} claim by ${(rejectTarget.claim.claimant as { name: string } | null)?.name ?? 'this employee'}. They will be notified and may resubmit with corrections.`}
          pending={isPending}
          onConfirm={runReject}
        />
      )}
    </div>
  )
}

function StatCard({
  label,
  value,
  sub,
  tone,
}: {
  label: string
  value: string
  sub: string
  tone: 'brand' | 'neutral' | 'success' | 'danger'
}) {
  const styles = {
    brand: 'border-[var(--border-soft)] bg-brand-light',
    neutral: 'border-[var(--border-neutral)] bg-card-soft',
    success: 'border-[#BBF7D0] bg-[#F0FDF4]',
    danger: 'border-[#FECACA] bg-[#FEF2F2]',
  }[tone]
  const valueColor = {
    brand: 'text-brand',
    neutral: 'text-text-1',
    success: 'text-[#15803D]',
    danger: 'text-[#B91C1C]',
  }[tone]
  return (
    <div className={cn('rounded-[14px] border p-3.5 shadow-soft md:px-5 md:py-4', styles)}>
      <div className="mb-1 text-[10px] font-bold uppercase tracking-[0.09em] text-text-3">
        {label}
      </div>
      <div className={cn('mb-0.5 text-[18px] font-extrabold leading-none tracking-[-0.03em] md:text-[22px]', valueColor)}>
        {value}
      </div>
      <div className="text-[11px] text-text-2">{sub}</div>
    </div>
  )
}

function EmptyState() {
  return (
    <div className="flex flex-col items-center gap-3.5 px-5 py-14 text-center">
      <div className="flex h-12 w-12 items-center justify-center rounded-full bg-brand-hero">
        <CheckSquare className="h-5 w-5 text-brand" />
      </div>
      <div>
        <div className="text-[15px] font-bold text-text-1">All caught up</div>
        <div className="mt-1 text-[13px] text-text-2">No claims awaiting your review.</div>
      </div>
    </div>
  )
}

interface RowActionsProps {
  claims: ClaimRow[]
  selected: Set<string>
  onToggle: (id: string) => void
  onApprove: (c: ClaimRow) => void
  onReject: (c: ClaimRow) => void
}

function MobileList({ claims, selected, onToggle, onApprove, onReject }: RowActionsProps) {
  return (
    <div>
      {claims.map((c, i) => {
        const isSel = selected.has(c.id)
        const claimant = c.claimant as { name: string } | null
        const cat = c.categories as { name: string } | null
        return (
          <div
            key={c.id}
            className={cn(
              'px-4 py-4',
              i < claims.length - 1 && 'border-b border-[var(--border-soft)]',
              isSel && 'bg-brand-light',
            )}
          >
            <div className="flex items-start justify-between gap-3">
              <div className="flex min-w-0 flex-1 items-start gap-2.5">
                <input
                  type="checkbox"
                  checked={isSel}
                  onChange={() => onToggle(c.id)}
                  className="mt-1 h-[15px] w-[15px] cursor-pointer accent-[var(--brand)]"
                />
                <div className="min-w-0">
                  <div className="mb-1 text-[13px] font-bold text-text-1">{claimant?.name ?? '—'}</div>
                  <div className="mb-1 flex items-center gap-2">
                    <span className="rounded-[5px] bg-brand-hero px-2 py-[2px] text-[11px] font-bold text-text-1">
                      {cat?.name ?? '—'}
                    </span>
                    <span className="text-[11px] text-text-3">{formatDate(c.expense_date)}</span>
                  </div>
                  <div className="truncate text-[12px] text-text-2">{c.description ?? '—'}</div>
                </div>
              </div>
              <div className="shrink-0 text-right">
                <div className="text-[15px] font-extrabold tracking-[-0.02em] text-text-1 tabular-nums">
                  {formatHKD(Number(c.amount))}
                </div>
              </div>
            </div>
            <div className="mt-3 flex items-center justify-end gap-1.5">
              <Link
                href={`/claims/${c.id}`}
                className="text-[12px] font-bold text-brand"
              >
                View
              </Link>
              <button
                type="button"
                onClick={() => onApprove(c)}
                className="bg-brand-grad ml-2 flex h-7 items-center rounded-md px-2.5 text-[12px] font-bold text-white"
              >
                Approve
              </button>
              <button
                type="button"
                onClick={() => onReject(c)}
                className="flex h-7 items-center rounded-md border-[1.5px] border-[#FECACA] bg-[#FEF2F2] px-2.5 text-[12px] font-semibold text-[#B91C1C]"
              >
                Reject
              </button>
            </div>
          </div>
        )
      })}
    </div>
  )
}

function DesktopTable({
  claims,
  selected,
  allSelected,
  onToggle,
  onToggleAll,
  onApprove,
  onReject,
  isPending,
}: RowActionsProps & { allSelected: boolean; onToggleAll: () => void; isPending: boolean }) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full border-collapse text-[14px]">
        <colgroup>
          <col className="w-11" />
          <col />
          <col />
          <col />
          <col className="w-[120px]" />
          <col className="w-[130px]" />
          <col className="w-[260px]" />
        </colgroup>
        <thead>
          <tr className="border-b border-[var(--border-soft)] bg-[#FDFBFF]">
            <th className="w-11 px-4 py-2.5">
              <input
                type="checkbox"
                checked={allSelected}
                onChange={onToggleAll}
                className="h-[15px] w-[15px] cursor-pointer accent-[var(--brand)]"
              />
            </th>
            <Th>Claimant</Th>
            <Th>Category</Th>
            <Th>Description</Th>
            <Th align="right">Amount</Th>
            <Th>Submitted</Th>
            <Th align="right">{''}</Th>
          </tr>
        </thead>
        <tbody>
          {claims.map((c, i) => {
            const isSel = selected.has(c.id)
            const claimant = c.claimant as { name: string } | null
            const cat = c.categories as { name: string } | null
            return (
              <tr
                key={c.id}
                className={cn(
                  'transition-colors hover:bg-[#FAF5FD]',
                  i < claims.length - 1 && 'border-b border-[var(--border-soft)]',
                  isSel && 'bg-brand-light',
                )}
              >
                <td className="w-11 px-4 py-3.5">
                  <input
                    type="checkbox"
                    checked={isSel}
                    onChange={() => onToggle(c.id)}
                    className="h-[15px] w-[15px] cursor-pointer accent-[var(--brand)]"
                  />
                </td>
                <td className="whitespace-nowrap px-[18px] py-3.5 text-[13px] font-semibold text-text-1">
                  {claimant?.name ?? '—'}
                </td>
                <td className="px-[18px] py-3.5">
                  <span className="rounded-md bg-brand-hero px-2.5 py-1 text-[12px] font-bold text-text-1">
                    {cat?.name ?? '—'}
                  </span>
                </td>
                <td className="max-w-[220px] truncate px-[18px] py-3.5 text-[13px] text-text-2">
                  {c.description ?? '—'}
                </td>
                <td className="whitespace-nowrap px-[18px] py-3.5 text-right text-[14px] font-extrabold tracking-[-0.02em] text-text-1 tabular-nums">
                  {formatHKD(Number(c.amount))}
                </td>
                <td className="whitespace-nowrap px-[18px] py-3.5 text-[12px] text-text-3">
                  {c.submitted_at ? formatDate(c.submitted_at) : '—'}
                </td>
                <td className="px-[18px] py-3.5">
                  <div className="flex items-center justify-end gap-1.5">
                    <Link
                      href={`/claims/${c.id}`}
                      className="mr-1 text-[13px] font-bold text-brand hover:opacity-80"
                    >
                      View
                    </Link>
                    <button
                      type="button"
                      disabled={isPending}
                      onClick={() => onApprove(c)}
                      className="bg-brand-grad flex h-7 items-center rounded-md px-2.5 text-[12px] font-bold text-white disabled:opacity-60"
                    >
                      Approve
                    </button>
                    <button
                      type="button"
                      disabled={isPending}
                      onClick={() => onReject(c)}
                      className="flex h-7 items-center rounded-md border-[1.5px] border-[#FECACA] bg-[#FEF2F2] px-2.5 text-[12px] font-semibold text-[#B91C1C] disabled:opacity-60"
                    >
                      Reject
                    </button>
                  </div>
                </td>
              </tr>
            )
          })}
        </tbody>
      </table>
    </div>
  )
}

function Th({ children, align = 'left' }: { children: React.ReactNode; align?: 'left' | 'right' }) {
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
