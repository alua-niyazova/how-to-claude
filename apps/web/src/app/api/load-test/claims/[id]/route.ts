import { NextResponse } from 'next/server'
import { createLoadTestClient, createLoadTestAdminClient, extractBearerToken } from '@/lib/supabase/load-test'
import { hasPermission } from '@expense/shared/permissions'

export async function GET(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  if (process.env.LOAD_TEST_MODE !== 'true') {
    return NextResponse.json({ error: 'Not Found' }, { status: 404 })
  }

  const token = extractBearerToken(request)
  if (!token) return NextResponse.json({ error: 'Unauthenticated' }, { status: 401 })

  const { id } = await params
  const { data: { user } } = await createLoadTestClient(token).auth.getUser()
  if (!user) return NextResponse.json({ error: 'Unauthenticated' }, { status: 401 })

  const canSubmit  = hasPermission(user, 'CLAIM_SUBMIT')
  const canApprove = hasPermission(user, 'CLAIM_APPROVE')
  const canViewAll = hasPermission(user, 'CLAIM_VIEW_APPROVED_ALL')

  if (!canSubmit && !canApprove && !canViewAll) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
  }

  const supabase = createLoadTestAdminClient()
  const { data: currentUser } = await supabase
    .from('users')
    .select('id, department_id')
    .eq('supabase_auth_id', user.id)
    .single()

  if (!currentUser) return NextResponse.json({ error: 'User not found' }, { status: 404 })

  const { data, error } = await supabase
    .from('expense_claims')
    .select(`
      *,
      categories(name),
      approving_manager:users!expense_claims_approving_manager_id_fkey(name),
      claimant:users!expense_claims_claimant_id_fkey(name, department_id)
    `)
    .eq('id', id)
    .single()

  if (error || !data) return NextResponse.json({ error: 'Claim not found' }, { status: 404 })

  const claimantDeptId = (data.claimant as { department_id: string } | null)?.department_id

  if (canApprove) {
    if (claimantDeptId !== currentUser.department_id) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
    }
  } else if (canViewAll) {
    // finance — no further restriction
  } else {
    // employee — own claims only
    if (data.claimant_id !== currentUser.id) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
    }
  }

  return NextResponse.json({ data })
}
