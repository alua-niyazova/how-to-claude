'use server'

import { createClient } from '@/lib/supabase/server'
import type { Tables } from '@expense/shared/types/database.types'
import { CategorySchema } from '@expense/shared/schemas/category'
import { requirePermission } from '@/lib/auth/permissions'

export type Category = Tables<'categories'>

type State = { error?: string; success?: boolean } | null

async function requireCategoryManage() {
  return requirePermission('CATEGORY_MANAGE')
}

export async function getCategories(): Promise<{ data: Category[] | null; error: string | null }> {
  const supabase = await createClient()
  const { data, error } = await supabase
    .from('categories')
    .select('*')
    .order('name')

  return { data, error: error?.message ?? null }
}

export async function createCategory(_prevState: State, formData: FormData): Promise<State> {
  let supabase: Awaited<ReturnType<typeof requireCategoryManage>>['supabase']
  try {
    ({ supabase } = await requireCategoryManage())
  } catch (e) {
    return { error: (e as Error).message }
  }

  const parsed = CategorySchema.safeParse({
    name: formData.get('name'),
    description: formData.get('description') || undefined,
  })
  if (!parsed.success) return { error: parsed.error.issues[0].message }

  const { error } = await supabase
    .from('categories')
    .insert({ name: parsed.data.name, description: parsed.data.description ?? null })

  if (error) {
    if (error.code === '23505') return { error: 'A category with this name already exists' }
    return { error: error.message }
  }

  return { success: true }
}

export async function updateCategory(_prevState: State, formData: FormData): Promise<State> {
  let supabase: Awaited<ReturnType<typeof requireCategoryManage>>['supabase']
  try {
    ({ supabase } = await requireCategoryManage())
  } catch (e) {
    return { error: (e as Error).message }
  }

  const id = formData.get('id') as string
  if (!id) return { error: 'Missing ID' }

  const parsed = CategorySchema.safeParse({
    name: formData.get('name'),
    description: formData.get('description') || undefined,
  })
  if (!parsed.success) return { error: parsed.error.issues[0].message }

  const { error } = await supabase
    .from('categories')
    .update({ name: parsed.data.name, description: parsed.data.description ?? null })
    .eq('id', id)

  if (error) {
    if (error.code === '23505') return { error: 'A category with this name already exists' }
    return { error: error.message }
  }

  return { success: true }
}

export async function deactivateCategory(id: string): Promise<{ error?: string }> {
  let supabase: Awaited<ReturnType<typeof requireCategoryManage>>['supabase']
  try {
    ({ supabase } = await requireCategoryManage())
  } catch (e) {
    return { error: (e as Error).message }
  }

  const { error } = await supabase
    .from('categories')
    .update({ is_active: false })
    .eq('id', id)

  if (error) return { error: error.message }

  return {}
}

export async function activateCategory(id: string): Promise<{ error?: string }> {
  let supabase: Awaited<ReturnType<typeof requireCategoryManage>>['supabase']
  try {
    ({ supabase } = await requireCategoryManage())
  } catch (e) {
    return { error: (e as Error).message }
  }

  const { error } = await supabase
    .from('categories')
    .update({ is_active: true })
    .eq('id', id)

  if (error) return { error: error.message }

  return {}
}
