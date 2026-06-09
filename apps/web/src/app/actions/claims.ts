'use server'

import { del } from '@vercel/blob'
import { createClient } from '@/lib/supabase/server'
import { createAdminClient } from '@/lib/supabase/admin'
import { logAudit } from '@/lib/utils/audit'
import { runPolicyEngine } from '@expense/shared/policy-engine'
import { formatViolationsReason } from '@expense/shared/policy-engine/format-violations'
import type { Tables } from '@expense/shared/types/database.types'
import type { Json } from '@expense/shared/types/database.types'
import { ClaimSchema } from '@expense/shared/schemas/claim'
import { requirePermission } from '@/lib/auth/permissions'

export type ClaimRow = Tables<'expense_claims'> & {
  categories: { name: string } | null
  approving_manager: { name: string } | null
  claimant: { name: string; department_id: string } | null
}

export type ClaimDetail = ClaimRow

export type Approver = { id: string; name: string }

type State =
  | { error?: string; success?: boolean; claimId?: string; status?: string }
  | null

async function requireClaimSubmit() {
  return requirePermission('CLAIM_SUBMIT')
}

export async function getClaims(): Promise<{ data: ClaimRow[] | null; error: string | null }> {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return { data: null, error: 'Unauthenticated' }

  const { data: currentUser } = await supabase
    .from('users')
    .select('id')
    .eq('supabase_auth_id', user.id)
    .single()

  if (!currentUser) return { data: null, error: 'User not found' }

  const { data, error } = await supabase
    .from('expense_claims')
    .select(`
      *,
      categories(name),
      approving_manager:users!expense_claims_approving_manager_id_fkey(name),
      claimant:users!expense_claims_claimant_id_fkey(name, department_id)
    `)
    .eq('claimant_id', currentUser.id)
    .order('created_at', { ascending: false })

  return { data: data as ClaimRow[] | null, error: error?.message ?? null }
}

export async function getClaimById(id: string): Promise<{ data: ClaimDetail | null; error: string | null }> {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return { data: null, error: 'Unauthenticated' }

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

  if (error || !data) return { data: null, error: 'Claim not found' }

  return { data: data as ClaimDetail, error: null }
}

export async function getApprovers(): Promise<{ data: Approver[] | null; error: string | null }> {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return { data: null, error: 'Unauthenticated' }

  const { data: currentUser } = await supabase
    .from('users')
    .select('id, department_id')
    .eq('supabase_auth_id', user.id)
    .single()

  if (!currentUser) return { data: null, error: 'User not found' }

  const { data: approvalRoles } = await supabase
    .from('role_permissions')
    .select('role_id')
    .eq('permission', 'CLAIM_APPROVE')
  const approvalRoleIds = (approvalRoles ?? []).map((r) => r.role_id)

  if (approvalRoleIds.length === 0) return { data: [], error: null }

  // user_roles RLS only lets a user read their own row (or all rows if they
  // hold USER_MANAGE). For the dropdown to surface ANY approver other than
  // the requester themselves, this read has to bypass RLS. Scoped to a
  // single column from a single table — no other escalation.
  const admin = createAdminClient()
  const { data: userRoles } = await admin
    .from('user_roles')
    .select('user_id')
    .in('role_id', approvalRoleIds)
  const approverIds = [...new Set((userRoles ?? []).map((r) => r.user_id))]

  if (approverIds.length === 0) return { data: [], error: null }

  const { data, error } = await supabase
    .from('users')
    .select('id, name')
    .in('id', approverIds)
    .eq('department_id', currentUser.department_id)
    .eq('is_active', true)
    .neq('id', currentUser.id)
    .order('name')

  return { data, error: error?.message ?? null }
}

export async function saveDraft(_prevState: State, formData: FormData): Promise<State> {
  let actor: Awaited<ReturnType<typeof requireClaimSubmit>>['actor']
  let supabase: Awaited<ReturnType<typeof requireClaimSubmit>>['supabase']
  try {
    ({ actor, supabase } = await requireClaimSubmit())
  } catch (e) {
    return { error: (e as Error).message }
  }

  const parsed = ClaimSchema.safeParse({
    claimId: formData.get('claimId') || undefined,
    categoryId: formData.get('categoryId'),
    approvingManagerId: formData.get('approvingManagerId'),
    amount: formData.get('amount'),
    expenseDate: formData.get('expenseDate'),
    description: formData.get('description') || undefined,
    receiptUrl: formData.get('receiptUrl') || undefined,
    receiptHash: formData.get('receiptHash') || undefined,
    receiptFilename: formData.get('receiptFilename') || undefined,
    receiptMimeType: formData.get('receiptMimeType') || undefined,
  })
  if (!parsed.success) return { error: parsed.error.issues[0].message }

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

  if (claimId) {
    const { error } = await supabase
      .from('expense_claims')
      .update(claimData)
      .eq('id', claimId)
      .eq('claimant_id', actor.id)
      .eq('status', 'DRAFT')

    if (error) return { error: error.message }

    await logAudit(supabase, {
      userId: actor.id,
      action: 'CLAIM_EDITED',
      entityType: 'ExpenseClaim',
      entityId: claimId,
    })

    return { success: true, claimId }
  }

  const { data, error } = await supabase
    .from('expense_claims')
    .insert({ ...claimData, claimant_id: actor.id, status: 'DRAFT' })
    .select('id')
    .single()

  if (error) return { error: error.message }

  await logAudit(supabase, {
    userId: actor.id,
    action: 'CLAIM_DRAFT_CREATED',
    entityType: 'ExpenseClaim',
    entityId: data.id,
  })

  return { success: true, claimId: data.id }
}

