// apps/mobile/tests/lib/queries/approvals.read.test.tsx
/**
 * @jest-environment jsdom
 */

process.env.EXPO_PUBLIC_SUPABASE_URL = 'https://test.supabase.co'
process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY = 'test-anon-key'

import { renderHook, waitFor } from '@testing-library/react-native'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import type { ReactNode } from 'react'
import React from 'react'

const mockOrder = jest.fn()
const mockEq2 = jest.fn(() => ({ order: mockOrder }))
const mockEq1 = jest.fn(() => ({ eq: mockEq2 }))
const mockSelect = jest.fn(() => ({ eq: mockEq1 }))
const mockFrom = jest.fn(() => ({ select: mockSelect }))

jest.mock('@/lib/supabase', () => ({ supabase: { from: mockFrom } }))

const mockUseCurrentAppUser = jest.fn()
jest.mock('@/lib/queries/me', () => ({ useCurrentAppUser: () => mockUseCurrentAppUser() }))

const approvalsMod = require('@/lib/queries/approvals') as typeof import('@/lib/queries/approvals')
const { useApprovalsQueue } = approvalsMod
const { CLAIM_DETAIL_SELECT } = require('@/lib/queries/claims') as typeof import('@/lib/queries/claims')

function wrapper({ children }: { children: ReactNode }) {
  const qc = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  })
  return <QueryClientProvider client={qc}>{children}</QueryClientProvider>
}

describe('apps/mobile/src/lib/queries/approvals useApprovalsQueue', () => {
  beforeEach(() => {
    mockOrder.mockReset()
    mockEq2.mockClear()
    mockEq1.mockClear()
    mockSelect.mockClear()
    mockFrom.mockClear()
    mockUseCurrentAppUser.mockReset()
  })

  it('disabled until useCurrentAppUser resolves', async () => {
    mockUseCurrentAppUser.mockReturnValue({ data: undefined })
    const { result } = renderHook(() => useApprovalsQueue(), { wrapper })
    await new Promise((r) => setTimeout(r, 0))
    expect(mockFrom).not.toHaveBeenCalled()
    expect(result.current.data).toBeUndefined()
  })

  it('filters by approving_manager_id + status PENDING, orders by submitted_at asc', async () => {
    mockUseCurrentAppUser.mockReturnValue({ data: { id: 'mgr-1', department_id: 'd', name: 'M' } })
    mockOrder.mockResolvedValueOnce({ data: [{ id: 'cl-1' }, { id: 'cl-2' }], error: null })

    const { result } = renderHook(() => useApprovalsQueue(), { wrapper })
    await waitFor(() => expect(result.current.data).toBeDefined())

    expect(mockFrom).toHaveBeenCalledWith('expense_claims')
    expect(mockSelect).toHaveBeenCalledWith(CLAIM_DETAIL_SELECT)
    expect(mockEq1).toHaveBeenCalledWith('approving_manager_id', 'mgr-1')
    expect(mockEq2).toHaveBeenCalledWith('status', 'PENDING')
    expect(mockOrder).toHaveBeenCalledWith('submitted_at', { ascending: true })
    expect(result.current.data).toHaveLength(2)
  })

  it('returns [] on null', async () => {
    mockUseCurrentAppUser.mockReturnValue({ data: { id: 'mgr', department_id: 'd', name: 'M' } })
    mockOrder.mockResolvedValueOnce({ data: null, error: null })
    const { result } = renderHook(() => useApprovalsQueue(), { wrapper })
    await waitFor(() => expect(result.current.isSuccess).toBe(true))
    expect(result.current.data).toEqual([])
  })

  it('throws on error', async () => {
    mockUseCurrentAppUser.mockReturnValue({ data: { id: 'mgr', department_id: 'd', name: 'M' } })
    mockOrder.mockResolvedValueOnce({ data: null, error: { message: 'q boom' } })
    const { result } = renderHook(() => useApprovalsQueue(), { wrapper })
    await waitFor(() => expect(result.current.isError).toBe(true))
  })
})
