import { redirect } from 'next/navigation'
import { CircleX } from 'lucide-react'
import { getClaimById } from '@/app/actions/claims'
import { createClient } from '@/lib/supabase/server'
import { getPermissionsFromUser } from '@expense/shared/permissions'
import { formatHKD, formatDate } from '@expense/shared/formatters'
import { ClaimActions } from '@/components/claims/claim-actions'
import { BackButton } from '@/components/claims/back-button'
import { ReceiptPreview } from '@/components/claims/receipt-preview'
import { StatusPill, type ClaimStatusValue } from '@/components/ui/status-pill'

interface PageProps {
  params: Promise<{ id: string }>
}

export default async function ClaimDetailPage({ params }: PageProps) {
  const { id } = await params
  const { data: claim, error } = await getClaimById(id)

  if (!claim || error) redirect('/claims')

  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  const { data: currentUser } = await supabase
    .from('users')
    .select('id')
    .eq('supabase_auth_id', user!.id)
    .single()

  const isOwner = !!currentUser && claim.claimant_id === currentUser.id
  const canApprove = getPermissionsFromUser(user).includes('CLAIM_APPROVE')
  const backHref = !isOwner && canApprove ? '/team?tab=claims' : '/claims'
  const backLabel = !isOwner && canApprove ? 'My Team' : 'My Claims'

  const category = claim.categories as { name: string } | null
  const claimant = claim.claimant as { name: string; department_id: string } | null
  const manager = claim.approving_manager as { name: string } | null
  const status = claim.status as ClaimStatusValue

  return (
    <div className="bg-page">
      <div className="mx-auto max-w-[820px] px-4 py-6 md:px-10 md:py-9">
        <div className="mb-8 flex items-center justify-between">
          <BackButton href={backHref} label={backLabel} />
        </div>

        <div className="flex flex-col gap-5">
          {/* Hero card */}
          <div className="rounded-[14px] bg-card-soft p-7 shadow-soft md:px-9 md:py-8">
            <div className="mb-6 flex flex-wrap items-start justify-between gap-4">
              <div>
                <div className="mb-2.5 text-[11px] font-bold uppercase tracking-[0.1em] text-text-3">
                  Claim #{claim.id.slice(0, 8)}
                </div>
                <div className="mb-2 text-[36px] font-extrabold leading-none tracking-[-0.05em] text-text-1 md:text-[44px]">
                  {formatHKD(Number(claim.amount))}
                </div>
                <div className="text-[15px] font-medium text-text-2">
                  {claim.description ?? '—'}
                </div>
              </div>
              <div className="flex flex-col items-end gap-2.5">
                <StatusPill status={status} />
                <div className="text-[12px] text-text-3">
                  {claim.submitted_at
                    ? `Submitted ${formatDate(claim.submitted_at)}`
                    : 'Not submitted'}
                </div>
              </div>
            </div>

            <div className="mb-6 h-px bg-[var(--border-soft)]" />

            <div className="grid grid-cols-2 gap-x-5 gap-y-3.5 md:grid-cols-3 md:gap-y-5">
              <InfoBox label="Category" value={category?.name} />
              <InfoBox label="Expense Date" value={formatDate(claim.expense_date)} />
              <InfoBox
                label="Submitted"
                value={claim.submitted_at ? formatDate(claim.submitted_at) : null}
              />
              <InfoBox label="Employee" value={claimant?.name} />
              <InfoBox label="Approving Manager" value={manager?.name} />
              <InfoBox
                label={status === 'APPROVED' ? 'Approved' : status === 'REJECTED' ? 'Rejected' : 'Updated'}
                value={
                  status === 'APPROVED' && claim.approved_at
                    ? formatDate(claim.approved_at)
                    : status === 'REJECTED' && claim.updated_at
                      ? formatDate(claim.updated_at)
                      : claim.updated_at
                        ? formatDate(claim.updated_at)
                        : null
                }
              />
            </div>
          </div>

          {/* Description + receipt card */}
          <div className="rounded-[14px] bg-card-soft p-6 shadow-soft md:px-7 md:py-6">
            <div className="mb-2.5 text-[12px] font-bold uppercase tracking-[0.08em] text-text-3">
              Description
            </div>
            <p className="mb-6 text-[14px] leading-[1.7] text-text-1">
              {claim.description ?? 'No description provided.'}
            </p>

            {claim.receipt_url ? (
              <>
                <div className="mb-5 h-px bg-[var(--border-soft)]" />
                <ReceiptPreview
                  claimId={claim.id}
                  filename={claim.receipt_filename ?? 'receipt'}
                  mimeType={claim.receipt_mime_type}
                />
              </>
            ) : null}
          </div>

          {/* Rejection reason */}
          {status === 'REJECTED' && claim.rejection_reason && (
            <div className="rounded-[14px] border-[1.5px] border-[#FECACA] bg-[#FEF2F2] px-6 py-5">
              <div className="mb-2.5 flex items-center gap-2">
                <CircleX className="h-[15px] w-[15px] text-[#B91C1C]" />
                <div className="text-[12px] font-bold uppercase tracking-[0.08em] text-[#B91C1C]">
                  Reason for Rejection
                </div>
              </div>
              <p className="whitespace-pre-line text-[14px] leading-[1.7] text-[#7F1D1D]">
                {claim.rejection_reason}
              </p>
            </div>
          )}

          {/* Actions */}
          <ClaimActions claim={claim} isOwner={isOwner} canApprove={canApprove} />
        </div>
      </div>
    </div>
  )
}

function InfoBox({ label, value }: { label: string; value?: string | null }) {
  return (
    <div className="flex flex-col gap-1">
      <div className="text-[11px] font-bold uppercase tracking-[0.08em] text-text-3">{label}</div>
      <div className="text-[14px] font-semibold text-text-1">{value ?? '—'}</div>
    </div>
  )
}
