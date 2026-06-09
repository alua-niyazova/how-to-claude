// apps/mobile/tests/lib/queries/claims.submit.test.tsx
/**
 * @jest-environment jsdom
 */

process.env.EXPO_PUBLIC_SUPABASE_URL = 'https://test.supabase.co'
process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY = 'test-anon-key'

import { renderHook, act } from '@testing-library/react-native'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import type { ReactNode } from 'react'
import React from 'react'

// INSERT path:  from(t).insert(row).select('id').single()
const mockInsertSingle = jest.fn()
const mockInsertSelect = jest.fn(() => ({ single: mockInsertSingle }))
const mockInsert = jest.fn(() => ({ select: mockInsertSelect }))

// UPDATE path:  from(t).update(row).eq('id', x).eq('claimant_id', y).eq('status', z)
// The 3rd .eq() is the awaited terminal call — it returns the Postgrest result directly.
const mockUpdateEq3 = jest.fn()
const mockUpdateEq2 = jest.fn(() => ({ eq: mockUpdateEq3 }))
const mockUpdateEq1 = jest.fn(() => ({ eq: mockUpdateEq2 }))
const mockUpdate = jest.fn(() => ({ eq: mockUpdateEq1 }))

const mockFrom = jest.fn(() => ({ insert: mockInsert, update: mockUpdate }))
const mockRpc = jest.fn()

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
const { useSubmitClaim } = claimsMod

const ME = { id: 'me-app-id', department_id: 'dept-A', name: 'Alice' }
const VALID_INPUT = {
  categoryId: 'cat-1',
  approvingManagerId: 'mgr-1',
  amount: 100,
  expenseDate: '2026-05-15',
  description: 'Lunch',
  receiptUrl: 'https://blob/x.jpg',
  receiptHash: 'abc',
  receiptFilename: 'x.jpg',
  receiptMimeType: 'image/jpeg',
}

function makeWrapper(qc: QueryClient) {
  return function Wrapper({ children }: { children: ReactNode }) {
    return <QueryClientProvider client={qc}>{children}</QueryClientProvider>
  }
}

function setupClient(opts: { withMe?: boolean } = { withMe: true }): QueryClient {
  const qc = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  })
  if (opts.withMe) qc.setQueryData(meKeys.current(), ME)
  return qc
}

