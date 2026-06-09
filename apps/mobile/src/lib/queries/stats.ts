// apps/mobile/src/lib/queries/stats.ts
import { useQuery } from '@tanstack/react-query'
import { shapeSpendStats } from '@expense/shared/stats'
import type { SpendRow } from '@expense/shared/stats'
import { supabase } from '@/lib/supabase'
import { useCurrentAppUser } from './me'
import { statsKeys } from './keys'

function monthsAgo(n: number): string {
  const d = new Date()
  d.setUTCDate(1)
  d.setUTCMonth(d.getUTCMonth() - n)
  return d.toISOString()
}

/**
 * Team spend stats for manager overview.
 * RLS scopes the query to the manager's department — no explicit eq() filters.
 */
export function useTeamSpendStats({ months }: { months: number }) {
  return useQuery({
    queryKey: statsKeys.teamSpend(months),
    queryFn: async () => {
      const { data, error } = await supabase
        .from('expense_claims')
        .select(
          'claimant_name:claimant_id(name), category_name:category_id(name), amount, approved_at, status',
        )
        .gte('approved_at', monthsAgo(months - 1))
      if (error) throw error

      const rows: SpendRow[] = (data ?? [])
        .filter((r) => r.status === 'APPROVED')
        .map((r) => ({
          claimant: (r.claimant_name as unknown as { name: string } | null)?.name ?? 'Unknown',
          category: (r.category_name as unknown as { name: string } | null)?.name ?? 'Uncategorized',
          total_hkd: r.amount,
          approved_at: r.approved_at!,
        }))

      return shapeSpendStats(rows, { months, now: new Date(), groupBy: 'claimant' })
    },
  })
}

export type MyMonthStats = {
  submittedTotal: number
  submittedCount: number
  rejectedCount: number
  monthlyCap: number
  pctOfCap: number
}

/**
 * Current-month stats for the employee profile "THIS MONTH" section.
 */
export function useMyMonthStats() {
  const { data: me } = useCurrentAppUser()

  return useQuery({
    queryKey: me ? statsKeys.myMonth(me.id) : ['stats', 'my-month', 'anon'],
    enabled: !!me,
    queryFn: async (): Promise<MyMonthStats> => {
      const startOfMonth = new Date()
      startOfMonth.setUTCDate(1)
      startOfMonth.setUTCHours(0, 0, 0, 0)
      const iso = startOfMonth.toISOString()

      const { data, error } = await supabase
        .from('expense_claims')
        .select('amount, status')
        .eq('claimant_id', me!.id)
        .gte('created_at', iso)
      if (error) throw error

      const rows = data ?? []
      const submitted = rows.filter((r) => r.status !== 'DRAFT')
      const submittedTotal = submitted.reduce((s, r) => s + r.amount, 0)
      const submittedCount = submitted.length
      const rejectedCount = rows.filter((r) => r.status === 'REJECTED').length
      const monthlyCap = 8000
      const pctOfCap = monthlyCap > 0 ? Math.min(1, submittedTotal / monthlyCap) : 0

      return { submittedTotal, submittedCount, rejectedCount, monthlyCap, pctOfCap }
    },
  })
}

/**
 * Org-wide spend stats for finance analytics.
 * Same query as useTeamSpendStats but groups by category instead of claimant.
 * RLS scopes to finance-visible rows.
 */
export function useOrgSpendStats({ months }: { months: number }) {
  return useQuery({
    queryKey: statsKeys.orgSpend(months),
    queryFn: async () => {
      const { data, error } = await supabase
        .from('expense_claims')
        .select(
          'claimant_name:claimant_id(name), category_name:category_id(name), amount, approved_at, status',
        )
        .gte('approved_at', monthsAgo(months - 1))
      if (error) throw error

      const rows: SpendRow[] = (data ?? [])
        .filter((r) => r.status === 'APPROVED')
        .map((r) => ({
          claimant: (r.claimant_name as unknown as { name: string } | null)?.name ?? 'Unknown',
          category: (r.category_name as unknown as { name: string } | null)?.name ?? 'Uncategorized',
          total_hkd: r.amount,
          approved_at: r.approved_at!,
        }))

      return shapeSpendStats(rows, { months, now: new Date(), groupBy: 'category' })
    },
  })
}

export type AdminStats = {
  activeUsers: number
  activeClaims: number
  monthlySpend: number
  policyViolations: number
}

/**
 * Admin dashboard KPIs: active users, pending claims, month spend, violations.
 */
export function useAdminStats() {
  return useQuery({
    queryKey: statsKeys.admin(),
    queryFn: async (): Promise<AdminStats> => {
      const startOfMonth = new Date()
      startOfMonth.setUTCDate(1)
      startOfMonth.setUTCHours(0, 0, 0, 0)
      const iso = startOfMonth.toISOString()

      const [users, claims, monthSpend, violations] = await Promise.all([
        supabase
          .from('users')
          .select('id', { count: 'exact', head: true })
          .eq('is_active', true),
        supabase
          .from('expense_claims')
          .select('id', { count: 'exact', head: true })
          .eq('status', 'PENDING'),
        supabase
          .from('expense_claims')
          .select('amount')
          .gte('approved_at', iso)
          .eq('status', 'APPROVED'),
        supabase
          .from('expense_claims')
          .select('id', { count: 'exact', head: true })
          .eq('status', 'REJECTED')
          .gte('created_at', iso),
      ])

      if (users.error) throw users.error
      if (claims.error) throw claims.error
      if (monthSpend.error) throw monthSpend.error
      if (violations.error) throw violations.error

      const totalSpend = (monthSpend.data ?? []).reduce(
        (s: number, r: { amount: number }) => s + r.amount,
        0,
      )

      return {
        activeUsers: users.count ?? 0,
        activeClaims: claims.count ?? 0,
        monthlySpend: totalSpend,
        policyViolations: violations.count ?? 0,
      }
    },
  })
}
