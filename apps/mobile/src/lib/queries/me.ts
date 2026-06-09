import { useQuery } from '@tanstack/react-query'
import { useAuth } from '@/lib/auth/AuthContext'
import { supabase } from '@/lib/supabase'
import { meKeys } from './keys'

export type AppUser = {
  id: string
  department_id: string
  name: string
  email: string
  department_name: string | null
}

export function useCurrentAppUser() {
  const { session } = useAuth()
  const authId = session?.user?.id

  return useQuery({
    queryKey: meKeys.current(),
    enabled: !!authId,
    queryFn: async (): Promise<AppUser> => {
      const { data, error } = await supabase
        .from('users')
        .select('id, department_id, name, email, department:departments(name)')
        .eq('supabase_auth_id', authId!)
        .single()
      if (error) throw error
      return {
        id: data.id,
        department_id: data.department_id,
        name: data.name,
        email: data.email,
        department_name: (data.department as unknown as { name: string } | null)?.name ?? null,
      }
    },
  })
}
