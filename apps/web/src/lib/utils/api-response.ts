import { NextResponse } from 'next/server'

/**
 * Log the real error server-side and return a generic message to the client.
 *
 * Raw Supabase/PostgREST errors carry internal detail (table/column/constraint
 * names) that aids reconnaissance if returned to a client (NEXT-ERROR-001).
 * Use this for unexpected 5xx failures; the operator still gets the full error
 * in server logs via the `context` label.
 */
export function serverErrorResponse(context: string, error: unknown, status = 500) {
  console.error(`[${context}]`, error)
  return NextResponse.json({ error: 'Internal server error' }, { status })
}
