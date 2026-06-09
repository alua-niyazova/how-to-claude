import { createAdminClient } from '@/lib/supabase/admin'

export async function resolveDigestRecipients(): Promise<{ id: string; email: string }[]> {
  const admin = createAdminClient()

  const { data: manageRoles, error: rolePermError } = await admin
    .from('role_permissions')
    .select('role_id')
    .eq('permission', 'USER_MANAGE')
  if (rolePermError) {
    console.error('[recipients] role_permissions query failed', rolePermError)
    return []
  }
  const roleIds = (manageRoles ?? []).map((r) => r.role_id)
  if (roleIds.length === 0) return []

  const { data: userRoles, error: userRolesError } = await admin
    .from('user_roles')
    .select('user_id')
    .in('role_id', roleIds)
  if (userRolesError) {
    console.error('[recipients] user_roles query failed', userRolesError)
    return []
  }
  const userIds = [...new Set((userRoles ?? []).map((r) => r.user_id))]
  if (userIds.length === 0) return []

  const { data: users, error: usersError } = await admin
    .from('users')
    .select('id, email')
    .in('id', userIds)
    .eq('is_active', true)
    .order('email')
  if (usersError) {
    console.error('[recipients] users query failed', usersError)
    return []
  }

  return (users ?? [])
    .filter((u) => Boolean(u.email))
    .map((u) => ({ id: u.id, email: u.email as string }))
}