describe('apps/mobile/src/lib/queries/claims useSubmitClaim', () => {
  beforeEach(() => {
    mockInsertSingle.mockReset()
    mockInsertSelect.mockClear()
    mockInsert.mockClear()
    mockUpdateEq3.mockReset()
    mockUpdateEq2.mockClear()
    mockUpdateEq1.mockClear()
    mockUpdate.mockClear()
    mockFrom.mockClear()
    mockRpc.mockReset()
    mockRunPolicyEngine.mockReset()
    mockFormatViolationsReason.mockReset()
  })

  it('throws "Not signed in" when meKeys.current cache is empty', async () => {
    const qc = setupClient({ withMe: false })
    const { result } = renderHook(() => useSubmitClaim(), { wrapper: makeWrapper(qc) })

    await act(async () => {
      try { await result.current.mutateAsync(VALID_INPUT) } catch { /* expected */ }
    })
    expect(result.current.isError).toBe(true)
    expect((result.current.error as Error).message).toBe('Not signed in')
    expect(mockFrom).not.toHaveBeenCalled()
  })

  it('INSERT path: inserts DRAFT row, runs policy engine, calls submit_claim with PENDING when pass', async () => {
    const qc = setupClient()
    mockInsertSingle.mockResolvedValueOnce({ data: { id: 'new-claim-id' }, error: null })
    mockRunPolicyEngine.mockResolvedValueOnce({ pass: true, violations: [] })
    mockFormatViolationsReason.mockReturnValueOnce(null)
    mockRpc.mockResolvedValueOnce({ data: null, error: null })

    const { result } = renderHook(() => useSubmitClaim(), { wrapper: makeWrapper(qc) })
    let returned: unknown
    await act(async () => {
      returned = await result.current.mutateAsync(VALID_INPUT)
    })

    // Step 1: INSERT
    expect(mockFrom).toHaveBeenCalledWith('expense_claims')
    expect(mockInsert).toHaveBeenCalledWith(expect.objectContaining({
      claimant_id: ME.id,
      category_id: 'cat-1',
      approving_manager_id: 'mgr-1',
      amount: 100,
      expense_date: '2026-05-15',
      status: 'DRAFT',
    }))
    expect(mockInsertSelect).toHaveBeenCalledWith('id')

    // Step 2: policy engine called with correct shape
    expect(mockRunPolicyEngine).toHaveBeenCalledWith(
      expect.anything(),
      expect.objectContaining({
        id: 'new-claim-id',
        claimantId: ME.id,
        departmentId: ME.department_id,
        categoryId: 'cat-1',
        amount: 100,
        expenseDate: '2026-05-15',
      }),
    )

    // Step 3: submit_claim RPC with PENDING + null violations
    expect(mockRpc).toHaveBeenCalledWith('submit_claim', {
      p_claim_id: 'new-claim-id',
      p_status: 'PENDING',
      p_user_id: ME.id,
      p_violations: null,
      p_rejection_reason: undefined,
    })

    expect(returned).toEqual({ claimId: 'new-claim-id', status: 'PENDING' })
  })

  it('INSERT path: REJECTED status when policy engine fails', async () => {
    const qc = setupClient()
    const violations = [{ ruleId: 'r1', message: 'No receipt' }]
    mockInsertSingle.mockResolvedValueOnce({ data: { id: 'cl-2' }, error: null })
    mockRunPolicyEngine.mockResolvedValueOnce({ pass: false, violations })
    mockFormatViolationsReason.mockReturnValueOnce('No receipt')
    mockRpc.mockResolvedValueOnce({ data: null, error: null })

    const { result } = renderHook(() => useSubmitClaim(), { wrapper: makeWrapper(qc) })
    await act(async () => { await result.current.mutateAsync(VALID_INPUT) })

    expect(mockRpc).toHaveBeenCalledWith('submit_claim', {
      p_claim_id: 'cl-2',
      p_status: 'REJECTED',
      p_user_id: ME.id,
      p_violations: violations,
      p_rejection_reason: 'No receipt',
    })
  })

  it('UPDATE path: updates DRAFT row, then continues to RPC', async () => {
    const qc = setupClient()
    mockUpdateEq3.mockResolvedValueOnce({ error: null })
    mockRunPolicyEngine.mockResolvedValueOnce({ pass: true, violations: [] })
    mockFormatViolationsReason.mockReturnValueOnce(null)
    mockRpc.mockResolvedValueOnce({ data: null, error: null })

    const { result } = renderHook(() => useSubmitClaim(), { wrapper: makeWrapper(qc) })
    await act(async () => {
      await result.current.mutateAsync({ ...VALID_INPUT, claimId: 'existing-draft' })
    })

    expect(mockInsert).not.toHaveBeenCalled()
    expect(mockUpdate).toHaveBeenCalled()
    expect(mockUpdateEq1).toHaveBeenCalledWith('id', 'existing-draft')
    expect(mockUpdateEq2).toHaveBeenCalledWith('claimant_id', ME.id)
    expect(mockRpc).toHaveBeenCalledWith('submit_claim', expect.objectContaining({
      p_claim_id: 'existing-draft',
    }))
  })

  it('surfaces error from INSERT step', async () => {
    const qc = setupClient()
    mockInsertSingle.mockResolvedValueOnce({ data: null, error: { message: 'insert failed' } })

    const { result } = renderHook(() => useSubmitClaim(), { wrapper: makeWrapper(qc) })
    await act(async () => {
      try { await result.current.mutateAsync(VALID_INPUT) } catch { /* expected */ }
    })
    expect(result.current.isError).toBe(true)
    expect((result.current.error as { message: string }).message).toBe('insert failed')
    expect(mockRunPolicyEngine).not.toHaveBeenCalled()
    expect(mockRpc).not.toHaveBeenCalled()
  })

  it('surfaces error from submit_claim RPC', async () => {
    const qc = setupClient()
    mockInsertSingle.mockResolvedValueOnce({ data: { id: 'x' }, error: null })
    mockRunPolicyEngine.mockResolvedValueOnce({ pass: true, violations: [] })
    mockFormatViolationsReason.mockReturnValueOnce(null)
    mockRpc.mockResolvedValueOnce({ data: null, error: { message: 'rpc failed' } })

    const { result } = renderHook(() => useSubmitClaim(), { wrapper: makeWrapper(qc) })
    await act(async () => {
      try { await result.current.mutateAsync(VALID_INPUT) } catch { /* expected */ }
    })
    expect((result.current.error as { message: string }).message).toBe('rpc failed')
  })

  it('invalidates claimKeys.all on success', async () => {
    const qc = setupClient()
    const invalidateSpy = jest.spyOn(qc, 'invalidateQueries')
    mockInsertSingle.mockResolvedValueOnce({ data: { id: 'cl-9' }, error: null })
    mockRunPolicyEngine.mockResolvedValueOnce({ pass: true, violations: [] })
    mockFormatViolationsReason.mockReturnValueOnce(null)
    mockRpc.mockResolvedValueOnce({ data: null, error: null })

    const { result } = renderHook(() => useSubmitClaim(), { wrapper: makeWrapper(qc) })
    await act(async () => { await result.current.mutateAsync(VALID_INPUT) })

    expect(invalidateSpy).toHaveBeenCalledWith({ queryKey: ['claims'] })
  })
})
