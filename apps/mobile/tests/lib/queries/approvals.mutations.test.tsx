// apps/mobile/tests/lib/queries/approvals.mutations.test.tsx
/**
 * @jest-environment jsdom
 */

process.env.EXPO_PUBLIC_SUPABASE_URL = 'https://test.supabase.co'
process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY = 'test-anon-key'

import { renderHook, act } from '@testing-library/react-native'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import type { ReactNode } from 'react'
import React from 'react'

const mockRpc = jest.fn()
jest.mock('@/lib/supabase', () => ({ supabase: { rpc: mockRpc } }))

import { meKeys } from '@/lib/queries/keys'
const apprMod = require('@/lib/queries/approvals') as typeof import('@/lib/queries/approvals')
const { useApproveClaim, useRejectClaim, useBulkApproveClaims } = apprMod

const ME = { id: 'mgr-1', department_id: 'd', name: 'M' }

function setupClient() {
  const qc = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  })
  qc.setQueryData(meKeys.current(), ME)
  return qc
}
function wrap(qc: QueryClient) {
  return function W({ children }: { children: ReactNode }) {
    return <QueryClientProvider client={qc}>{children}</QueryClientProvider>
  }
}

beforeEach(() => mockRpc.mockReset())

describe('useApproveClaim', () => {
  it('calls approve_claim and invalidates both key namespaces', async () => {
    const qc = setupClient()
    const spy = jest.spyOn(qc, 'invalidateQueries')
    mockRpc.mockResolvedValueOnce({ data: null, error: null })

    const { result } = renderHook(() => useApproveClaim(), { wrapper: wrap(qc) })
    await act(async () => { await result.current.mutateAsync({ claimId: 'cl-1' }) })

    expect(mockRpc).toHaveBeenCalledWith('approve_claim', {
      p_claim_id: 'cl-1',
      p_manager_id: ME.id,
    })
    expect(spy).toHaveBeenCalledWith({ queryKey: ['claims'] })
    expect(spy).toHaveBeenCalledWith({ queryKey: ['approvals'] })
  })
})

describe('useRejectClaim', () => {
  it('trims reason and rejects empty', async () => {
    const qc = setupClient()
    const { result } = renderHook(() => useRejectClaim(), { wrapper: wrap(qc) })
    await act(async () => {
      try { await result.current.mutateAsync({ claimId: 'cl-1', reason: '   ' }) } catch { /* */ }
    })
    expect(result.current.isError).toBe(true)
    expect(mockRpc).not.toHaveBeenCalled()
  })

  it('calls reject_claim with trimmed reason', async () => {
    const qc = setupClient()
    mockRpc.mockResolvedValueOnce({ data: null, error: null })

    const { result } = renderHook(() => useRejectClaim(), { wrapper: wrap(qc) })
    await act(async () => {
      await result.current.mutateAsync({ claimId: 'cl-2', reason: '  not allowed  ' })
    })

    expect(mockRpc).toHaveBeenCalledWith('reject_claim', {
      p_claim_id: 'cl-2',
      p_manager_id: ME.id,
      p_reason: 'not allowed',
    })
  })
})

describe('useBulkApproveClaims', () => {
  it('rejects empty array', async () => {
    const qc = setupClient()
    const { result } = renderHook(() => useBulkApproveClaims(), { wrapper: wrap(qc) })
    await act(async () => {
      try { await result.current.mutateAsync({ claimIds: [] }) } catch { /* */ }
    })
    expect(result.current.isError).toBe(true)
    expect(mockRpc).not.toHaveBeenCalled()
  })

  it('passes ids and returns approved/skipped', async () => {
    const qc = setupClient()
    mockRpc.mockResolvedValueOnce({
      data: { approved: ['a', 'b'], skipped: ['c'] },
      error: null,
    })

    const { result } = renderHook(() => useBulkApproveClaims(), { wrapper: wrap(qc) })
    let ret: unknown
    await act(async () => {
      ret = await result.current.mutateAsync({ claimIds: ['a', 'b', 'c'] })
    })

    expect(mockRpc).toHaveBeenCalledWith('bulk_approve_claims', {
      p_claim_ids: ['a', 'b', 'c'],
      p_manager_id: ME.id,
    })
    expect(ret).toEqual({ approved: ['a', 'b'], skipped: ['c'] })
  })
})
