// apps/mobile/src/lib/queries/claims.ts
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { runPolicyEngine } from '@expense/shared/policy-engine'
import { formatViolationsReason } from '@expense/shared/policy-engine/format-violations'
import { ClaimSchema } from '@expense/shared/schemas/claim'
import type { Json } from '@expense/shared/types/database.types'
import { supabase } from '@/lib/supabase'
import { useCurrentAppUser, type AppUser } from './me'
import { claimKeys, meKeys } from './keys'
import { trackClaimSubmitted } from '@/lib/observability/events'

export const CLAIM_DETAIL_SELECT = `
  *,
  categories(name),
  approving_manager:users!expense_claims_approving_manager_id_fkey(name),
  claimant:users!expense_claims_claimant_id_fkey(name, department_id)
`

export function useMyClaims() {
  const { data: me } = useCurrentAppUser()
  return useQuery({
    queryKey: me ? claimKeys.mine(me.id) : ['claims', 'mine', 'pending-me'],
    enabled: !!me,
    queryFn: async () => {
      const { data, error } = await supabase
        .from('expense_claims')
        .select(CLAIM_DETAIL_SELECT)
        .eq('claimant_id', me!.id)
        .order('created_at', { ascending: false })
      if (error) throw error
      return data ?? []
    },
  })
}

export function useClaim(id: string) {
  return useQuery({
    queryKey: claimKeys.detail(id),
    enabled: !!id,
    queryFn: async () => {
      const { data, error } = await supabase
        .from('expense_claims')
        .select(CLAIM_DETAIL_SELECT)
        .eq('id', id)
        .single()
      if (error) throw error
      return data
    },
  })
}

export type SubmitClaimResult = { claimId: string; status: 'PENDING' | 'REJECTED' }

export function useSubmitClaim() {
  const qc = useQueryClient()
  return useMutation<SubmitClaimResult, Error, unknown>({
    mutationFn: async (input) => {
      const parsed = ClaimSchema.parse(input)
      const { claimId, ...fields } = parsed

      const me = qc.getQueryData<AppUser>(meKeys.current())
      if (!me) throw new Error('Not signed in')

      // Step 1: persist DRAFT
      let resolvedId = claimId
      const draftFields = {
        category_id: fields.categoryId,
        approving_manager_id: fields.approvingManagerId,
        amount: fields.amount,
        expense_date: fields.expenseDate,
        description: fields.description ?? null,
        receipt_url: fields.receiptUrl ?? null,
        receipt_filename: fields.receiptFilename ?? null,
        receipt_mime_type: fields.receiptMimeType ?? null,
        receipt_hash: fields.receiptHash ?? null,
      }
      if (resolvedId) {
        const { error } = await supabase
          .from('expense_claims')
          .update(draftFields)
          .eq('id', resolvedId)
          .eq('claimant_id', me.id)
          .eq('status', 'DRAFT')
        if (error) throw error
      } else {
        const { data, error } = await supabase
          .from('expense_claims')
          .insert({ ...draftFields, claimant_id: me.id, status: 'DRAFT' })
          .select('id')
          .single()
        if (error) throw error
        resolvedId = data.id
      }

      // Step 2: policy engine
      const policyResult = await runPolicyEngine(supabase, {
        id: resolvedId!,
        claimantId: me.id,
        categoryId: fields.categoryId,
        departmentId: me.department_id,
        amount: fields.amount,
        expenseDate: fields.expenseDate,
        receiptUrl: fields.receiptUrl ?? null,
        receiptHash: fields.receiptHash ?? null,
      })

      // Step 3: RPC
      const newStatus: 'PENDING' | 'REJECTED' = policyResult.pass ? 'PENDING' : 'REJECTED'
      const violations = policyResult.violations.length > 0
        ? (policyResult.violations as unknown as Json)
        : null
      const rejectionReason = formatViolationsReason(policyResult.violations)

      const { error: rpcError } = await supabase.rpc('submit_claim', {
        p_claim_id: resolvedId!,
        p_status: newStatus,
        p_user_id: me.id,
        p_violations: violations,
        p_rejection_reason: rejectionReason ?? undefined,
      })
      if (rpcError) throw rpcError

      return { claimId: resolvedId!, status: newStatus }
    },
    onSuccess: (result, variables) => {
      qc.invalidateQueries({ queryKey: claimKeys.all })
      const parsed = ClaimSchema.safeParse(variables)
      if (parsed.success) {
        trackClaimSubmitted({
          amount: parsed.data.amount,
          hasReceipt: !!parsed.data.receiptUrl,
          category: parsed.data.categoryId,
        })
      }
    },
  })
}

