'use client'

import { useActionState, useEffect, useRef, useState } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { toast } from 'sonner'
import { UploadCloud } from 'lucide-react'
import { saveDraft, submitClaim, editClaim, resubmitClaim } from '@/app/actions/claims'
import type { ClaimDetail, Approver } from '@/app/actions/claims'
import type { Category } from '@/app/actions/categories'
import { ConfirmDialog } from '@/components/ui/confirm-dialog'
import { toISODateString } from '@expense/shared/formatters'
import { cn } from '@/lib/utils'

interface ClaimFormProps {
  claim?: ClaimDetail
  categories: Category[]
  approvers: Approver[]
  cancelHref: string
}

type UploadState = {
  uploading: boolean
  filename?: string
  url?: string
  hash?: string
  mimeType?: string
  error?: string
}

const fieldClass =
  'h-[42px] w-full rounded-[9px] border-[1.5px] border-[var(--border-neutral)] bg-card-soft px-[13px] text-[14px] text-text-1 outline-none transition-[border-color,box-shadow] placeholder:text-text-3 focus:border-brand focus:shadow-[0_0_0_3px_rgba(87,26,100,0.1)] disabled:opacity-60'

function FieldLabel({
  htmlFor,
  required,
  optional,
  children,
}: {
  htmlFor?: string
  required?: boolean
  optional?: boolean
  children: React.ReactNode
}) {
  return (
    <label
      htmlFor={htmlFor}
      className="mb-1.5 flex items-center gap-1 text-[12px] font-bold tracking-[0.03em] text-text-2"
    >
      {children}
      {required && <span className="text-brand">*</span>}
      {optional && <span className="font-medium text-text-3">(optional)</span>}
    </label>
  )
}