export async function submitClaim(_prevState: State, formData: FormData): Promise<State> {
  let actor: Awaited<ReturnType<typeof requireClaimSubmit>>['actor']
  let supabase: Awaited<ReturnType<typeof requireClaimSubmit>>['supabase']
  try {
    ({ actor, supabase } = await requireClaimSubmit())
  } catch (e) {
    return { error: (e as Error).message }
  }

  const parsed = ClaimSchema.safeParse({
    claimId: formData.get('claimId') || undefined,
    categoryId: formData.get('categoryId'),
    approvingManagerId: formData.get('approvingManagerId'),
    amount: formData.get('amount'),
    expenseDate: formData.get('expenseDate'),
    description: formData.get('description') || undefined,
    receiptUrl: formData.get('receiptUrl') || undefined,
    receiptHash: formData.get('receiptHash') || undefined,
    receiptFilename: formData.get('receiptFilename') || undefined,
    receiptMimeType: formData.get('receiptMimeType') || undefined,
  })
  if (!parsed.success) return { error: parsed.error.issues[0].message }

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
    const { error } = await supabase
      .from('expense_claims')
      .update(claimData)
      .eq('id', claimId)
      .eq('claimant_id', actor.id)
      .eq('status', 'DRAFT')

    if (error) return { error: error.message }
  } else {
    const { data, error } = await supabase
      .from('expense_claims')
      .insert({ ...claimData, claimant_id: actor.id, status: 'DRAFT' })
      .select('id')
      .single()

    if (error) return { error: error.message }
    resolvedClaimId = data.id
  }

  if (!resolvedClaimId) return { error: 'Failed to create claim' }

  const policyResult = await runPolicyEngine(supabase, {
    id: resolvedClaimId,
    claimantId: actor.id,
    categoryId: fields.categoryId,
    departmentId: actor.department_id,
    amount: fields.amount,
    expenseDate: fields.expenseDate,
    receiptUrl: fields.receiptUrl ?? null,
    receiptHash: fields.receiptHash ?? null,
  })

  const newStatus = policyResult.pass ? 'PENDING' : 'REJECTED'
  const violationsJson = policyResult.violations.length > 0
    ? (policyResult.violations as unknown as Json)
    : null
  const rejectionReason = formatViolationsReason(policyResult.violations)

  const { error: rpcError } = await supabase.rpc('submit_claim', {
    p_claim_id: resolvedClaimId,
    p_status: newStatus,
    p_user_id: actor.id,
    p_violations: violationsJson,
    p_rejection_reason: rejectionReason ?? undefined,
  })
  if (rpcError) return { error: rpcError.message }

  return {
    success: true,
    claimId: resolvedClaimId,
    status: newStatus,
  }
}

export async function editClaim(_prevState: State, formData: FormData): Promise<State> {
  let actor: Awaited<ReturnType<typeof requireClaimSubmit>>['actor']
  let supabase: Awaited<ReturnType<typeof requireClaimSubmit>>['supabase']
  try {
    ({ actor, supabase } = await requireClaimSubmit())
  } catch (e) {
    return { error: (e as Error).message }
  }

  const parsed = ClaimSchema.safeParse({
    claimId: formData.get('claimId') || undefined,
    categoryId: formData.get('categoryId'),
    approvingManagerId: formData.get('approvingManagerId'),
    amount: formData.get('amount'),
    expenseDate: formData.get('expenseDate'),
    description: formData.get('description') || undefined,
    receiptUrl: formData.get('receiptUrl') || undefined,
    receiptHash: formData.get('receiptHash') || undefined,
    receiptFilename: formData.get('receiptFilename') || undefined,
    receiptMimeType: formData.get('receiptMimeType') || undefined,
  })
  if (!parsed.success) return { error: parsed.error.issues[0].message }

  const { claimId, ...fields } = parsed.data
  if (!claimId) return { error: 'Claim ID is required for editing' }

  const { data: existing } = await supabase
    .from('expense_claims')
    .select('receipt_url')
    .eq('id', claimId)
    .eq('claimant_id', actor.id)
    .eq('status', 'DRAFT')
    .single()

  if (!existing) return { error: 'Claim not found or not editable' }

  const oldReceiptUrl = existing.receipt_url
  const newReceiptUrl = fields.receiptUrl ?? null

  const { error } = await supabase
    .from('expense_claims')
    .update({
      category_id: fields.categoryId,
      approving_manager_id: fields.approvingManagerId,
      amount: fields.amount,
      expense_date: fields.expenseDate,
      description: fields.description ?? null,
      receipt_url: newReceiptUrl,
      receipt_hash: fields.receiptHash ?? null,
      receipt_filename: fields.receiptFilename ?? null,
      receipt_mime_type: fields.receiptMimeType ?? null,
    })
    .eq('id', claimId)
    .eq('claimant_id', actor.id)
    .eq('status', 'DRAFT')

  if (error) return { error: error.message }

  await logAudit(supabase, {
    userId: actor.id,
    action: 'CLAIM_EDITED',
    entityType: 'ExpenseClaim',
    entityId: claimId,
  })

  if (oldReceiptUrl && newReceiptUrl !== oldReceiptUrl) {
    try {
      await del(oldReceiptUrl)
    } catch (err) {
      console.error('Failed to delete old receipt blob:', oldReceiptUrl, err)
    }
  }

  return { success: true, claimId }
}

