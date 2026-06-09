'use server'

import Papa from 'papaparse'
import { createAdminClient } from '@/lib/supabase/admin'
import { logAudit } from '@/lib/utils/audit'
import type { Tables } from '@expense/shared/types/database.types'
import { CreateUserSchema, UpdateUserSchema } from '@expense/shared/schemas/user'
import { generateTempPassword } from '@/lib/utils/password'
import { requirePermission } from '@/lib/auth/permissions'
import { syncUserAuthMetadata } from '@/lib/auth/sync-auth-metadata'
import { createClient } from '@/lib/supabase/server'

export type UserRow = Tables<'users'> & {
  departments: { name: string } | null
  user_roles: { role_id: string; roles: { display_label: string } | null }[]
}

export type AssignableRole = { id: string; name: string; display_label: string }

type State = { error?: string; success?: boolean; tempPassword?: string } | null

type ImportResult = {
  success?: boolean
  error?: string
  results?: {
    row: number
    name: string
    email: string
    role: string
    department: string
    status: 'ok' | 'error'
    message?: string
    tempPassword?: string
  }[]
}

async function requireUserManage() {
  return requirePermission('USER_MANAGE')
}

export async function getUsers(): Promise<{ data: UserRow[] | null; error: string | null }> {
  const supabase = await createClient()
  const { data, error } = await supabase
    .from('users')
    .select('*, departments(name), user_roles(role_id, roles(display_label))')
    .order('name')

  return { data: data as UserRow[] | null, error: error?.message ?? null }
}

export async function getAssignableRoles(): Promise<{ data: AssignableRole[]; error: string | null }> {
  const supabase = await createClient()
  const { data, error } = await supabase
    .from('roles')
    .select('id, name, display_label')
    .eq('is_active', true)
    .order('display_label')

  return { data: (data ?? []) as AssignableRole[], error: error?.message ?? null }
}

export async function createUser(_prevState: State, formData: FormData): Promise<State> {
  let supabase: Awaited<ReturnType<typeof requireUserManage>>['supabase']
  try {
    ({ supabase } = await requireUserManage())
  } catch (e) {
    return { error: (e as Error).message }
  }

  const parsed = CreateUserSchema.safeParse({
    name: formData.get('name'),
    email: formData.get('email'),
    roleIds: formData.getAll('roleIds') as string[],
    departmentId: formData.get('departmentId'),
  })
  if (!parsed.success) return { error: parsed.error.issues[0].message }

  const { name, email, roleIds, departmentId } = parsed.data
  const tempPassword = generateTempPassword()
  const adminClient = createAdminClient()

  const { data: newAuthUser, error: authCreateError } = await adminClient.auth.admin.createUser({
    email,
    password: tempPassword,
    app_metadata: { requiresPasswordChange: true },
    email_confirm: true,
  })
  if (authCreateError) {
    if (authCreateError.message.includes('already registered')) return { error: 'Email already exists' }
    return { error: authCreateError.message }
  }

  const { data: newUserRow, error: dbError } = await supabase
    .from('users')
    .insert({ name, email, department_id: departmentId, supabase_auth_id: newAuthUser.user.id })
    .select('id')
    .single()
  if (dbError || !newUserRow) {
    await adminClient.auth.admin.deleteUser(newAuthUser.user.id)
    if (dbError?.code === '23505') return { error: 'Email already exists' }
    return { error: dbError?.message ?? 'Failed to create user' }
  }

  const { error: rpcErr } = await supabase.rpc('set_user_roles', {
    p_user_id: newUserRow.id,
    p_role_ids: roleIds,
  })
  if (rpcErr) {
    await supabase.from('users').delete().eq('id', newUserRow.id)
    await adminClient.auth.admin.deleteUser(newAuthUser.user.id)
    return { error: rpcErr.message }
  }

  await syncUserAuthMetadata(newAuthUser.user.id)

  return { success: true, tempPassword }
}

