import { NextResponse } from 'next/server'
import { createLoadTestClient, createLoadTestAdminClient, extractBearerToken } from '@/lib/supabase/load-test'
import { hasPermission } from '@expense/shared/permissions'

// POST /api/load-test/approvals/[id]/approve — approve a claim
export async function POST(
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

  const supabase = createLoadTestAdminClient()

  const { data: actor } = await supabase
    .from('users')
    .select('id, department_id, is_active')
    .eq('supabase_auth_id', user.id)
    .single()

  if (!actor || !actor.is_active || !hasPermission(user, 'CLAIM_APPROVE')) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
  }

  const { error } = await createLoadTestClient(token).rpc('approve_claim', {
    p_claim_id: id,
    p_manager_id: actor.id,
  })

  if (error) return NextResponse.json({ error: error.message }, { status: 500 })
  return NextResponse.json({ success: true })
}
