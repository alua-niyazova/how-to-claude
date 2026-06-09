// apps/mobile/tests/lib/queries/me.test.tsx
/**
 * @jest-environment jsdom
 */

process.env.EXPO_PUBLIC_SUPABASE_URL = 'https://test.supabase.co'
process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY = 'test-anon-key'

import { renderHook, waitFor } from '@testing-library/react-native'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import type { ReactNode } from 'react'
import React from 'react'

const mockSingle = jest.fn()
const mockEq = jest.fn(() => ({ single: mockSingle }))
const mockSelect = jest.fn(() => ({ eq: mockEq }))
const mockFrom = jest.fn(() => ({ select: mockSelect }))

jest.mock('@/lib/supabase', () => ({
  supabase: { from: mockFrom },
}))

const mockUseAuth = jest.fn()
jest.mock('@/lib/auth/AuthContext', () => ({ useAuth: () => mockUseAuth() }))

const meMod = require('@/lib/queries/me') as typeof import('@/lib/queries/me')
const { useCurrentAppUser } = meMod

function wrapper({ children }: { children: ReactNode }) {
  const qc = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  })
  return <QueryClientProvider client={qc}>{children}</QueryClientProvider>
}

describe('apps/mobile/src/lib/queries/me useCurrentAppUser', () => {
  beforeEach(() => {
    mockSingle.mockReset()
    mockEq.mockClear()
    mockSelect.mockClear()
    mockFrom.mockClear()
    mockUseAuth.mockReset()
  })

  it('disabled when no session', async () => {
    mockUseAuth.mockReturnValue({ session: null })
    const { result } = renderHook(() => useCurrentAppUser(), { wrapper })
    // Allow microtasks to flush.
    await new Promise((r) => setTimeout(r, 0))
    expect(mockFrom).not.toHaveBeenCalled()
    expect(result.current.data).toBeUndefined()
  })

  it('resolves the users row by supabase_auth_id', async () => {
    mockUseAuth.mockReturnValue({ session: { user: { id: 'auth-uuid-1' } } })
    mockSingle.mockResolvedValueOnce({
      data: { id: 'app-uuid-1', department_id: 'dept-1', name: 'Alice', email: 'alice@co.com', department: { name: 'Engineering' } },
      error: null,
    })

    const { result } = renderHook(() => useCurrentAppUser(), { wrapper })

    await waitFor(() => expect(result.current.data).toBeDefined())

    expect(mockFrom).toHaveBeenCalledWith('users')
    expect(mockEq).toHaveBeenCalledWith('supabase_auth_id', 'auth-uuid-1')
    expect(result.current.data).toEqual({
      id: 'app-uuid-1',
      department_id: 'dept-1',
      name: 'Alice',
      email: 'alice@co.com',
      department_name: 'Engineering',
    })
  })

  it('throws on supabase error', async () => {
    mockUseAuth.mockReturnValue({ session: { user: { id: 'auth-uuid-2' } } })
    mockSingle.mockResolvedValueOnce({ data: null, error: { message: 'boom' } })

    const { result } = renderHook(() => useCurrentAppUser(), { wrapper })

    await waitFor(() => expect(result.current.isError).toBe(true))
    expect((result.current.error as { message: string }).message).toBe('boom')
  })

  it('errors when supabase returns null data without error', async () => {
    mockUseAuth.mockReturnValue({ session: { user: { id: 'auth-uuid-3' } } })
    mockSingle.mockResolvedValueOnce({ data: null, error: null })

    const { result } = renderHook(() => useCurrentAppUser(), { wrapper })

    await waitFor(() => expect(result.current.isError).toBe(true))
  })
})
