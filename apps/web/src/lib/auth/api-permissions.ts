import type { User, SupabaseClient } from '@supabase/supabase-js'
import type { Permission } from '@expense/shared/permissions'
import { hasPermission } from '@expense/shared/permissions'
import type { Database } from '@expense/shared/types/database.types'
import { getSupabaseUserFromRequest } from '@/lib/supabase/api-auth'
import type { Actor } from '@/lib/auth/permissions'

/**
 * API-route counterpart to `requirePermission()` for Server Actions. Accepts a
 * `Request` so it can resolve the caller from either a cookie session (web)
 * or an `Authorization: Bearer <jwt>` header (mobile).
 *
 * Returns the same `{ supabase, user, actor }` shape as the Server-Action
 * helper so downstream code can be shared. Throws `'Unauthenticated'` or
 * `'Forbidden'`; callers map these to 401/403 responses.
 */
export async function requirePermissionFromRequest(
  req: Request,
  perm: Permission
): Promise<{
  supabase: SupabaseClient<Database>
  user: User
  actor: Actor
}> {
  const { supabase, user } = await getSupabaseUserFromRequest(req)
  if (!hasPermission(user, perm)) throw new Error('Forbidden')

  const { data: actor } = await supabase
    .from('users')
    .select('id, supabase_auth_id, department_id')
    .eq('supabase_auth_id', user.id)
    .single()

  if (!actor) throw new Error('Forbidden')

  return { supabase, user, actor: actor as Actor }
}
