// apps/mobile/src/lib/queries/categories.ts
import { useQuery } from '@tanstack/react-query'
import { supabase } from '@/lib/supabase'
import { categoryKeys } from './keys'

export function useActiveCategories() {
  return useQuery({
    queryKey: categoryKeys.all,
    queryFn: async () => {
      const { data, error } = await supabase
        .from('categories')
        .select('*')
        .eq('is_active', true)
        .order('name')
      if (error) throw error
      return data ?? []
    },
  })
}
