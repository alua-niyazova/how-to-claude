import { NextResponse } from 'next/server'
import { getSupabaseUserFromRequest } from '@/lib/supabase/api-auth'
import { createAdminClient } from '@/lib/supabase/admin'
import { serverErrorResponse } from '@/lib/utils/api-response'

export async function GET(request: Request) {
  let supabase: Awaited<ReturnType<typeof getSupabaseUserFromRequest>>['supabase']
  let user: Awaited<ReturnType<typeof getSupabaseUserFromRequest>>['user']
  try {
    ({ supabase, user } = await getSupabaseUserFromRequest(request))
  } catch {
    return NextResponse.json({ error: 'Unauthenticated' }, { status: 401 })
  }

  const { data: currentUser } = await supabase
    .from('users')
    .select('id, department_id')
    .eq('supabase_auth_id', user.id)
    .single()

  if (!currentUser) {
    return NextResponse.json({ error: 'User not found' }, { status: 404 })
  }

  const admin = createAdminClient()

  const { data: approvalRoles } = await admin
    .from('role_permissions')
    .select('role_id')
    .eq('permission', 'CLAIM_APPROVE')
  const approvalRoleIds = (approvalRoles ?? []).map((r) => r.role_id)

  if (approvalRoleIds.length === 0) {
    return NextResponse.json({ data: [] })
  }

  const { data: userRoles } = await admin
    .from('user_roles')
    .select('user_id')
    .in('role_id', approvalRoleIds)
  const approverIds = [...new Set((userRoles ?? []).map((r) => r.user_id))]

  if (approverIds.length === 0) {
    return NextResponse.json({ data: [] })
  }

  const { data, error } = await admin
    .from('users')
    .select('id, name')
    .in('id', approverIds)
    .eq('department_id', currentUser.department_id)
    .eq('is_active', true)
    .neq('id', currentUser.id)
    .order('name')

  if (error) {
    return serverErrorResponse('approvers', error)
  }

  return NextResponse.json({ data: data ?? [] })
}
