type SupabaseLikeError = { code?: string; message?: string }

export function mapRpcError(err: unknown): string {
  if (err !== null && typeof err === 'object' && 'code' in err) {
    const e = err as SupabaseLikeError
    if (e.code === 'P0001' && e.message) return e.message
    if (e.code === '42501') return 'You do not have permission to perform this action'
  }
  console.warn('Unexpected RPC error:', err)
  return 'Something went wrong. Try again.'
}
