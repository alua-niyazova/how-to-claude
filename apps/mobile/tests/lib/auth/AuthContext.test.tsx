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
  app_metadata: { permissions: ['CLAIM_SUBMIT', 'CLAIM_APPROVE'] },
  user_metadata: {},
  created_at: '2026-01-01T00:00:00.000Z',
} as unknown as User

const mockUserNeedsPassword: User = {
  id: 'user-2',
  aud: 'authenticated',
  email: 'newhire@example.com',
  app_metadata: { permissions: ['CLAIM_SUBMIT'], requiresPasswordChange: true },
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
const { AuthProvider, useAuth } = authMod

function wrapper({ children }: { children: ReactNode }) {
  return <AuthProvider>{children}</AuthProvider>
}

describe('apps/mobile/src/lib/auth/AuthContext', () => {
  beforeEach(() => {
    stateChangeCallback = null
    jest.clearAllMocks()
    mockSupabase.auth.getSession.mockResolvedValue({ data: { session: null }, error: null })
    mockSupabase.auth.signOut.mockResolvedValue({ error: null })
    mockSupabase.auth.updateUser.mockResolvedValue({ data: { user: mockUser }, error: null })
    mockSupabase.auth.refreshSession.mockResolvedValue({
      data: { session: mockSession, user: mockUser },
      error: null,
    })
    mockSupabase.auth.onAuthStateChange.mockImplementation(
      (cb: (event: string, session: Session | null) => void) => {
        stateChangeCallback = cb
        return { data: { subscription: { unsubscribe: jest.fn() } } }
      },
    )
  })

  it('useAuth outside AuthProvider throws a clear error', () => {
    // Suppress React's error logging for this expected throw.
    const spy = jest.spyOn(console, 'error').mockImplementation(() => {})
    expect(() => renderHook(() => useAuth())).toThrow('useAuth must be used within AuthProvider')
    spy.mockRestore()
  })

  it('initial state is loading=true then settles with null session', async () => {
    const { result } = renderHook(() => useAuth(), { wrapper })
    expect(result.current.loading).toBe(true)
    await waitFor(() => expect(result.current.loading).toBe(false))
    expect(result.current.session).toBeNull()
    expect(result.current.user).toBeNull()
    expect(result.current.permissions).toEqual([])
    expect(result.current.requiresPasswordChange).toBe(false)
  })

  it('signIn returns { requiresPasswordChange: true } when flag is set on user', async () => {
    mockSupabase.auth.signInWithPassword.mockResolvedValueOnce({
      data: { user: mockUserNeedsPassword, session: { ...mockSession, user: mockUserNeedsPassword } },
      error: null,
    })

    const { result } = renderHook(() => useAuth(), { wrapper })
    await waitFor(() => expect(result.current.loading).toBe(false))

    let signInResult: { error: string } | { requiresPasswordChange: boolean } | undefined
    await act(async () => {
      signInResult = await result.current.signIn('newhire@example.com', 'temp-password')
    })

    expect(mockSupabase.auth.signInWithPassword).toHaveBeenCalledWith({
      email: 'newhire@example.com',
      password: 'temp-password',
    })
    expect(signInResult).toEqual({ requiresPasswordChange: true })
  })

  it('signIn returns { error } on auth error and does not throw', async () => {
    mockSupabase.auth.signInWithPassword.mockResolvedValueOnce({
      data: { user: null, session: null },
      error: { message: 'Invalid login credentials' },
    })

    const { result } = renderHook(() => useAuth(), { wrapper })
    await waitFor(() => expect(result.current.loading).toBe(false))

    let signInResult: { error: string } | { requiresPasswordChange: boolean } | undefined
    await act(async () => {
      signInResult = await result.current.signIn('a@b.com', 'wrong')
    })

    expect(signInResult).toEqual({ error: 'Invalid login credentials' })
  })

  it('onAuthStateChange callback updates user, session, permissions, requiresPasswordChange', async () => {
    const { result } = renderHook(() => useAuth(), { wrapper })
    await waitFor(() => expect(result.current.loading).toBe(false))
    expect(result.current.user).toBeNull()
    expect(result.current.permissions).toEqual([])

    // Simulate Supabase emitting a SIGNED_IN event with the user that
    // requires a password change.
    act(() => {
      stateChangeCallback?.('SIGNED_IN', {
        ...mockSession,
        user: mockUserNeedsPassword,
      } as Session)
    })

    await waitFor(() => expect(result.current.user?.id).toBe('user-2'))
    expect(result.current.session).not.toBeNull()
    expect(result.current.permissions).toEqual(['CLAIM_SUBMIT'])
    expect(result.current.requiresPasswordChange).toBe(true)

    // Now emit a SIGNED_OUT event with null session — state clears.
    act(() => {
      stateChangeCallback?.('SIGNED_OUT', null)
    })

    await waitFor(() => expect(result.current.user).toBeNull())
    expect(result.current.session).toBeNull()
    expect(result.current.permissions).toEqual([])
    expect(result.current.requiresPasswordChange).toBe(false)
  })

  it('signOut calls supabase.auth.signOut', async () => {
    const { result } = renderHook(() => useAuth(), { wrapper })
    await waitFor(() => expect(result.current.loading).toBe(false))

    await act(async () => {
      await result.current.signOut()
    })

    expect(mockSupabase.auth.signOut).toHaveBeenCalledTimes(1)
  })

  it('setNewPassword calls updateUser then refreshSession on success', async () => {
    mockSupabase.auth.updateUser.mockResolvedValueOnce({
      data: { user: mockUser },
      error: null,
    })

    const { result } = renderHook(() => useAuth(), { wrapper })
    await waitFor(() => expect(result.current.loading).toBe(false))

    let res: { error?: string } | undefined
    await act(async () => {
      res = await result.current.setNewPassword('NewPass123!')
    })

    expect(mockSupabase.auth.updateUser).toHaveBeenCalledWith({ password: 'NewPass123!' })
    expect(mockSupabase.auth.refreshSession).toHaveBeenCalledTimes(1)
    expect(res).toEqual({})
  })

  it('setNewPassword returns { error } and does not call refreshSession on updateUser error', async () => {
    mockSupabase.auth.updateUser.mockResolvedValueOnce({
      data: { user: null },
      error: { message: 'Password too short' },
    } as unknown as { data: { user: User }; error: null })

    const { result } = renderHook(() => useAuth(), { wrapper })
    await waitFor(() => expect(result.current.loading).toBe(false))

    let res: { error?: string } | undefined
    await act(async () => {
      res = await result.current.setNewPassword('x')
    })

    expect(mockSupabase.auth.updateUser).toHaveBeenCalledWith({ password: 'x' })
    expect(res).toEqual({ error: 'Password too short' })
    expect(mockSupabase.auth.refreshSession).not.toHaveBeenCalled()
  })
})
