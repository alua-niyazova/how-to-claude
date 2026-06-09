import { NextResponse } from 'next/server'
import { createLoadTestClient, createLoadTestAdminClient, extractBearerToken } from '@/lib/supabase/load-test'
import { hasPermission } from '@expense/shared/permissions'

// GET /api/load-test/approvals — list pending claims for authenticated manager
export async function GET(request: Request) {
  if (process.env.LOAD_TEST_MODE !== 'true') {
    return NextResponse.json({ error: 'Not Found' }, { status: 404 })
  }

  const token = extractBearerToken(request)
  if (!token) return NextResponse.json({ error: 'Unauthenticated' }, { status: 401 })

  const { data: { user } } = await createLoadTestClient(token).auth.getUser()
  if (!user) return NextResponse.json({ error: 'Unauthenticated' }, { status: 401 })

  const supabase = createLoadTestAdminClient()

  const { data: actor } = await supabase
    .from('users')
    .select('id, department_id, is_active')
    .eq('supabase_auth_id', user.id)
    .single()

  if (!actor || !actor.is_active || !hasPermission(user, 'CLAIM_APPROVE')) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
  }

  const { data, error } = await supabase
    .from('expense_claims')
    .select(`
      *,
      categories(name),
      approving_manager:users!expense_claims_approving_manager_id_fkey(name),
      claimant:users!expense_claims_claimant_id_fkey(name, department_id)
    `)
    .eq('approving_manager_id', actor.id)
    .eq('status', 'PENDING')
    .order('submitted_at', { ascending: true })

  if (error) return NextResponse.json({ error: error.message }, { status: 500 })
  return NextResponse.json({ data })
}
