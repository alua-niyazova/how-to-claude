// apps/mobile/src/lib/queries/policy-rules.ts
import { useQuery } from '@tanstack/react-query'
import { supabase } from '@/lib/supabase'
import { policyRuleKeys } from './keys'

export function useActivePolicyRules() {
  return useQuery({
    queryKey: policyRuleKeys.all,
    queryFn: async () => {
      const { data, error } = await supabase
        .from('policy_rules')
        .select('*')
        .eq('is_active', true)
      if (error) throw error
      return data ?? []
    },
  })
}
