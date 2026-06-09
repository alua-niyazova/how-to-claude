'use server'

import { requirePermission } from '@/lib/auth/permissions'
import type { ClaimRow } from './claims'

export type FinanceFilters = {
  department_id?: string
  category_id?: string
  date_from?: string
  date_to?: string
}

export async function getFinanceClaims(
  filters?: FinanceFilters
): Promise<{ data: ClaimRow[] | null; error: string | null }> {
  let supabase: Awaited<ReturnType<typeof requirePermission>>['supabase']
  try {
    ({ supabase } = await requirePermission('CLAIM_VIEW_APPROVED_ALL'))
  } catch (e) {
    return { data: null, error: (e as Error).message }
  }

  let query = supabase
    .from('expense_claims')
    .select(`
      *,
      categories(name),
      approving_manager:users!expense_claims_approving_manager_id_fkey(name),
      claimant:users!expense_claims_claimant_id_fkey(name, email, department_id)
    `)
    .eq('status', 'APPROVED')
    .order('created_at', { ascending: false })

  if (filters?.category_id) {
    query = query.eq('category_id', filters.category_id)
  }
  if (filters?.date_from) {
    query = query.gte('expense_date', filters.date_from)
  }
  if (filters?.date_to) {
    query = query.lte('expense_date', filters.date_to)
  }
  if (filters?.department_id) {
    const { data: deptUsers } = await supabase
      .from('users')
      .select('id')
      .eq('department_id', filters.department_id)
    const userIds = (deptUsers ?? []).map((u) => u.id)
    if (userIds.length === 0) return { data: [], error: null }
    query = query.in('claimant_id', userIds)
  }

  const { data, error } = await query
  return { data: data as ClaimRow[] | null, error: error?.message ?? null }
}
