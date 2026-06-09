/**
 * @jest-environment jsdom
 */

process.env.EXPO_PUBLIC_SUPABASE_URL = 'https://test.supabase.co'
process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY = 'test-anon-key'

import { renderHook, waitFor } from '@testing-library/react-native'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import type { ReactNode } from 'react'
import React from 'react'

const mockLimit = jest.fn()
const mockOrder = jest.fn(() => ({ limit: mockLimit }))
const mockSelect = jest.fn(() => ({ order: mockOrder }))
const mockFrom = jest.fn(() => ({ select: mockSelect }))

jest.mock('@/lib/supabase', () => ({ supabase: { from: mockFrom } }))

const { useAuditLog } = require('@/lib/queries/audit-log') as typeof import('@/lib/queries/audit-log')

function wrapper({ children }: { children: ReactNode }) {
  const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  return <QueryClientProvider client={qc}>{children}</QueryClientProvider>
}

describe('useAuditLog', () => {
  beforeEach(() => jest.clearAllMocks())

  it('fetches from audit_log ordered by created_at desc', async () => {
    const rows = [
      { id: 'a1', action: 'claim.approved', actor: { name: 'Alice' }, created_at: '2026-05-20T10:00:00Z' },
    ]
    mockLimit.mockResolvedValueOnce({ data: rows, error: null })

    const { result } = renderHook(() => useAuditLog({ limit: 10 }), { wrapper })
    await waitFor(() => expect(result.current.isSuccess).toBe(true))

    expect(mockFrom).toHaveBeenCalledWith('audit_logs')
    expect(mockOrder).toHaveBeenCalledWith('created_at', { ascending: false })
    expect(mockLimit).toHaveBeenCalledWith(10)
    expect(result.current.data).toEqual(rows)
  })

  it('defaults limit to 20', async () => {
    mockLimit.mockResolvedValueOnce({ data: [], error: null })
    const { result } = renderHook(() => useAuditLog(), { wrapper })
    await waitFor(() => expect(result.current.isSuccess).toBe(true))
    expect(mockLimit).toHaveBeenCalledWith(20)
  })

  it('throws on supabase error', async () => {
    mockLimit.mockResolvedValueOnce({ data: null, error: { message: 'denied' } })
    const { result } = renderHook(() => useAuditLog({ limit: 5 }), { wrapper })
    await waitFor(() => expect(result.current.isError).toBe(true))
  })
})
