/**
 * @jest-environment jsdom
 */

process.env.EXPO_PUBLIC_SUPABASE_URL = 'https://test.supabase.co'
process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY = 'test-anon-key'

import { renderHook, act, waitFor } from '@testing-library/react-native'
import type { User, Session } from '@supabase/supabase-js'
import type { ReactNode } from 'react'
import React from 'react'

const mockUser: User = {
  id: 'user-1',
  aud: 'authenticated',
  email: 'user@example.com',
  app_metadata: { permissions: ['CLAIM_APPROVE', 'FINANCE_EXPORT'] },
  user_metadata: {},
  created_at: '2026-01-01T00:00:00.000Z',
} as unknown as User

const mockSession: Session = {
  access_token: 'access-token',
  refresh_token: 'refresh-token',
  token_type: 'bearer',
  expires_in: 3600,
  expires_at: 9999999999,
  user: mockUser,
} as unknown as Session

let stateChangeCallback: ((event: string, session: Session | null) => void) | null = null

const mockSupabase = {
  auth: {
    getSession: jest.fn(async () => ({ data: { session: null }, error: null })),
    signInWithPassword: jest.fn(),
    signOut: jest.fn(async () => ({ error: null })),
    updateUser: jest.fn(async () => ({ data: { user: mockUser }, error: null })),
    refreshSession: jest.fn(async () => ({
      data: { session: mockSession, user: mockUser },
      error: null,
    })),
    onAuthStateChange: jest.fn((cb: (event: string, session: Session | null) => void) => {
      stateChangeCallback = cb
      return { data: { subscription: { unsubscribe: jest.fn() } } }
    }),
  },
}

jest.mock('@/lib/supabase', () => ({ supabase: mockSupabase, SecureStoreAdapter: {} }))

// Use require() (not dynamic import()) because jest-expo's Babel transform does
// not enable --experimental-vm-modules. require() is hoisted-safe wrt jest.mock().
const authMod = require('@/lib/auth/AuthContext') as typeof import('@/lib/auth/AuthContext')
const { AuthProvider } = authMod
const permsMod = require('@/lib/auth/usePermissions') as typeof import('@/lib/auth/usePermissions')
const { usePermissions } = permsMod

function wrapper({ children }: { children: ReactNode }) {
  return <AuthProvider>{children}</AuthProvider>
}

describe('apps/mobile/src/lib/auth/usePermissions', () => {
  beforeEach(() => {
    stateChangeCallback = null
    jest.clearAllMocks()
    mockSupabase.auth.getSession.mockResolvedValue({ data: { session: null }, error: null })
    mockSupabase.auth.onAuthStateChange.mockImplementation(
      (cb: (event: string, session: Session | null) => void) => {
        stateChangeCallback = cb
        return { data: { subscription: { unsubscribe: jest.fn() } } }
      },
    )
  })

  it('has() returns true for granted perms and false for missing perms', async () => {
    const { result } = renderHook(() => usePermissions(), { wrapper })

    // Push a signed-in session with CLAIM_APPROVE + FINANCE_EXPORT.
    act(() => {
      stateChangeCallback?.('SIGNED_IN', mockSession)
    })

    await waitFor(() => expect(result.current.permissions.length).toBeGreaterThan(0))

    expect(result.current.permissions).toEqual(
      expect.arrayContaining(['CLAIM_APPROVE', 'FINANCE_EXPORT']),
    )
    expect(result.current.has('CLAIM_APPROVE')).toBe(true)
    expect(result.current.has('FINANCE_EXPORT')).toBe(true)
    expect(result.current.has('USER_MANAGE')).toBe(false)
  })

  it('with no session, permissions is empty and has() returns false', async () => {
    const { result } = renderHook(() => usePermissions(), { wrapper })

    // Wait for initial getSession() to resolve (null session).
    await waitFor(() => expect(mockSupabase.auth.getSession).toHaveBeenCalled())

    expect(result.current.permissions).toEqual([])
    expect(result.current.has('CLAIM_APPROVE')).toBe(false)
  })
})
