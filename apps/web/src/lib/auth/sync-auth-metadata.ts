import { createAdminClient } from '@/lib/supabase/admin'
import { createClient } from '@/lib/supabase/server'
import type { Permission } from '@expense/shared/permissions'

/**
 * Recompute {roles, permissions} from the DB for a given user and write them
 * into their Supabase Auth `app_metadata`. Call after any change to
 * user_roles, role_permissions, or roles.is_active.
 *
 * Does NOT sign the user out — callers typically follow this with
 * admin.auth.admin.signOut(authId, 'global') (Pattern B).
 */
export async function syncUserAuthMetadata(authId: string): Promise<void> {
  const supabase = await createClient()
  const { data: user, error: userErr } = await supabase
    .from('users')
    .select('id')
    .eq('supabase_auth_id', authId)
    .single()
  if (userErr || !user) throw new Error(`User not found for auth id ${authId}`)

  const { data: rows, error } = await supabase
    .from('user_roles')
    .select('roles!inner(name, is_active, role_permissions(permission))')
    .eq('user_id', user.id)
  if (error) throw error

  const roles: string[] = []
  const perms = new Set<Permission>()
  for (const ur of (rows ?? []) as unknown as Array<{
    roles: { name: string; is_active: boolean; role_permissions: Array<{ permission: string }> }
  }>) {
    if (!ur.roles?.is_active) continue
    roles.push(ur.roles.name)
    for (const rp of ur.roles.role_permissions) perms.add(rp.permission as Permission)
  }

  const admin = createAdminClient()
  const { error: metaErr } = await admin.auth.admin.updateUserById(authId, {
    app_metadata: { roles, permissions: [...perms] },
  })
  if (metaErr) throw new Error(metaErr.message)
}
