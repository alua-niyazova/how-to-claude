// apps/mobile/src/lib/queries/approvals.ts
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { supabase } from '@/lib/supabase'
import { useCurrentAppUser, type AppUser } from './me'
import { meKeys, claimKeys, approvalKeys } from './keys'
import { CLAIM_DETAIL_SELECT } from './claims'
import { trackClaimApproved, trackClaimRejected } from '@/lib/observability/events'

export function useApprovalsQueue() {
  const { data: me } = useCurrentAppUser()
  return useQuery({
    queryKey: me ? approvalKeys.queue(me.id) : ['approvals', 'queue', 'pending-me'],
    enabled: !!me,
    queryFn: async () => {
      const { data, error } = await supabase
        .from('expense_claims')
        .select(CLAIM_DETAIL_SELECT)
        .eq('approving_manager_id', me!.id)
        .eq('status', 'PENDING')
        .order('submitted_at', { ascending: true })
      if (error) throw error
      return data ?? []
    },
  })
}

/**
 * All claims assigned to the current manager (all statuses).
 * Used by the "All Claims" tab in the manager workspace.
 */
export function useTeamClaims() {
  const { data: me } = useCurrentAppUser()
  return useQuery({
    queryKey: me ? [...approvalKeys.all, 'team', me.id] : ['approvals', 'team', 'pending-me'],
    enabled: !!me,
    queryFn: async () => {
      const { data, error } = await supabase
        .from('expense_claims')
        .select(CLAIM_DETAIL_SELECT)
        .eq('approving_manager_id', me!.id)
        .neq('status', 'DRAFT')
        .order('created_at', { ascending: false })
      if (error) throw error
      return data ?? []
    },
  })
}

function invalidateBoth(qc: ReturnType<typeof useQueryClient>) {
  qc.invalidateQueries({ queryKey: claimKeys.all })
  qc.invalidateQueries({ queryKey: approvalKeys.all })
}

export function useApproveClaim() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async ({ claimId }: { claimId: string }) => {
      const me = qc.getQueryData<AppUser>(meKeys.current())
      if (!me) throw new Error('Not signed in')
      const { error } = await supabase.rpc('approve_claim', {
        p_claim_id: claimId,
        p_manager_id: me.id,
      })
      if (error) throw error
    },
    onSuccess: () => {
      invalidateBoth(qc)
      trackClaimApproved()
    },
  })
}

export function useRejectClaim() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async ({ claimId, reason }: { claimId: string; reason: string }) => {
      const trimmed = reason.trim()
      if (!trimmed) throw new Error('Rejection reason is required')
      const me = qc.getQueryData<AppUser>(meKeys.current())
      if (!me) throw new Error('Not signed in')
      const { error } = await supabase.rpc('reject_claim', {
        p_claim_id: claimId,
        p_manager_id: me.id,
        p_reason: trimmed,
      })
      if (error) throw error
    },
    onSuccess: () => {
      invalidateBoth(qc)
      trackClaimRejected()
    },
  })
}

export type BulkApproveResult = { approved: string[]; skipped: string[] }

export function useBulkApproveClaims() {
  const qc = useQueryClient()
  return useMutation<BulkApproveResult, Error, { claimIds: string[] }>({
    mutationFn: async ({ claimIds }) => {
      if (claimIds.length === 0) throw new Error('At least one claim required')
      const me = qc.getQueryData<AppUser>(meKeys.current())
      if (!me) throw new Error('Not signed in')
      const { data, error } = await supabase.rpc('bulk_approve_claims', {
        p_claim_ids: claimIds,
        p_manager_id: me.id,
      })
      if (error) throw error
      return data as BulkApproveResult
    },
    onSuccess: () => invalidateBoth(qc),
  })
}
