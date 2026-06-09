'use server'

import { requirePermission } from '@/lib/auth/permissions'

export type AdminStats = {
  totalActiveUsers: number
  usersByRole: { role: string; count: number }[]
  usersByDept: { dept_name: string; count: number }[]
  pendingClaimsCount: number
  claimsThisMonth: number
  violationsThisMonth: number
  violationsByRule: { rule_name: string; count: number }[]
  recentActivity: { action: string; user_name: string; created_at: string }[]
}

export async function getAdminStats(): Promise<{ data: AdminStats | null; error: string | null }> {
  let supabase: Awaited<ReturnType<typeof requirePermission>>['supabase']
  try {
    ({ supabase } = await requirePermission('USER_MANAGE'))
  } catch (e) {
    return { data: null, error: (e as Error).message }
  }

  const now = new Date()
  const thisMonthStart = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-01`

  const [usersResult, userRolesResult, claimsResult, violationsResult, recentResult] = await Promise.all([
    supabase
      .from('users')
      .select('id, department:departments!users_department_id_fkey(name)')
      .eq('is_active', true),

    supabase
      .from('user_roles')
      .select('user_id, roles!inner(display_label, is_active)'),

    supabase
      .from('expense_claims')
      .select('id, status, expense_date'),

    supabase
      .from('audit_logs')
      .select('metadata')
      .eq('action', 'CLAIM_SUBMITTED')
      .gte('created_at', thisMonthStart)
      .not('metadata', 'is', null),

    supabase
      .from('audit_logs')
      .select('action, created_at, user:users!audit_logs_user_id_fkey(name)')
      .order('created_at', { ascending: false })
      .limit(10),
  ])

  const users = usersResult.data ?? []
  const totalActiveUsers = users.length

  const activeUserIds = new Set(users.map((u) => u.id))
  const roleMap: Record<string, number> = {}
  for (const ur of (userRolesResult.data ?? []) as unknown as Array<{
    user_id: string
    roles: { display_label: string; is_active: boolean } | null
  }>) {
    if (!ur.roles?.is_active) continue
    if (!activeUserIds.has(ur.user_id)) continue
    const label = ur.roles.display_label
    roleMap[label] = (roleMap[label] ?? 0) + 1
  }
  const usersByRole = Object.entries(roleMap).map(([role, count]) => ({ role, count }))

  const deptMap: Record<string, number> = {}
  for (const u of users) {
    const deptName = (u.department as { name: string } | null)?.name ?? 'Unassigned'
    deptMap[deptName] = (deptMap[deptName] ?? 0) + 1
  }
  const usersByDept = Object.entries(deptMap)
    .map(([dept_name, count]) => ({ dept_name, count }))
    .sort((a, b) => b.count - a.count)

  const claims = claimsResult.data ?? []
  const pendingClaimsCount = claims.filter((c) => c.status === 'PENDING').length
  const claimsThisMonth = claims.filter(
    (c) => c.expense_date >= thisMonthStart && (c.status === 'APPROVED' || c.status === 'PENDING')
  ).length

  const violationLogs = violationsResult.data ?? []
  const ruleHits: Record<string, number> = {}
  let violationsThisMonth = 0

  for (const log of violationLogs) {
    const meta = log.metadata as Record<string, unknown> | null
    const violations = meta?.violations
    if (!Array.isArray(violations) || violations.length === 0) continue
    violationsThisMonth++
    for (const v of violations as { rule_id?: string; rule_name?: string }[]) {
      const key = v.rule_name ?? v.rule_id ?? 'Unknown'
      ruleHits[key] = (ruleHits[key] ?? 0) + 1
    }
  }

  const violationsByRule = Object.entries(ruleHits)
    .map(([rule_name, count]) => ({ rule_name, count }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 5)

  const recentActivity = (recentResult.data ?? []).map((entry) => ({
    action: entry.action,
    user_name: (entry.user as { name: string } | null)?.name ?? 'System',
    created_at: entry.created_at,
  }))

  return {
    data: {
      totalActiveUsers,
      usersByRole,
      usersByDept,
      pendingClaimsCount,
      claimsThisMonth,
      violationsThisMonth,
      violationsByRule,
      recentActivity,
    },
    error: null,
  }
}
