import type { User } from '@supabase/supabase-js'
import type { Permission } from '@expense/shared/permissions'
import { hasPermission } from '@expense/shared/permissions'
import { createClient } from '@/lib/supabase/server'

export type Actor = {
  id: string
  supabase_auth_id: string
  department_id: string
}

/**
 * Asserts the current request's user holds `perm`. Throws 'Unauthenticated'
 * or 'Forbidden'; callers map these to UI error states. Returns the internal
 * users row plus the server supabase client so downstream queries reuse the
 * RLS-enforced session.
 */
export async function requirePermission(perm: Permission): Promise<{
  supabase: Awaited<ReturnType<typeof createClient>>
  user: User
  actor: Actor
}> {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) throw new Error('Unauthenticated')
  if (!hasPermission(user, perm)) throw new Error('Forbidden')

  const { data: actor } = await supabase
    .from('users')
    .select('id, supabase_auth_id, department_id')
    .eq('supabase_auth_id', user.id)
    .single()

  if (!actor) throw new Error('Forbidden')

  return { supabase, user, actor: actor as Actor }
}
