import { NextResponse } from 'next/server'
import { createLoadTestClient, createLoadTestAdminClient, extractBearerToken } from '@/lib/supabase/load-test'
import { hasPermission } from '@expense/shared/permissions'

// POST /api/load-test/approvals/bulk-approve — bulk approve claims
export async function POST(request: Request) {
  if (process.env.LOAD_TEST_MODE !== 'true') {
    return NextResponse.json({ error: 'Not Found' }, { status: 404 })
  }

  const token = extractBearerToken(request)
  if (!token) return NextResponse.json({ error: 'Unauthenticated' }, { status: 401 })

  const body = await request.json()
  const ids = body.ids

  if (!Array.isArray(ids) || ids.length === 0) {
    return NextResponse.json({ error: 'ids array is required' }, { status: 400 })
  }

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

  const { data, error } = await supabase.rpc('bulk_approve_claims', {
    p_claim_ids: ids,
    p_manager_id: actor.id,
  })

  if (error) return NextResponse.json({ error: error.message }, { status: 500 })

  const result = data as { approved: string[]; skipped: string[] }
  return NextResponse.json({
    approved: result.approved ?? [],
    skipped: result.skipped ?? [],
  })
}
