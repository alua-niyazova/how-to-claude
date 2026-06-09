import { NextResponse } from 'next/server'
import { checkRateLimit } from '@/lib/utils/rate-limit'
import { logAudit } from '@/lib/utils/audit'
import { generateClaimsCSV, buildClaimCsvRow } from '@/lib/utils/csv'
import { createLoadTestClient, createLoadTestAdminClient, extractBearerToken } from '@/lib/supabase/load-test'
import { hasPermission } from '@expense/shared/permissions'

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

  if (!actor || !actor.is_active) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
  }

  if (!hasPermission(user, 'CLAIM_VIEW_APPROVED_ALL') || !hasPermission(user, 'FINANCE_EXPORT')) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
  }

  const allowed = await checkRateLimit(supabase, actor.id, 'csv_export', 10)
  if (!allowed) {
    return NextResponse.json({ error: 'Rate limit exceeded. Max 10 exports per hour.' }, { status: 429 })
  }

  const url = new URL(request.url)
  const status = url.searchParams.get('status') ?? 'APPROVED'
  const category_id = url.searchParams.get('category_id')
  const department_id = url.searchParams.get('department_id')
  const date_from = url.searchParams.get('date_from')
  const date_to = url.searchParams.get('date_to')

  let query = supabase
    .from('expense_claims')
    .select(`
      id, amount, expense_date, description, status, approved_at,
      claimant:users!expense_claims_claimant_id_fkey(
        name, email,
        department:departments!users_department_id_fkey(name)
      ),
      categories(name),
      approving_manager:users!expense_claims_approving_manager_id_fkey(name)
    `)
    .order('expense_date', { ascending: false })

  if (status !== 'ALL') {
    query = query.eq('status', status as 'DRAFT' | 'PENDING' | 'APPROVED' | 'REJECTED' | 'CANCELLED')
  }
  if (category_id) {
    query = query.eq('category_id', category_id)
  }
  if (date_from) {
    query = query.gte('expense_date', date_from)
  }
  if (date_to) {
    query = query.lte('expense_date', date_to)
  }
  if (department_id) {
    const { data: deptUsers } = await supabase
      .from('users')
      .select('id')
      .eq('department_id', department_id)
    const userIds = (deptUsers ?? []).map((u) => u.id)
    if (userIds.length === 0) {
      const csv = generateClaimsCSV([])
      return new Response(csv, {
        headers: {
          'Content-Type': 'text/csv',
          'Content-Disposition': `attachment; filename="claims-export.csv"`,
        },
      })
    }
    query = query.in('claimant_id', userIds)
  }

  const { data: claims, error } = await query

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 })
  }

  const rows = (claims ?? []).map((c) => buildClaimCsvRow(c as Parameters<typeof buildClaimCsvRow>[0]))
  const csv = generateClaimsCSV(rows)

  await logAudit(supabase, {
    userId: actor.id,
    action: 'EXPORT_GENERATED',
    entityType: 'ExpenseClaim',
    metadata: {
      filters: { status, category_id, department_id, date_from, date_to },
      row_count: rows.length,
    },
    ipAddress: request.headers.get('x-forwarded-for') ?? request.headers.get('x-real-ip'),
    userAgent: request.headers.get('user-agent'),
  })

  const date = new Date().toISOString().slice(0, 10)
  return new Response(csv, {
    headers: {
      'Content-Type': 'text/csv',
      'Content-Disposition': `attachment; filename="claims-export-${date}.csv"`,
      'Cache-Control': 'no-store',
    },
  })
}
