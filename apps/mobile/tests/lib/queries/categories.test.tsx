// apps/mobile/tests/lib/queries/categories.test.tsx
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
const mockEq = jest.fn(() => ({ order: mockOrder }))
const mockSelect = jest.fn(() => ({ eq: mockEq }))
const mockFrom = jest.fn(() => ({ select: mockSelect }))

jest.mock('@/lib/supabase', () => ({ supabase: { from: mockFrom } }))

const mod = require('@/lib/queries/categories') as typeof import('@/lib/queries/categories')
const { useActiveCategories } = mod

function wrapper({ children }: { children: ReactNode }) {
  const qc = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  })
  return <QueryClientProvider client={qc}>{children}</QueryClientProvider>
}

describe('apps/mobile/src/lib/queries/categories useActiveCategories', () => {
  beforeEach(() => {
    mockOrder.mockReset()
    mockEq.mockClear()
    mockSelect.mockClear()
    mockFrom.mockClear()
  })

  it('selects active categories ordered by name', async () => {
    mockOrder.mockResolvedValueOnce({
      data: [{ id: 'c1', name: 'Travel', is_active: true }],
      error: null,
    })

    const { result } = renderHook(() => useActiveCategories(), { wrapper })

    await waitFor(() => expect(result.current.data).toBeDefined())

    expect(mockFrom).toHaveBeenCalledWith('categories')
    expect(mockSelect).toHaveBeenCalledWith('*')
    expect(mockEq).toHaveBeenCalledWith('is_active', true)
    expect(mockOrder).toHaveBeenCalledWith('name')
    expect(result.current.data).toEqual([{ id: 'c1', name: 'Travel', is_active: true }])
  })

  it('returns [] when supabase returns null data', async () => {
    mockOrder.mockResolvedValueOnce({ data: null, error: null })
    const { result } = renderHook(() => useActiveCategories(), { wrapper })
    await waitFor(() => expect(result.current.isSuccess).toBe(true))
    expect(result.current.data).toEqual([])
  })

  it('throws on supabase error', async () => {
    mockOrder.mockResolvedValueOnce({ data: null, error: { message: 'boom' } })
    const { result } = renderHook(() => useActiveCategories(), { wrapper })
    await waitFor(() => expect(result.current.isError).toBe(true))
    expect((result.current.error as { message: string }).message).toBe('boom')
  })
})
