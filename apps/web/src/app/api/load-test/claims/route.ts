import { NextResponse } from 'next/server'
import { createLoadTestClient, createLoadTestAdminClient, extractBearerToken } from '@/lib/supabase/load-test'
import { hasPermission } from '@expense/shared/permissions'
import { logAudit } from '@/lib/utils/audit'
import { runPolicyEngine } from '@expense/shared/policy-engine'
import type { Json } from '@expense/shared/types/database.types'
import { ClaimSchema } from '@expense/shared/schemas/claim'

function guardLoadTest() {
  if (process.env.LOAD_TEST_MODE !== 'true') {
    return NextResponse.json({ error: 'Not Found' }, { status: 404 })
  }
  return null
}

async function getAuthenticatedEmployee(request: Request) {
  const token = extractBearerToken(request)
  if (!token) return { supabase: null, actor: null, error: 'Unauthenticated' as const }

  const { data: { user } } = await createLoadTestClient(token).auth.getUser()
  if (!user) return { supabase: null, actor: null, error: 'Unauthenticated' as const }

  if (!hasPermission(user, 'CLAIM_SUBMIT')) {
    return { supabase: null, actor: null, error: 'Forbidden' as const }
  }

  const supabase = createLoadTestAdminClient()
  const { data: actor } = await supabase
    .from('users')
    .select('id, department_id, is_active')
    .eq('supabase_auth_id', user.id)
    .single()

  if (!actor || !actor.is_active) {
    return { supabase: null, actor: null, error: 'Forbidden' as const }
  }
  return { supabase, actor, error: null }
}

// GET /api/load-test/claims — list claims for authenticated employee
export async function GET(request: Request) {
  const blocked = guardLoadTest()
  if (blocked) return blocked

  const { supabase, actor, error: authError } = await getAuthenticatedEmployee(request)
  if (authError) {
    const status = authError === 'Unauthenticated' ? 401 : 403
    return NextResponse.json({ error: authError }, { status })
  }

  const { data, error } = await supabase!
    .from('expense_claims')
    .select(`
      *,
      categories(name),
      approving_manager:users!expense_claims_approving_manager_id_fkey(name),
      claimant:users!expense_claims_claimant_id_fkey(name, department_id)
    `)
    .eq('claimant_id', actor!.id)
    .order('created_at', { ascending: false })

  if (error) return NextResponse.json({ error: error.message }, { status: 500 })
  return NextResponse.json({ data })
}

// POST /api/load-test/claims — save draft and optionally submit
// Body: { ...claimFields, action: "draft" | "submit" }
export async function POST(request: Request) {
  const blocked = guardLoadTest()
  if (blocked) return blocked

  const { supabase, actor, error: authError } = await getAuthenticatedEmployee(request)
  if (authError) {
    const status = authError === 'Unauthenticated' ? 401 : 403
    return NextResponse.json({ error: authError }, { status })
  }

  const body = await request.json()
  const action = body.action ?? 'draft'

  const parsed = ClaimSchema.safeParse({
    claimId: body.claimId || undefined,
    categoryId: body.categoryId,
    approvingManagerId: body.approvingManagerId,
    amount: body.amount,
    expenseDate: body.expenseDate,
    description: body.description || undefined,
    receiptUrl: body.receiptUrl || undefined,
    receiptHash: body.receiptHash || undefined,
    receiptFilename: body.receiptFilename || undefined,
    receiptMimeType: body.receiptMimeType || undefined,
  })
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0].message }, { status: 400 })
  }

  const { claimId, ...fields } = parsed.data
  const claimData = {
    category_id: fields.categoryId,
    approving_manager_id: fields.approvingManagerId,
    amount: fields.amount,
    expense_date: fields.expenseDate,
    description: fields.description ?? null,
    receipt_url: fields.receiptUrl ?? null,
    receipt_hash: fields.receiptHash ?? null,
    receipt_filename: fields.receiptFilename ?? null,
    receipt_mime_type: fields.receiptMimeType ?? null,
  }

  let resolvedClaimId = claimId
  if (claimId) {
    const { error, count } = await supabase!
      .from('expense_claims')
      .update(claimData, { count: 'exact' })
      .eq('id', claimId)
      .eq('claimant_id', actor!.id)
      .eq('status', 'DRAFT')

    if (error) return NextResponse.json({ error: error.message }, { status: 500 })
    if (count === 0) {
      return NextResponse.json({ error: 'Claim not in DRAFT status or not owned by user', claimId }, { status: 409 })
    }
  } else {
    const { data, error } = await supabase!
      .from('expense_claims')
      .insert({ ...claimData, claimant_id: actor!.id, status: 'DRAFT' })
      .select('id')
      .single()

    if (error) return NextResponse.json({ error: error.message }, { status: 500 })
    resolvedClaimId = data.id
  }

  if (!resolvedClaimId) {
    return NextResponse.json({ error: 'Failed to create claim' }, { status: 500 })
  }

  await logAudit(supabase!, {
    userId: actor!.id,
    action: claimId ? 'CLAIM_EDITED' : 'CLAIM_DRAFT_CREATED',
    entityType: 'ExpenseClaim',
    entityId: resolvedClaimId,
  })

  if (action !== 'submit') {
    return NextResponse.json({ success: true, claimId: resolvedClaimId, status: 'DRAFT' })
  }

  const policyResult = await runPolicyEngine(supabase!, {
    id: resolvedClaimId,
    claimantId: actor!.id,
    categoryId: fields.categoryId,
    departmentId: actor!.department_id,
    amount: fields.amount,
    expenseDate: fields.expenseDate,
    receiptUrl: fields.receiptUrl ?? null,
    receiptHash: fields.receiptHash ?? null,
  })

  const newStatus = policyResult.pass ? 'PENDING' : 'REJECTED'
  const violationsJson = policyResult.violations.length > 0
    ? (policyResult.violations as unknown as Json)
    : null

  const { error: rpcError } = await supabase!.rpc('submit_claim', {
    p_claim_id: resolvedClaimId,
    p_status: newStatus,
    p_user_id: actor!.id,
    p_violations: violationsJson,
    p_rejection_reason: policyResult.violations.length > 0 ? (policyResult.violations[0].reason ?? undefined) : undefined,
  })
  if (rpcError) return NextResponse.json({ error: rpcError.message }, { status: 500 })

  return NextResponse.json({
    success: true,
    claimId: resolvedClaimId,
    status: newStatus,
    violations: policyResult.violations,
  })
}
