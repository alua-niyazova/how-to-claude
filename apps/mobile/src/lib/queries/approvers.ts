import { useQuery } from '@tanstack/react-query'
import { supabase } from '@/lib/supabase'
import { useCurrentAppUser } from './me'

export type Approver = { id: string; name: string }

const API_BASE = process.env.EXPO_PUBLIC_API_BASE_URL ?? ''

export function useApprovers() {
  const { data: me } = useCurrentAppUser()
  return useQuery({
    queryKey: ['approvers', me?.department_id],
    enabled: !!me,
    queryFn: async (): Promise<Approver[]> => {
      // Try RPC first (SECURITY DEFINER, filters to CLAIM_APPROVE holders)
      const { data: rpcData, error: rpcError } = await supabase.rpc(
        'get_department_approvers',
      )
      if (!rpcError && rpcData) return rpcData as Approver[]

      // Try web API second (also filters to CLAIM_APPROVE holders)
      try {
        const { data: session } = await supabase.auth.getSession()
        const token = session.session?.access_token
        if (token) {
          const res = await fetch(`${API_BASE}/api/approvers`, {
            headers: { Authorization: `Bearer ${token}`, Accept: 'application/json' },
          })
          if (res.ok) {
            const json = await res.json()
            if (json.data) return json.data as Approver[]
          }
        }
      } catch {
        // Web API unreachable — fall through to direct query
      }

      // Last resort: all same-department active users (unfiltered by role)
      const { data, error } = await supabase
        .from('users')
        .select('id, name')
        .eq('department_id', me!.department_id)
        .eq('is_active', true)
        .neq('id', me!.id)
        .order('name')
      if (error) throw error
      return (data ?? []) as Approver[]
    },
  })
}
