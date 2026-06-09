import { useQuery } from '@tanstack/react-query'
import { supabase } from '@/lib/supabase'

export const adminKeys = {
  users: ['admin', 'users'] as const,
  allCategories: ['admin', 'categories'] as const,
  allDepartments: ['admin', 'departments'] as const,
  allPolicies: ['admin', 'policies'] as const,
}

export function useAllUsers() {
  return useQuery({
    queryKey: adminKeys.users,
    queryFn: async () => {
      const { data, error } = await supabase
        .from('users')
        .select('*, department:departments(name)')
        .order('name')
      if (error) throw error
      return data ?? []
    },
  })
}

export function useAllCategories() {
  return useQuery({
    queryKey: adminKeys.allCategories,
    queryFn: async () => {
      const { data, error } = await supabase
        .from('categories')
        .select('*')
        .order('name')
      if (error) throw error
      return data ?? []
    },
  })
}

export function useAllDepartments() {
  return useQuery({
    queryKey: adminKeys.allDepartments,
    queryFn: async () => {
      const { data, error } = await supabase
        .from('departments')
        .select('*')
        .order('name')
      if (error) throw error
      return data ?? []
    },
  })
}

export function useAllPolicies() {
  return useQuery({
    queryKey: adminKeys.allPolicies,
    queryFn: async () => {
      const { data, error } = await supabase
        .from('policy_rules')
        .select('*, category:categories(name)')
        .order('name')
      if (error) throw error
      return data ?? []
    },
  })
}
