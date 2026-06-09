import { NextResponse } from 'next/server'
import { getSupabaseUserFromRequest } from '@/lib/supabase/api-auth'
import { getPermissionsFromUser } from '@expense/shared/permissions'
import type { SupabaseClient, User } from '@supabase/supabase-js'
import type { Database } from '@expense/shared/types/database.types'

const RECEIPT_PERMISSIONS = ['CLAIM_SUBMIT', 'CLAIM_APPROVE', 'CLAIM_VIEW_APPROVED_ALL'] as const

export async function GET(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params

  let supabase: SupabaseClient<Database>
  let user: User
  try {
    ({ supabase, user } = await getSupabaseUserFromRequest(request))
  } catch {
    return NextResponse.json({ error: 'Unauthenticated' }, { status: 401 })
  }

  const perms = getPermissionsFromUser(user)
  if (!RECEIPT_PERMISSIONS.some((p) => perms.includes(p))) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
  }

  // RLS (claims_select policy) enforces visibility:
  //   CLAIM_SUBMIT + own / CLAIM_APPROVE + same dept / CLAIM_VIEW_APPROVED_ALL + APPROVED.
  // If .single() returns no row, the user can't see the claim → 404.
  const { data: claim } = await supabase
    .from('expense_claims')
    .select('id, receipt_url, receipt_mime_type')
    .eq('id', id)
    .single()

  if (!claim || !claim.receipt_url) {
    return NextResponse.json({ error: 'Not found' }, { status: 404 })
  }

  const response = await fetch(claim.receipt_url, {
    headers: { Authorization: `Bearer ${process.env.BLOB_READ_WRITE_TOKEN}` },
  })
  if (!response.ok) {
    return NextResponse.json({ error: 'Failed to fetch receipt' }, { status: 502 })
  }

  const contentType = claim.receipt_mime_type ?? response.headers.get('content-type') ?? 'application/octet-stream'

  return new Response(response.body, {
    headers: {
      'Content-Type': contentType,
      'Content-Disposition': 'inline',
      'Cache-Control': 'private, max-age=3600',
    },
  })
}
