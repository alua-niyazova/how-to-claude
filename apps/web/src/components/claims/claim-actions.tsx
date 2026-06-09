'use client'

import { useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { toast } from 'sonner'
import { ConfirmDialog } from '@/components/ui/confirm-dialog'
import { RejectReasonDialog } from '@/components/ui/reject-reason-dialog'
import { cancelClaim } from '@/app/actions/claims'
import { approveClaim, rejectClaim } from '@/app/actions/approvals'
import { formatHKD } from '@expense/shared/formatters'
import type { ClaimRow } from '@/app/actions/claims'

interface ClaimActionsProps {
  claim: ClaimRow
  isOwner: boolean
  canApprove?: boolean
}

export function ClaimActions({ claim, isOwner, canApprove }: ClaimActionsProps) {
  const router = useRouter()
  const [isPending, startTransition] = useTransition()
  const [confirmCancelOpen, setConfirmCancelOpen] = useState(false)
  const [confirmApproveOpen, setConfirmApproveOpen] = useState(false)
  const [rejectOpen, setRejectOpen] = useState(false)

  const claimant = claim.claimant as { name: string } | null
  const amount = formatHKD(Number(claim.amount))

  function handleCancel() {
    startTransition(async () => {
      const result = await cancelClaim(claim.id)
      if (result.error) toast.error(result.error)
      else {
        toast.success('Claim cancelled')
        router.refresh()
      }
    })
  }

  function handleApprove() {
    setConfirmApproveOpen(false)
    startTransition(async () => {
      const result = await approveClaim(claim.id)
      if (result.error) toast.error(result.error)
      else {
        toast.success('Claim approved')
        router.refresh()
      }
    })
  }

  function handleReject(reason: string) {
    setRejectOpen(false)
    startTransition(async () => {
      const result = await rejectClaim(claim.id, reason)
      if (result.error) toast.error(result.error)
      else {
        toast.success('Claim rejected')
        router.refresh()
      }
    })
  }

  // Manager approving someone else's pending claim
  const showManagerActions =
    !isOwner && !!canApprove && claim.status === 'PENDING'

  // Owner-side actions
  const showEdit =
    isOwner && (claim.status === 'DRAFT' || claim.status === 'REJECTED')
  const showCancel =
    isOwner && (claim.status === 'DRAFT' || claim.status === 'PENDING')
  const editLabel = claim.status === 'REJECTED' ? 'Edit & Resubmit' : 'Edit Claim'

  if (!showEdit && !showCancel && !showManagerActions) return null

  return (
    <>
      <div className="flex flex-wrap gap-2.5 pt-1">
        {showManagerActions && (
          <>
            <button
              type="button"
              onClick={() => setConfirmApproveOpen(true)}
              disabled={isPending}
              className="bg-brand-grad flex h-[42px] items-center rounded-[9px] px-5.5 text-[14px] font-bold tracking-[-0.01em] text-white shadow-[0_3px_12px_rgba(87,26,100,0.21)] disabled:opacity-60"
            >
              {isPending ? 'Approving…' : 'Approve Claim'}
            </button>
            <button
              type="button"
              onClick={() => setRejectOpen(true)}
              disabled={isPending}
              className="flex h-[42px] items-center rounded-[9px] border-[1.5px] border-[#FECACA] bg-[#FEF2F2] px-5.5 text-[14px] font-semibold text-[#B91C1C] disabled:opacity-60"
            >
              Reject Claim
            </button>
          </>
        )}

        {showEdit && (
          <Link
            href={`/claims/${claim.id}/edit`}
            className="bg-brand-grad flex h-[42px] items-center rounded-[9px] px-5.5 text-[14px] font-bold tracking-[-0.01em] text-white shadow-[0_3px_12px_rgba(87,26,100,0.21)]"
          >
            {editLabel}
          </Link>
        )}
        {showCancel && (
          <button
            type="button"
            onClick={() => setConfirmCancelOpen(true)}
            disabled={isPending}
            className="flex h-[42px] items-center rounded-[9px] border-[1.5px] border-[#FECACA] bg-[#FEF2F2] px-5.5 text-[14px] font-semibold text-[#B91C1C] disabled:opacity-60"
          >
            {isPending ? 'Cancelling…' : 'Cancel Claim'}
          </button>
        )}
      </div>

      <ConfirmDialog
        open={confirmCancelOpen}
        onOpenChange={setConfirmCancelOpen}
        title="Cancel this claim?"
        description={`You're withdrawing your ${amount} claim${
          claim.description ? ` for "${claim.description}"` : ''
        }. This action cannot be undone.`}
        confirmLabel="Cancel Claim"
        variant="destructive"
        onConfirm={handleCancel}
        disabled={isPending}
      />

      <ConfirmDialog
        open={confirmApproveOpen}
        onOpenChange={setConfirmApproveOpen}
        title="Approve this claim?"
        description={`You're approving ${amount} submitted by ${claimant?.name ?? 'this employee'}${
          claim.description ? ` for "${claim.description}"` : ''
        }. They will be notified immediately.`}
        confirmLabel="Approve Claim"
        onConfirm={handleApprove}
        disabled={isPending}
      />

      {rejectOpen && (
        <RejectReasonDialog
          onClose={() => setRejectOpen(false)}
          description={`You're rejecting the ${amount} claim by ${
            claimant?.name ?? 'this employee'
          }. They will be notified and may resubmit with corrections.`}
          pending={isPending}
          onConfirm={handleReject}
        />
      )}
    </>
  )
}
