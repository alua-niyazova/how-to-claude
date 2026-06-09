import type { SupabaseClient } from '@supabase/supabase-js'
import type { Database, Json } from '@expense/shared/types/database.types'

interface AuditParams {
  userId: string
  action: string
  entityType: string
  entityId?: string | null
  metadata?: Json | null
  ipAddress?: string | null
  userAgent?: string | null
}

export async function logAudit(
  supabase: SupabaseClient<Database>,
  params: AuditParams
): Promise<void> {
  await supabase.from('audit_logs').insert({
    user_id: params.userId,
    action: params.action,
    entity_type: params.entityType,
    entity_id: params.entityId ?? null,
    metadata: params.metadata ?? null,
    ip_address: params.ipAddress ?? null,
    user_agent: params.userAgent ?? null,
  })
}