export async function updateUser(_prevState: State, formData: FormData): Promise<State> {
  let actor: Awaited<ReturnType<typeof requireUserManage>>['actor']
  let supabase: Awaited<ReturnType<typeof requireUserManage>>['supabase']
  try {
    ({ actor, supabase } = await requireUserManage())
  } catch (e) {
    return { error: (e as Error).message }
  }

  const parsed = UpdateUserSchema.safeParse({
    id: formData.get('id'),
    name: formData.get('name'),
    roleIds: formData.getAll('roleIds') as string[],
    departmentId: formData.get('departmentId'),
  })
  if (!parsed.success) return { error: parsed.error.issues[0].message }

  const { id, name, roleIds, departmentId } = parsed.data

  const { data: existing } = await supabase
    .from('users')
    .select('supabase_auth_id')
    .eq('id', id)
    .single()
  if (!existing) return { error: 'User not found' }

  const { data: priorRoles } = await supabase
    .from('user_roles')
    .select('role_id')
    .eq('user_id', id)
  const priorRoleIds = (priorRoles ?? []).map((r) => r.role_id).sort()
  const nextRoleIds = [...roleIds].sort()
  const rolesChanged =
    priorRoleIds.length !== nextRoleIds.length ||
    priorRoleIds.some((rid, i) => rid !== nextRoleIds[i])

  const { error: dbError } = await supabase
    .from('users')
    .update({ name, department_id: departmentId })
    .eq('id', id)
  if (dbError) return { error: dbError.message }

  const { error: rpcErr } = await supabase.rpc('set_user_roles', {
    p_user_id: id,
    p_role_ids: roleIds,
  })
  if (rpcErr) return { error: rpcErr.message }

  await syncUserAuthMetadata(existing.supabase_auth_id)
  const adminClient = createAdminClient()
  await adminClient.auth.admin.signOut(existing.supabase_auth_id, 'global')

  // Trigger 00011 audits the users.UPDATE; this row audits user_roles writes
  // (no trigger on user_roles). Skipped when roles are unchanged to avoid a
  // duplicate USER_UPDATED row.
  if (rolesChanged) {
    await logAudit(supabase, {
      userId: actor.id,
      action: 'USER_ROLES_UPDATED',
      entityType: 'user',
      entityId: id,
      metadata: { roleIds },
    })
  }

  return { success: true }
}

export async function deactivateUser(id: string): Promise<{ error?: string }> {
  let supabase: Awaited<ReturnType<typeof requireUserManage>>['supabase']
  try {
    ({ supabase } = await requireUserManage())
  } catch (e) {
    return { error: (e as Error).message }
  }

  const { data: existing } = await supabase
    .from('users')
    .select('supabase_auth_id')
    .eq('id', id)
    .single()

  if (!existing) return { error: 'User not found' }

  const adminClient = createAdminClient()

  await adminClient.auth.admin.updateUserById(existing.supabase_auth_id, {
    ban_duration: '876000h',
  })

  const { error: dbError } = await supabase
    .from('users')
    .update({ is_active: false })
    .eq('id', id)

  if (dbError) return { error: dbError.message }

  return {}
}

export async function activateUser(id: string): Promise<{ error?: string }> {
  let supabase: Awaited<ReturnType<typeof requireUserManage>>['supabase']
  try {
    ({ supabase } = await requireUserManage())
  } catch (e) {
    return { error: (e as Error).message }
  }

  const { data: existing } = await supabase
    .from('users')
    .select('supabase_auth_id')
    .eq('id', id)
    .single()

  if (!existing) return { error: 'User not found' }

  const adminClient = createAdminClient()

  await adminClient.auth.admin.updateUserById(existing.supabase_auth_id, {
    ban_duration: 'none',
  })

  const { error: dbError } = await supabase
    .from('users')
    .update({ is_active: true })
    .eq('id', id)

  if (dbError) return { error: dbError.message }

  return {}
}

