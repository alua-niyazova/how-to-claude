import type { SupabaseClient } from '@supabase/supabase-js'
import type { Database } from '@expense/shared/types/database.types'

export async function checkRateLimit(
  supabase: SupabaseClient<Database>,
  userId: string,
  action: string,
  limit: number,
  windowHours: number = 1
): Promise<boolean> {
  const now = new Date()
  now.setMinutes(0, 0, 0)
  if (windowHours !== 1) {
    now.setHours(Math.floor(now.getHours() / windowHours) * windowHours)
  }
  const windowStart = now.toISOString()

  const { data, error } = await supabase.rpc('increment_rate_limit', {
    p_user_id: userId,
    p_action: action,
    p_window_start: windowStart,
  })

  if (error) {
    console.error('Rate limit check failed:', error)
    return true // fail open — don't block on rate limit errors
  }

  return (data as number) <= limit
}