export function ClaimForm({ claim, categories, approvers, cancelHref }: ClaimFormProps) {
  const router = useRouter()
  const isRejected = claim?.status === 'REJECTED'
  const isNew = !claim
  const heading = isNew ? 'New Claim' : isRejected ? 'Edit & Resubmit' : 'Edit Claim'
  const subtitle = isNew
    ? 'Submit an expense for approval.'
    : isRejected
      ? 'Address the reason for rejection and resubmit.'
      : 'Update the details below.'

  const [submitState, submitDispatch, isSubmitPending] = useActionState(
    isRejected ? resubmitClaim : submitClaim,
    null,
  )
  const [draftState, draftDispatch, isDraftPending] = useActionState(
    claim ? editClaim : saveDraft,
    null,
  )

  const resolvedClaimId = claim?.id ?? draftState?.claimId ?? submitState?.claimId

  const [uploadState, setUploadState] = useState<UploadState>({
    uploading: false,
    filename: claim?.receipt_filename ?? undefined,
    url: claim?.receipt_url ?? undefined,
    hash: claim?.receipt_hash ?? undefined,
    mimeType: claim?.receipt_mime_type ?? undefined,
  })

  const [categoryId, setCategoryId] = useState(claim?.category_id ?? '')
  const [managerId, setManagerId] = useState(claim?.approving_manager_id ?? '')
  const [confirmOpen, setConfirmOpen] = useState(false)
  const submitRef = useRef<HTMLButtonElement>(null)

  const submitted = submitState?.success
  useEffect(() => {
    if (submitted) {
      if (submitState.status === 'REJECTED') toast.error('Claim was auto-rejected due to policy violations')
      else toast.success('Claim submitted successfully')
      router.push('/claims')
    }
  }, [submitted, submitState?.status, router])

  const draftSaved = draftState?.success
  useEffect(() => {
    if (draftSaved && !claim) toast.success('Draft saved')
  }, [draftSaved, claim])

  async function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    if (!file) return

    setUploadState({ uploading: true })
    const fd = new FormData()
    fd.append('file', file)

    try {
      const res = await fetch('/api/upload', { method: 'POST', body: fd })
      const json = await res.json()
      if (!res.ok) {
        setUploadState({ uploading: false, error: json.error ?? 'Upload failed' })
        return
      }
      setUploadState({
        uploading: false,
        filename: json.filename,
        url: json.url,
        hash: json.hash,
        mimeType: json.mimeType,
      })
    } catch {
      setUploadState({ uploading: false, error: 'Upload failed' })
    }
  }

  const today = toISODateString()
  const stateError = submitState?.error ?? draftState?.error
  const isPending = isSubmitPending || isDraftPending || uploadState.uploading

  return (
    <div className="bg-page">
      <div className="mx-auto max-w-[820px] px-4 py-6 md:px-10 md:py-9">
        <div className="mb-7">
          <Link
            href={cancelHref}
            className="mb-6 inline-flex items-center gap-2 rounded-lg border border-[var(--border-soft)] bg-card-soft px-3 py-1.5 text-[13px] font-semibold text-text-2 hover:text-text-1"
          >
            ← Back
          </Link>
          <h1 className="mb-1 text-[24px] font-extrabold tracking-[-0.04em] text-text-1 md:text-[28px]">
            {heading}
          </h1>
          <p className="text-[14px] text-text-2">{subtitle}</p>
        </div>

        <form className="rounded-[14px] bg-card-soft p-7 shadow-soft md:px-9 md:py-8" noValidate>
          {resolvedClaimId && (
            <input type="hidden" name="claimId" value={resolvedClaimId} />
          )}
          <input type="hidden" name="categoryId" value={categoryId} />
          <input type="hidden" name="approvingManagerId" value={managerId} />

          <div className="flex flex-col gap-5">
            {/* Amount — large, with HK$ prefix */}
            <div>
              <FieldLabel htmlFor="amount" required>Amount</FieldLabel>
              <div className="relative">
                <span className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-[15px] font-bold text-text-2">
                  HK$
                </span>
                <input
                  id="amount"
                  name="amount"
                  type="number"
                  step="0.01"
                  min="0.01"
                  defaultValue={claim?.amount ?? ''}
                  placeholder="0"
                  required
                  className={cn(
                    fieldClass,
                    'h-[54px] pl-[52px] text-[22px] font-extrabold tracking-[-0.02em]',
                  )}
                />
              </div>
            </div>

            {/* Category + Date */}
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              <div>
                <FieldLabel htmlFor="categoryId" required>Category</FieldLabel>
                <select
                  id="categoryId"
                  value={categoryId}
                  onChange={(e) => setCategoryId(e.target.value)}
                  className={cn(fieldClass, 'cursor-pointer appearance-none')}
                  required
                >
                  <option value="">Select category…</option>
                  {categories.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <FieldLabel htmlFor="expenseDate" required>Expense Date</FieldLabel>
                <input
                  id="expenseDate"
                  name="expenseDate"
                  type="date"
                  max={today}
                  defaultValue={claim?.expense_date ?? today}
                  required
                  className={fieldClass}
                />
              </div>
            </div>

            {/* Approving Manager */}
            <div>
              <FieldLabel htmlFor="approvingManagerIdSelect" required>Approving Manager</FieldLabel>
              <select
                id="approvingManagerIdSelect"
                value={managerId}
                onChange={(e) => setManagerId(e.target.value)}
                className={cn(fieldClass, 'cursor-pointer appearance-none')}
                required
              >
                <option value="">Select manager…</option>
                {approvers.map((a) => (
                  <option key={a.id} value={a.id}>
                    {a.name}
                  </option>
                ))}
              </select>
            </div>

            {/* Description */}
            <div>
              <FieldLabel htmlFor="description" optional>Description</FieldLabel>
              <textarea
                id="description"
                name="description"
                defaultValue={claim?.description ?? ''}
                placeholder="What was this expense for?"
                rows={3}
                maxLength={500}
                className={cn(
                  fieldClass,
                  'h-auto resize-y px-3.5 py-3 leading-[1.6]',
                )}
              />
            </div>

            {/* Receipt */}
            <div>
              <FieldLabel>Receipt</FieldLabel>
              <label
                className={cn(
                  'flex h-20 cursor-pointer items-center justify-center gap-2 rounded-[9px]',
                  'border-[1.5px] border-dashed border-[var(--border-neutral)] bg-[#FAFAFA]',
                  'text-[13px] font-medium text-text-3 transition-colors',
                  'hover:border-brand hover:bg-brand-light',
                  uploadState.uploading && 'cursor-not-allowed opacity-60',
                  uploadState.filename && !uploadState.error && 'text-text-1',
                )}
              >
                <UploadCloud className="h-4 w-4" />
                {uploadState.uploading
                  ? 'Uploading…'
                  : uploadState.filename
                    ? uploadState.filename
                    : 'Upload receipt (PDF, JPG, PNG)'}
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp,application/pdf"
                  onChange={handleFileChange}
                  disabled={uploadState.uploading}
                  className="hidden"
                />
              </label>
              {uploadState.error && (
                <p className="mt-1.5 text-[12px] text-[#B91C1C]">{uploadState.error}</p>
              )}
              {uploadState.url && <input type="hidden" name="receiptUrl" value={uploadState.url} />}
              {uploadState.hash && <input type="hidden" name="receiptHash" value={uploadState.hash} />}
              {uploadState.filename && (
                <input type="hidden" name="receiptFilename" value={uploadState.filename} />
              )}
              {uploadState.mimeType && (
                <input type="hidden" name="receiptMimeType" value={uploadState.mimeType} />
              )}
            </div>

            {stateError && (
              <div className="rounded-[9px] border border-[#FECACA] bg-[#FEF2F2] px-3 py-2.5 text-[13px] font-medium text-[#B91C1C]">
                {stateError}
              </div>
            )}

            {/* Hidden submit triggered after confirm */}
            <button ref={submitRef} type="submit" formAction={submitDispatch} hidden />

            <div className="flex flex-wrap items-center gap-2.5 pt-1">
              <button
                type="button"
                onClick={() => setConfirmOpen(true)}
                disabled={isPending}
                className="bg-brand-grad flex h-[42px] items-center rounded-[9px] px-5.5 text-[14px] font-bold tracking-[-0.01em] text-white shadow-[0_3px_12px_rgba(87,26,100,0.21)] disabled:opacity-60"
              >
                {isSubmitPending ? 'Submitting…' : isRejected ? 'Resubmit' : 'Submit for Approval'}
              </button>
              <button
                type="submit"
                formAction={draftDispatch}
                disabled={isPending}
                className="flex h-[42px] items-center rounded-[9px] border-[1.5px] border-[var(--border-neutral)] bg-card-soft px-5.5 text-[14px] font-semibold text-text-2 hover:text-text-1 disabled:opacity-60"
              >
                {isDraftPending ? 'Saving…' : 'Save as Draft'}
              </button>
              <Link
                href={cancelHref}
                className="ml-auto flex h-[42px] items-center rounded-[9px] border-[1.5px] border-[var(--border-neutral)] bg-card-soft px-5.5 text-[14px] font-semibold text-text-2 hover:text-text-1"
              >
                Cancel
              </Link>
            </div>
          </div>
        </form>

        <ConfirmDialog
          open={confirmOpen}
          onOpenChange={setConfirmOpen}
          title={isRejected ? 'Resubmit this claim?' : 'Submit for approval?'}
          description={
            isRejected
              ? "You're resubmitting this claim. Your manager will be notified to review it again."
              : "You're submitting this claim. Your manager will be notified to review it. You won't be able to edit it once submitted."
          }
          confirmLabel={isRejected ? 'Resubmit Claim' : 'Submit Claim'}
          onConfirm={() => submitRef.current?.click()}
        />
      </div>
    </div>
  )
}
