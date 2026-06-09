// apps/mobile/tests/lib/queries/claims.mutations.test.tsx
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
// UPDATE chain: update().eq().eq().eq() — 3rd eq is the awaited terminal call
const mockUpdateEq3 = jest.fn()
const mockUpdateEq2 = jest.fn(() => ({ eq: mockUpdateEq3 }))
const mockUpdateEq1 = jest.fn(() => ({ eq: mockUpdateEq2 }))
const mockUpdate = jest.fn(() => ({ eq: mockUpdateEq1 }))
const mockFrom = jest.fn(() => ({ update: mockUpdate }))

jest.mock('@/lib/supabase', () => ({
  supabase: { from: mockFrom, rpc: mockRpc },
}))

const mockRunPolicyEngine = jest.fn()
jest.mock('@expense/shared/policy-engine', () => ({
  runPolicyEngine: (...args: unknown[]) => mockRunPolicyEngine(...args),
}))
const mockFormatViolationsReason = jest.fn()
jest.mock('@expense/shared/policy-engine/format-violations', () => ({
  formatViolationsReason: (...args: unknown[]) => mockFormatViolationsReason(...args),
}))

import { meKeys } from '@/lib/queries/keys'
const claimsMod = require('@/lib/queries/claims') as typeof import('@/lib/queries/claims')
const { useCancelClaim, useResubmitClaim } = claimsMod

const ME = { id: 'me-app-id', department_id: 'd', name: 'A' }

function setupClient(): QueryClient {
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

describe('useCancelClaim', () => {
  beforeEach(() => { mockRpc.mockReset() })

  it('calls cancel_claim with claim id + user id', async () => {
    const qc = setupClient()
    mockRpc.mockResolvedValueOnce({ data: null, error: null })
    const { result } = renderHook(() => useCancelClaim(), { wrapper: wrap(qc) })
    await act(async () => {
      await result.current.mutateAsync({ claimId: 'cl-7' })
    })
    expect(mockRpc).toHaveBeenCalledWith('cancel_claim', {
      p_claim_id: 'cl-7',
      p_user_id: ME.id,
    })
  })

  it('invalidates claimKeys.all on success', async () => {
    const qc = setupClient()
    const spy = jest.spyOn(qc, 'invalidateQueries')
    mockRpc.mockResolvedValueOnce({ data: null, error: null })
    const { result } = renderHook(() => useCancelClaim(), { wrapper: wrap(qc) })
    await act(async () => {
      await result.current.mutateAsync({ claimId: 'cl-7' })
    })
    expect(spy).toHaveBeenCalledWith({ queryKey: ['claims'] })
  })

  it('throws when not signed in', async () => {
    const qc = new QueryClient({
      defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
    })
    const { result } = renderHook(() => useCancelClaim(), { wrapper: wrap(qc) })
    await act(async () => {
      try { await result.current.mutateAsync({ claimId: 'cl-7' }) } catch { /* */ }
    })
    expect(result.current.isError).toBe(true)
  })
})

describe('useResubmitClaim', () => {
  beforeEach(() => {
    mockRpc.mockReset()
    mockUpdateEq3.mockReset()
    mockRunPolicyEngine.mockReset()
    mockFormatViolationsReason.mockReset()
  })

  it('updates REJECTED row, runs policy, calls resubmit_claim with 14 args', async () => {
    const qc = setupClient()
    mockUpdateEq3.mockResolvedValueOnce({ error: null })
    mockRunPolicyEngine.mockResolvedValueOnce({ pass: true, violations: [] })
    mockFormatViolationsReason.mockReturnValueOnce(null)
    mockRpc.mockResolvedValueOnce({ data: null, error: null })

    const { result } = renderHook(() => useResubmitClaim(), { wrapper: wrap(qc) })
    await act(async () => {
      await result.current.mutateAsync({
        claimId: 'rej-1',
        categoryId: 'cat-1',
        approvingManagerId: 'mgr-1',
        amount: 50,
        expenseDate: '2026-05-15',
        description: 'd',
        receiptUrl: 'https://blob/y.jpg',
        receiptFilename: 'y.jpg',
        receiptMimeType: 'image/jpeg',
        receiptHash: 'h',
      })
    })

    expect(mockUpdateEq2).toHaveBeenCalledWith('claimant_id', ME.id)
    // The 3rd eq checks status = REJECTED
    // (Tests already pin .eq calls in submit.test; here verify RPC.)
    expect(mockRpc).toHaveBeenCalledWith('resubmit_claim', expect.objectContaining({
      p_claim_id: 'rej-1',
      p_user_id: ME.id,
      p_status: 'PENDING',
      p_amount: 50,
      p_category_id: 'cat-1',
      p_description: 'd',
      p_expense_date: '2026-05-15',
      p_receipt_url: 'https://blob/y.jpg',
      p_receipt_filename: 'y.jpg',
      p_receipt_mime_type: 'image/jpeg',
      p_receipt_hash: 'h',
      p_approving_manager_id: 'mgr-1',
      p_violations: null,
      p_rejection_reason: undefined,
    }))
  })

  it('REJECTED status when policy fails', async () => {
    const qc = setupClient()
    mockUpdateEq3.mockResolvedValueOnce({ error: null })
    const v = [{ ruleId: 'r', message: 'no receipt' }]
    mockRunPolicyEngine.mockResolvedValueOnce({ pass: false, violations: v })
    mockFormatViolationsReason.mockReturnValueOnce('no receipt')
    mockRpc.mockResolvedValueOnce({ data: null, error: null })

    const { result } = renderHook(() => useResubmitClaim(), { wrapper: wrap(qc) })
    await act(async () => {
      await result.current.mutateAsync({
        claimId: 'rej-2',
        categoryId: 'cat-1',
        approvingManagerId: 'mgr-1',
        amount: 50,
        expenseDate: '2026-05-15',
      })
    })
    expect(mockRpc).toHaveBeenCalledWith('resubmit_claim', expect.objectContaining({
      p_status: 'REJECTED',
      p_violations: v,
      p_rejection_reason: 'no receipt',
    }))
  })
})
