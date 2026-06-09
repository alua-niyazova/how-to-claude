import { createClient } from '@supabase/supabase-js'
import type { Database } from '@expense/shared/types/database.types'

// IMPORTANT: Never import this file in client components.
// SUPABASE_SERVICE_ROLE_KEY must never be exposed to the browser.
export function createAdminClient() {
  return createClient<Database>(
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
