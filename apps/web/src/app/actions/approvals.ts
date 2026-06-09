'use server'

import { requirePermission } from '@/lib/auth/permissions'
import type { ClaimRow } from './claims'

export async function getPendingClaims(): Promise<{ data: ClaimRow[] | null; error: string | null }> {
  let actor: Awaited<ReturnType<typeof requirePermission>>['actor']
  let supabase: Awaited<ReturnType<typeof requirePermission>>['supabase']
  try {
    ({ actor, supabase } = await requirePermission('CLAIM_APPROVE'))
  } catch (e) {
    return { data: null, error: (e as Error).message }
  }

  const { data, error } = await supabase
    .from('expense_claims')
    .select(`
      *,
      categories(name),
      approving_manager:users!expense_claims_approving_manager_id_fkey(name),
      claimant:users!expense_claims_claimant_id_fkey(name, department_id)
    `)
    .eq('approving_manager_id', actor.id)
    .eq('status', 'PENDING')
    .order('submitted_at', { ascending: true })

  return { data: data as ClaimRow[] | null, error: error?.message ?? null }
}

export async function getTeamClaims(): Promise<{ data: ClaimRow[] | null; error: string | null }> {
  let actor: Awaited<ReturnType<typeof requirePermission>>['actor']
  let supabase: Awaited<ReturnType<typeof requirePermission>>['supabase']
  try {
    ({ actor, supabase } = await requirePermission('CLAIM_APPROVE'))
  } catch (e) {
    return { data: null, error: (e as Error).message }
  }

  const { data: deptUsers } = await supabase
    .from('users')
    .select('id')
    .eq('department_id', actor.department_id)

  const userIds = (deptUsers ?? []).map((u) => u.id)
  if (userIds.length === 0) return { data: [], error: null }

  const { data, error } = await supabase
    .from('expense_claims')
    .select(`
      *,
      categories(name),
      approving_manager:users!expense_claims_approving_manager_id_fkey(name),
      claimant:users!expense_claims_claimant_id_fkey(name, department_id)
    `)
    .in('claimant_id', userIds)
    .order('created_at', { ascending: false })

  return { data: data as ClaimRow[] | null, error: error?.message ?? null }
}

export async function approveClaim(id: string): Promise<{ error?: string }> {
  let actor: Awaited<ReturnType<typeof requirePermission>>['actor']
  let supabase: Awaited<ReturnType<typeof requirePermission>>['supabase']
  try {
    ({ actor, supabase } = await requirePermission('CLAIM_APPROVE'))
  } catch (e) {
    return { error: (e as Error).message }
  }

  const { error } = await supabase.rpc('approve_claim', {
    p_claim_id: id,
    p_manager_id: actor.id,
  })

  if (error) return { error: error.message }
  return {}
}

export async function rejectClaim(id: string, reason: string): Promise<{ error?: string }> {
  let actor: Awaited<ReturnType<typeof requirePermission>>['actor']
  let supabase: Awaited<ReturnType<typeof requirePermission>>['supabase']
  try {
    ({ actor, supabase } = await requirePermission('CLAIM_APPROVE'))
  } catch (e) {
    return { error: (e as Error).message }
  }

  if (!reason.trim()) return { error: 'Rejection reason is required' }

  const { error } = await supabase.rpc('reject_claim', {
    p_claim_id: id,
    p_manager_id: actor.id,
    p_reason: reason.trim(),
  })

  if (error) return { error: error.message }
  return {}
}

export async function bulkApproveClaims(
  ids: string[]
): Promise<{ approved: string[]; skipped: string[]; error?: string }> {
  let actor: Awaited<ReturnType<typeof requirePermission>>['actor']
  let supabase: Awaited<ReturnType<typeof requirePermission>>['supabase']
  try {
    ({ actor, supabase } = await requirePermission('CLAIM_APPROVE'))
  } catch (e) {
    return { approved: [], skipped: [], error: (e as Error).message }
  }

  const { data, error } = await supabase.rpc('bulk_approve_claims', {
    p_claim_ids: ids,
    p_manager_id: actor.id,
  })

  if (error) return { approved: [], skipped: [], error: error.message }

  const result = data as { approved: string[]; skipped: string[] }
  return { approved: result.approved ?? [], skipped: result.skipped ?? [] }
}
