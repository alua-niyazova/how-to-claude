import { useQuery } from '@tanstack/react-query'
import { supabase } from '@/lib/supabase'
import { auditLogKeys } from './keys'

export function useAuditLog({ limit = 20 }: { limit?: number } = {}) {
  return useQuery({
    queryKey: auditLogKeys.list(limit),
    queryFn: async () => {
      const { data, error } = await supabase
        .from('audit_logs')
        .select('*, actor:user_id(name)')
        .order('created_at', { ascending: false })
        .limit(limit)
      if (error) throw error
      return data ?? []
    },
  })
}
