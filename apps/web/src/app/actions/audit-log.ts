'use server'

import type { Tables } from '@expense/shared/types/database.types'
import { requirePermission } from '@/lib/auth/permissions'

export type AuditLogRow = Tables<'audit_logs'> & {
  user: { name: string; email: string } | null
}

export type AuditLogFilters = {
  action?: string
  entity_type?: string
  user_id?: string
  date_from?: string
  date_to?: string
  page?: number
}

const PAGE_SIZE = 20

export async function getAuditLogs(
  filters?: AuditLogFilters
): Promise<{ data: AuditLogRow[] | null; total: number; error: string | null }> {
  let supabase: Awaited<ReturnType<typeof requirePermission>>['supabase']
  try {
    ({ supabase } = await requirePermission('AUDIT_VIEW'))
  } catch (e) {
    return { data: null, total: 0, error: (e as Error).message }
  }

  const page = filters?.page ?? 1
  const from = (page - 1) * PAGE_SIZE
  const to = from + PAGE_SIZE - 1

  let query = supabase
    .from('audit_logs')
    .select('*, user:users!audit_logs_user_id_fkey(name, email)', { count: 'exact' })
    .order('created_at', { ascending: false })
    .range(from, to)

  if (filters?.action) {
    query = query.ilike('action', `%${filters.action}%`)
  }
  if (filters?.entity_type) {
    query = query.eq('entity_type', filters.entity_type)
  }
  if (filters?.user_id) {
    query = query.eq('user_id', filters.user_id)
  }
  if (filters?.date_from) {
    query = query.gte('created_at', filters.date_from)
  }
  if (filters?.date_to) {
    query = query.lte('created_at', filters.date_to + 'T23:59:59Z')
  }

  const { data, error, count } = await query
  return {
    data: data as AuditLogRow[] | null,
    total: count ?? 0,
    error: error?.message ?? null,
  }
}

export async function getAuditLogUsers(): Promise<{ data: { id: string; name: string }[] | null }> {
  let supabase: Awaited<ReturnType<typeof requirePermission>>['supabase']
  try {
    ({ supabase } = await requirePermission('AUDIT_VIEW'))
  } catch {
    return { data: null }
  }

  const { data } = await supabase
    .from('users')
    .select('id, name')
    .order('name')

  return { data }
}
