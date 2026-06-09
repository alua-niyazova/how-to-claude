import { createClient as createBearerClient } from '@supabase/supabase-js'
import type { SupabaseClient, User } from '@supabase/supabase-js'
import type { Database } from '@expense/shared/types/database.types'
import { createClient as createCookieClient } from './server'

/**
 * Resolves the caller of an API route from EITHER an `Authorization: Bearer
 * <jwt>` header (mobile clients) OR the existing cookie session (web clients).
 *
 * - Bearer path: builds a per-request client with the anon key + the user's
 *   JWT attached, so subsequent queries run under that user's RLS identity.
 * - Cookie path: falls through to the existing SSR helper, identical to what
 *   Server Actions use.
 *
 * Throws `'Unauthenticated'` when neither path resolves a user. Callers are
 * expected to map this to a 401 response.
 */
export async function getSupabaseUserFromRequest(req: Request): Promise<{
  supabase: SupabaseClient<Database>
  user: User
}> {
  const authHeader = req.headers.get('authorization')
  const url = new URL(req.url)
  const queryToken = url.searchParams.get('token')

  const bearerToken = authHeader?.startsWith('Bearer ')
    ? authHeader.slice('Bearer '.length)
    : queryToken

  if (bearerToken) {
    const token = bearerToken
    const client = createBearerClient<Database>(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
      {
        global: { headers: { Authorization: `Bearer ${token}` } },
        auth: {
          // Stateless per-request client — never touch storage or hit /auth endpoints.
          persistSession: false,
          autoRefreshToken: false,
          detectSessionInUrl: false,
        },
      }
    )
    const { data, error } = await client.auth.getUser()
    if (error || !data.user) throw new Error('Unauthenticated')
    return { supabase: client, user: data.user }
  }

  const client = await createCookieClient()
  const { data, error } = await client.auth.getUser()
  if (error || !data.user) throw new Error('Unauthenticated')
  return { supabase: client, user: data.user }
}
