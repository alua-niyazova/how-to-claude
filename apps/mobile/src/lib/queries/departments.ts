import { useQuery } from '@tanstack/react-query'
import { supabase } from '@/lib/supabase'

export const departmentKeys = {
  all: ['departments'] as const,
}

export function useActiveDepartments() {
  return useQuery({
    queryKey: departmentKeys.all,
    queryFn: async () => {
      const { data, error } = await supabase
        .from('departments')
        .select('id, name, is_active')
        .eq('is_active', true)
        .order('name')
      if (error) throw error
      return data ?? []
    },
  })
}