export async function resubmitClaim(_prevState: State, formData: FormData): Promise<State> {
  let actor: Awaited<ReturnType<typeof requireClaimSubmit>>['actor']
  let supabase: Awaited<ReturnType<typeof requireClaimSubmit>>['supabase']
  try {
    ({ actor, supabase } = await requireClaimSubmit())
  } catch (e) {
    return { error: (e as Error).message }
  }

  const parsed = ClaimSchema.safeParse({
    claimId: formData.get('claimId') || undefined,
    categoryId: formData.get('categoryId'),
    approvingManagerId: formData.get('approvingManagerId'),
    amount: formData.get('amount'),
    expenseDate: formData.get('expenseDate'),
    description: formData.get('description') || undefined,
    receiptUrl: formData.get('receiptUrl') || undefined,
    receiptHash: formData.get('receiptHash') || undefined,
    receiptFilename: formData.get('receiptFilename') || undefined,
    receiptMimeType: formData.get('receiptMimeType') || undefined,
  })
  if (!parsed.success) return { error: parsed.error.issues[0].message }

  const { claimId, ...fields } = parsed.data
  if (!claimId) return { error: 'Claim ID is required for resubmission' }

  const { data: existing } = await supabase
    .from('expense_claims')
    .select('receipt_url')
    .eq('id', claimId)
    .eq('claimant_id', actor.id)
    .eq('status', 'REJECTED')
    .single()

  if (!existing) return { error: 'Claim not found or not resubmittable' }

  const oldReceiptUrl = existing.receipt_url
  const newReceiptUrl = fields.receiptUrl ?? null

  const policyResult = await runPolicyEngine(supabase, {
    id: claimId,
    claimantId: actor.id,
    categoryId: fields.categoryId,
    departmentId: actor.department_id,
    amount: fields.amount,
    expenseDate: fields.expenseDate,
    receiptUrl: newReceiptUrl,
    receiptHash: fields.receiptHash ?? null,
  })

  const newStatus = policyResult.pass ? 'PENDING' : 'REJECTED'
  const violationsJson = policyResult.violations.length > 0
    ? (policyResult.violations as unknown as Json)
    : null
  const rejectionReason = formatViolationsReason(policyResult.violations)

  const { error } = await supabase.rpc('resubmit_claim', {
    p_claim_id: claimId,
    p_user_id: actor.id,
    p_status: newStatus,
    p_amount: fields.amount,
    p_category_id: fields.categoryId,
    p_description: fields.description ?? '',
    p_expense_date: fields.expenseDate,
    p_receipt_url: newReceiptUrl ?? '',
    p_receipt_filename: fields.receiptFilename ?? '',
    p_receipt_mime_type: fields.receiptMimeType ?? '',
    p_receipt_hash: fields.receiptHash ?? '',
    p_approving_manager_id: fields.approvingManagerId,
    p_violations: violationsJson,
    p_rejection_reason: rejectionReason ?? undefined,
  })

  if (error) return { error: error.message }

  if (oldReceiptUrl && newReceiptUrl !== oldReceiptUrl) {
    try {
      await del(oldReceiptUrl)
    } catch (err) {
      console.error('Failed to delete old receipt blob:', oldReceiptUrl, err)
    }
  }

  return {
    success: true,
    claimId,
    status: newStatus,
  }
}

export async function cancelClaim(id: string): Promise<{ error?: string }> {
  let actor: Awaited<ReturnType<typeof requireClaimSubmit>>['actor']
  let supabase: Awaited<ReturnType<typeof requireClaimSubmit>>['supabase']
  try {
    ({ actor, supabase } = await requireClaimSubmit())
  } catch (e) {
    return { error: (e as Error).message }
  }

  const { error } = await supabase.rpc('cancel_claim', {
    p_claim_id: id,
    p_user_id: actor.id,
  })

  if (error) return { error: error.message }
  return {}
}
