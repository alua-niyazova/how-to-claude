'use server'

import { createClient } from '@/lib/supabase/server'
import type { Tables } from '@expense/shared/types/database.types'
import { DepartmentSchema } from '@expense/shared/schemas/department'
import { requirePermission } from '@/lib/auth/permissions'

export type Department = Tables<'departments'>

type State = { error?: string; success?: boolean } | null

async function requireDeptManage() {
  return requirePermission('DEPT_MANAGE')
}

export async function getDepartments(): Promise<{ data: Department[] | null; error: string | null }> {
  const supabase = await createClient()
  const { data, error } = await supabase
    .from('departments')
    .select('*')
    .order('name')

  return { data, error: error?.message ?? null }
}

export async function createDepartment(_prevState: State, formData: FormData): Promise<State> {
  let supabase: Awaited<ReturnType<typeof requireDeptManage>>['supabase']
  try {
    ({ supabase } = await requireDeptManage())
  } catch (e) {
    return { error: (e as Error).message }
  }

  const parsed = DepartmentSchema.safeParse({ name: formData.get('name') })
  if (!parsed.success) return { error: parsed.error.issues[0].message }

  const { error } = await supabase
    .from('departments')
    .insert({ name: parsed.data.name })

  if (error) {
    if (error.code === '23505') return { error: 'A department with this name already exists' }
    return { error: error.message }
  }

  return { success: true }
}

export async function updateDepartment(_prevState: State, formData: FormData): Promise<State> {
  let supabase: Awaited<ReturnType<typeof requireDeptManage>>['supabase']
  try {
    ({ supabase } = await requireDeptManage())
  } catch (e) {
    return { error: (e as Error).message }
  }

  const id = formData.get('id') as string
  if (!id) return { error: 'Missing ID' }

  const parsed = DepartmentSchema.safeParse({ name: formData.get('name') })
  if (!parsed.success) return { error: parsed.error.issues[0].message }

  const { error } = await supabase
    .from('departments')
    .update({ name: parsed.data.name })
    .eq('id', id)

  if (error) {
    if (error.code === '23505') return { error: 'A department with this name already exists' }
    return { error: error.message }
  }

  return { success: true }
}

export async function deactivateDepartment(id: string): Promise<{ error?: string }> {
  let supabase: Awaited<ReturnType<typeof requireDeptManage>>['supabase']
  try {
    ({ supabase } = await requireDeptManage())
  } catch (e) {
    return { error: (e as Error).message }
  }

  const { error } = await supabase
    .from('departments')
    .update({ is_active: false })
    .eq('id', id)

  if (error) return { error: error.message }

  return {}
}

export async function activateDepartment(id: string): Promise<{ error?: string }> {
  let supabase: Awaited<ReturnType<typeof requireDeptManage>>['supabase']
  try {
    ({ supabase } = await requireDeptManage())
  } catch (e) {
    return { error: (e as Error).message }
  }

  const { error } = await supabase
    .from('departments')
    .update({ is_active: true })
    .eq('id', id)

  if (error) return { error: error.message }

  return {}
}