export async function bulkImportUsers(_prevState: ImportResult | null, formData: FormData): Promise<ImportResult> {
  let actor: Awaited<ReturnType<typeof requireUserManage>>['actor']
  let supabase: Awaited<ReturnType<typeof requireUserManage>>['supabase']
  try {
    ({ actor, supabase } = await requireUserManage())
  } catch (e) {
    return { error: (e as Error).message }
  }

  const file = formData.get('file') as File | null
  if (!file || file.size === 0) return { error: 'No file provided' }

  const text = await file.text()
  const parsed = Papa.parse<{ name: string; email: string; role: string; department: string }>(text, {
    header: true,
    skipEmptyLines: true,
  })

  if (parsed.errors.length > 0 && parsed.data.length === 0) {
    return { error: 'Failed to parse CSV file' }
  }

  const { data: departments } = await supabase.from('departments').select('id, name').eq('is_active', true)
  const deptMap = new Map((departments ?? []).map((d) => [d.name.toLowerCase(), d.id]))

  const { data: rolesRows } = await supabase.from('roles').select('id, name').eq('is_active', true)
  const roleMap = new Map((rolesRows ?? []).map((r) => [r.name, r.id]))

  const adminClient = createAdminClient()
  const results: ImportResult['results'] = []
  let succeeded = 0
  let failed = 0

  for (let i = 0; i < parsed.data.length; i++) {
    const row = parsed.data[i]
    const rowNum = i + 2
    const rawName = row.name?.trim() ?? ''
    const rawEmail = row.email?.trim() ?? ''
    const rawRole = row.role?.trim() ?? ''
    const rawDepartment = row.department?.trim() ?? ''

    const roleNames = rawRole.split(',').map((s) => s.trim().toLowerCase()).filter(Boolean)
    const roleIds = roleNames.map((n) => roleMap.get(n)).filter((v): v is string => !!v)
    if (roleIds.length !== roleNames.length || roleIds.length === 0) {
      results.push({
        row: rowNum,
        name: rawName,
        email: rawEmail,
        role: rawRole,
        department: rawDepartment,
        status: 'error',
        message: roleIds.length === 0 ? 'Role required' : `Unknown role(s): ${roleNames.join(', ')}`,
      })
      failed++
      continue
    }

    const parseResult = CreateUserSchema.safeParse({
      name: rawName,
      email: rawEmail,
      roleIds,
      departmentId: deptMap.get(rawDepartment.toLowerCase()),
    })

    if (!parseResult.success) {
      results.push({
        row: rowNum,
        name: rawName,
        email: rawEmail,
        role: rawRole,
        department: rawDepartment,
        status: 'error',
        message: parseResult.error.issues[0].message,
      })
      failed++
      continue
    }

    const { name, email, departmentId } = parseResult.data
    const tempPassword = generateTempPassword()

    const { data: newAuthUser, error: authCreateError } = await adminClient.auth.admin.createUser({
      email,
      password: tempPassword,
      app_metadata: { requiresPasswordChange: true },
      email_confirm: true,
    })

    if (authCreateError) {
      results.push({
        row: rowNum,
        name: rawName,
        email,
        role: rawRole,
        department: rawDepartment,
        status: 'error',
        message: authCreateError.message,
      })
      failed++
      continue
    }

    const { data: newUserRow, error: dbError } = await supabase
      .from('users')
      .insert({
        name,
        email,
        department_id: departmentId,
        supabase_auth_id: newAuthUser.user.id,
      })
      .select('id')
      .single()

    if (dbError || !newUserRow) {
      await adminClient.auth.admin.deleteUser(newAuthUser.user.id)
      results.push({
        row: rowNum,
        name: rawName,
        email,
        role: rawRole,
        department: rawDepartment,
        status: 'error',
        message: dbError?.message ?? 'Failed to insert user',
      })
      failed++
      continue
    }

    const { error: rpcErr } = await supabase.rpc('set_user_roles', {
      p_user_id: newUserRow.id,
      p_role_ids: roleIds,
    })
    if (rpcErr) {
      await supabase.from('users').delete().eq('id', newUserRow.id)
      await adminClient.auth.admin.deleteUser(newAuthUser.user.id)
      results.push({
        row: rowNum,
        name: rawName,
        email,
        role: rawRole,
        department: rawDepartment,
        status: 'error',
        message: rpcErr.message,
      })
      failed++
      continue
    }

    await syncUserAuthMetadata(newAuthUser.user.id)

    results.push({
      row: rowNum,
      name,
      email,
      role: rawRole,
      department: rawDepartment,
      status: 'ok',
      tempPassword,
    })
    succeeded++
  }

  await logAudit(supabase, {
    userId: actor.id,
    action: 'USER_IMPORTED',
    entityType: 'user',
    metadata: { total: parsed.data.length, succeeded, failed },
  })

  return { success: true, results }
}
