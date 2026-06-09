// apps/mobile/tests/lib/queries/policy-rules.test.tsx
/**
 * @jest-environment jsdom
 */

process.env.EXPO_PUBLIC_SUPABASE_URL = 'https://test.supabase.co'
process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY = 'test-anon-key'

import { renderHook, waitFor } from '@testing-library/react-native'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import type { ReactNode } from 'react'
import React from 'react'

const mockEq = jest.fn()
const mockSelect = jest.fn(() => ({ eq: mockEq }))
const mockFrom = jest.fn(() => ({ select: mockSelect }))

jest.mock('@/lib/supabase', () => ({ supabase: { from: mockFrom } }))

const mod = require('@/lib/queries/policy-rules') as typeof import('@/lib/queries/policy-rules')
const { useActivePolicyRules } = mod

function wrapper({ children }: { children: ReactNode }) {
  const qc = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  })
  return <QueryClientProvider client={qc}>{children}</QueryClientProvider>
}

describe('apps/mobile/src/lib/queries/policy-rules useActivePolicyRules', () => {
  beforeEach(() => {
    mockEq.mockReset()
    mockSelect.mockClear()
    mockFrom.mockClear()
  })

  it('selects active policy rules', async () => {
    mockEq.mockResolvedValueOnce({
      data: [{ id: 'r1', type: 'RECEIPT_REQUIRED', is_active: true }],
      error: null,
    })
    const { result } = renderHook(() => useActivePolicyRules(), { wrapper })
    await waitFor(() => expect(result.current.data).toBeDefined())
    expect(mockFrom).toHaveBeenCalledWith('policy_rules')
    expect(mockSelect).toHaveBeenCalledWith('*')
    expect(mockEq).toHaveBeenCalledWith('is_active', true)
    expect(result.current.data).toEqual([{ id: 'r1', type: 'RECEIPT_REQUIRED', is_active: true }])
  })

  it('returns [] when null', async () => {
    mockEq.mockResolvedValueOnce({ data: null, error: null })
    const { result } = renderHook(() => useActivePolicyRules(), { wrapper })
    await waitFor(() => expect(result.current.isSuccess).toBe(true))
    expect(result.current.data).toEqual([])
  })

  it('throws on error', async () => {
    mockEq.mockResolvedValueOnce({ data: null, error: { message: 'rules boom' } })
    const { result } = renderHook(() => useActivePolicyRules(), { wrapper })
    await waitFor(() => expect(result.current.isError).toBe(true))
    expect((result.current.error as { message: string }).message).toBe('rules boom')
  })
})
