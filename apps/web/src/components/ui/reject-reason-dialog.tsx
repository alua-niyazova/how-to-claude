'use client'

import { useEffect, useState } from 'react'
import { TriangleAlert, X } from 'lucide-react'
import { cn } from '@/lib/utils'

interface RejectReasonDialogProps {
  onClose: () => void
  title?: string
  description: string
  count?: number
  pending?: boolean
  onConfirm: (reason: string) => void
}

/**
 * Mount this component only while the reject flow is active —
 * unmount on close so internal state (the reason field) resets cleanly.
 *
 *   {rejectTarget && <RejectReasonDialog onClose={() => setRejectTarget(null)} ... />}
 */
export function RejectReasonDialog({
  onClose,
  title = 'Reject this claim?',
  description,
  count,
  pending,
  onConfirm,
}: RejectReasonDialogProps) {
  const [reason, setReason] = useState('')

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])

  const valid = reason.trim().length > 0
  const showCountSuffix = count && count > 1

  return (
    <div
      onClick={onClose}
      className="fixed inset-0 z-[10000] flex items-center justify-center bg-[rgba(13,5,23,0.52)] p-6 backdrop-blur-[2px]"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-[460px] rounded-[18px] bg-card-soft p-9 shadow-[0_32px_80px_rgba(0,0,0,0.24)]"
      >
        <div className="mb-4 flex h-11 w-11 items-center justify-center rounded-[12px] bg-[#FEF2F2]">
          <TriangleAlert className="h-5 w-5 text-[#B91C1C]" />
        </div>
        <div className="mb-2 flex items-start justify-between gap-3">
          <div className="text-[18px] font-extrabold tracking-[-0.03em] text-text-1">{title}</div>
          <button
            type="button"
            aria-label="Close"
            onClick={onClose}
            className="-mr-2 -mt-2 rounded-md p-1 text-text-3 hover:text-text-1"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
        <p className="mb-5 text-[14px] leading-[1.7] text-text-2">{description}</p>

        <div className="mb-6">
          <label
            htmlFor="rejectReason"
            className="mb-1.5 flex items-center gap-1 text-[12px] font-bold tracking-[0.03em] text-text-2"
          >
            Reason for rejection <span className="text-[#B91C1C]">*</span>
          </label>
          <textarea
            id="rejectReason"
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            placeholder="Explain why this claim is being rejected. The submitter will see this message."
            rows={3}
            autoFocus
            className={cn(
              'w-full rounded-[9px] border-[1.5px] px-3.5 py-2.5 text-[13px] leading-[1.6] text-text-1 outline-none transition-colors',
              valid
                ? 'border-[var(--border-neutral)] bg-card-soft focus:border-[#B91C1C]'
                : 'border-[#FECACA] bg-[#FFF9F9] focus:border-[#B91C1C]',
            )}
          />
          {!valid && reason !== '' && (
            <div className="mt-1 text-[12px] text-[#B91C1C]">
              A reason is required before rejecting.
            </div>
          )}
        </div>

        <div className="flex gap-2.5">
          <button
            type="button"
            disabled={!valid || pending}
            onClick={() => valid && onConfirm(reason.trim())}
            className={cn(
              'flex h-11 flex-1 items-center justify-center rounded-[10px] text-[14px] font-bold transition-all',
              valid
                ? 'bg-[#DC2626] text-white shadow-[0_4px_16px_rgba(220,38,38,0.3)] hover:opacity-95'
                : 'cursor-not-allowed bg-[#F3F4F6] text-[#9CA3AF]',
              pending && 'opacity-60',
            )}
          >
            {pending ? 'Rejecting…' : `Reject${showCountSuffix ? ` (${count})` : ''} Claim${showCountSuffix ? 's' : ''}`}
          </button>
          <button
            type="button"
            onClick={onClose}
            className="flex h-11 items-center rounded-[10px] border-[1.5px] border-[var(--border-neutral)] bg-card-soft px-5.5 text-[14px] font-semibold text-text-2 hover:text-text-1"
          >
            Cancel
          </button>
        </div>
      </div>
    </div>
  )
}
