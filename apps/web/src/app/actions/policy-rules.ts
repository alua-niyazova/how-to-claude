'use server'

import type { Tables } from '@expense/shared/types/database.types'
import { PolicyRuleSchema } from '@expense/shared/schemas/policy-rule'
import { requirePermission } from '@/lib/auth/permissions'

export type PolicyRule = Tables<'policy_rules'> & {
  category: { name: string } | null
  department: { name: string } | null
}

type State = { error?: string; success?: boolean } | null

async function requirePolicyManage() {
  return requirePermission('POLICY_MANAGE')
}

export async function getPolicyRules(): Promise<{ data: PolicyRule[] | null; error: string | null }> {
  let supabase: Awaited<ReturnType<typeof requirePolicyManage>>['supabase']
  try {
    ({ supabase } = await requirePolicyManage())
  } catch (e) {
    return { data: null, error: (e as Error).message }
  }

  const { data, error } = await supabase
    .from('policy_rules')
    .select(`
      *,
      category:categories!policy_rules_category_id_fkey(name),
      department:departments!policy_rules_department_id_fkey(name)
    `)
    .order('is_active', { ascending: false })
    .order('name')

  return { data: data as PolicyRule[] | null, error: error?.message ?? null }
}

export async function createPolicyRule(_prevState: State, formData: FormData): Promise<State> {
  let supabase: Awaited<ReturnType<typeof requirePolicyManage>>['supabase']
  try {
    ({ supabase } = await requirePolicyManage())
  } catch (e) {
    return { error: (e as Error).message }
  }

  const nullable = (v: FormDataEntryValue | null) => (v === '__all__' || !v) ? null : v
  const parsed = PolicyRuleSchema.safeParse({
    name: formData.get('name'),
    type: formData.get('type'),
    category_id: nullable(formData.get('category_id')),
    department_id: nullable(formData.get('department_id')),
    max_amount: formData.get('max_amount') || null,
  })
  if (!parsed.success) return { error: parsed.error.issues[0].message }

  const { error } = await supabase
    .from('policy_rules')
    .insert({
      name: parsed.data.name,
      type: parsed.data.type,
      category_id: parsed.data.category_id ?? null,
      department_id: parsed.data.department_id ?? null,
      max_amount: parsed.data.max_amount ?? null,
    })

  if (error) return { error: error.message }

  return { success: true }
}

export async function updatePolicyRule(_prevState: State, formData: FormData): Promise<State> {
  let supabase: Awaited<ReturnType<typeof requirePolicyManage>>['supabase']
  try {
    ({ supabase } = await requirePolicyManage())
  } catch (e) {
    return { error: (e as Error).message }
  }

  const id = formData.get('id') as string
  if (!id) return { error: 'Missing ID' }

  const nullable = (v: FormDataEntryValue | null) => (v === '__all__' || !v) ? null : v
  const parsed = PolicyRuleSchema.safeParse({
    name: formData.get('name'),
    type: formData.get('type'),
    category_id: nullable(formData.get('category_id')),
    department_id: nullable(formData.get('department_id')),
    max_amount: formData.get('max_amount') || null,
  })
  if (!parsed.success) return { error: parsed.error.issues[0].message }

  const { error } = await supabase
    .from('policy_rules')
    .update({
      name: parsed.data.name,
      type: parsed.data.type,
      category_id: parsed.data.category_id ?? null,
      department_id: parsed.data.department_id ?? null,
      max_amount: parsed.data.max_amount ?? null,
    })
    .eq('id', id)

  if (error) return { error: error.message }

  return { success: true }
}

export async function deactivatePolicyRule(id: string): Promise<{ error?: string }> {
  let supabase: Awaited<ReturnType<typeof requirePolicyManage>>['supabase']
  try {
    ({ supabase } = await requirePolicyManage())
  } catch (e) {
    return { error: (e as Error).message }
  }

  const { error } = await supabase
    .from('policy_rules')
    .update({ is_active: false })
    .eq('id', id)

  if (error) return { error: error.message }

  return {}
}

export async function activatePolicyRule(id: string): Promise<{ error?: string }> {
  let supabase: Awaited<ReturnType<typeof requirePolicyManage>>['supabase']
  try {
    ({ supabase } = await requirePolicyManage())
  } catch (e) {
    return { error: (e as Error).message }
  }

  const { error } = await supabase
    .from('policy_rules')
    .update({ is_active: true })
    .eq('id', id)

  if (error) return { error: error.message }

  return {}
}