export function useCancelClaim() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async ({ claimId }: { claimId: string }) => {
      const me = qc.getQueryData<AppUser>(meKeys.current())
      if (!me) throw new Error('Not signed in')
      const { error } = await supabase.rpc('cancel_claim', {
        p_claim_id: claimId,
        p_user_id: me.id,
      })
      if (error) throw error
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: claimKeys.all }),
  })
}

export function useResubmitClaim() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async (input: unknown) => {
      const parsed = ClaimSchema.parse(input)
      const { claimId, ...fields } = parsed
      if (!claimId) throw new Error('claimId is required for resubmit')

      const me = qc.getQueryData<AppUser>(meKeys.current())
      if (!me) throw new Error('Not signed in')

      // Step 1: validate + update the REJECTED row
      const { error: upErr } = await supabase
        .from('expense_claims')
        .update({
          category_id: fields.categoryId,
          approving_manager_id: fields.approvingManagerId,
          amount: fields.amount,
          expense_date: fields.expenseDate,
          description: fields.description ?? null,
          receipt_url: fields.receiptUrl ?? null,
          receipt_filename: fields.receiptFilename ?? null,
          receipt_mime_type: fields.receiptMimeType ?? null,
          receipt_hash: fields.receiptHash ?? null,
        })
        .eq('id', claimId)
        .eq('claimant_id', me.id)
        .eq('status', 'REJECTED')
      if (upErr) throw upErr

      // Step 2: policy
      const policyResult = await runPolicyEngine(supabase, {
        id: claimId,
        claimantId: me.id,
        categoryId: fields.categoryId,
        departmentId: me.department_id,
        amount: fields.amount,
        expenseDate: fields.expenseDate,
        receiptUrl: fields.receiptUrl ?? null,
        receiptHash: fields.receiptHash ?? null,
      })

      // Step 3: RPC
      const newStatus = policyResult.pass ? 'PENDING' : 'REJECTED'
      const violations = policyResult.violations.length > 0
        ? (policyResult.violations as unknown as Json)
        : null
      const rejectionReason = formatViolationsReason(policyResult.violations)

      const { error: rpcErr } = await supabase.rpc('resubmit_claim', {
        p_claim_id: claimId,
        p_user_id: me.id,
        p_status: newStatus,
        p_amount: fields.amount,
        p_category_id: fields.categoryId,
        p_description: fields.description ?? '',
        p_expense_date: fields.expenseDate,
        p_receipt_url: fields.receiptUrl ?? '',
        p_receipt_filename: fields.receiptFilename ?? '',
        p_receipt_mime_type: fields.receiptMimeType ?? '',
        p_receipt_hash: fields.receiptHash ?? '',
        p_approving_manager_id: fields.approvingManagerId,
        p_violations: violations,
        p_rejection_reason: rejectionReason ?? undefined,
      })
      if (rpcErr) throw rpcErr

      return { claimId, status: newStatus as 'PENDING' | 'REJECTED' }
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: claimKeys.all }),
  })
}

export function useFinanceFeed() {
  return useQuery({
    queryKey: [...claimKeys.all, 'finance-feed'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('expense_claims')
        .select(CLAIM_DETAIL_SELECT)
        .eq('status', 'APPROVED')
        .order('approved_at', { ascending: false })
        .limit(100)
      if (error) throw error
      return data ?? []
    },
  })
}
