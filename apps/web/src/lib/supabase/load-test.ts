import { createClient as createSupabaseClient } from '@supabase/supabase-js'
import type { Database } from '@expense/shared/types/database.types'

/**
 * Creates a Supabase client authenticated with a Bearer token (anon key).
 * Use ONLY for auth.getUser() to validate the JWT and read app_metadata.
 * Do NOT use for DB queries — RLS policies may fail if the DB schema has drifted.
 */
export function createLoadTestClient(accessToken: string) {
  return createSupabaseClient<Database>(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      global: {
        headers: { Authorization: `Bearer ${accessToken}` },
      },
      auth: {
        autoRefreshToken: false,
        persistSession: false,
      },
    }
  )
}

/**
 * Creates a service-role Supabase client for DB operations.
 * Bypasses RLS — use only in load-test API routes after identity has been
 * verified via createLoadTestClient().auth.getUser().
 *
 * Requires SUPABASE_SERVICE_ROLE_KEY to be set (available when app is started
 * with LOAD_TEST_MODE=true via .env.load-test).
 */
export function createLoadTestAdminClient() {
  return createSupabaseClient<Database>(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!,
    {
      auth: {
        autoRefreshToken: false,
        persistSession: false,
      },
    }
  )
}

/**
 * Extracts Bearer token from Authorization header.
 * Returns null if missing or malformed.
 */
export function extractBearerToken(request: Request): string | null {
  const auth = request.headers.get('authorization')
  if (!auth?.startsWith('Bearer ')) return null
  return auth.slice(7)
}
