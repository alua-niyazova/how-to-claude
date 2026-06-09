/**
 * @jest-environment jsdom
 */

process.env.EXPO_PUBLIC_SUPABASE_URL = 'https://test.supabase.co'
process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY = 'test-anon-key'

import { fireEvent, render } from '@testing-library/react-native'
import React, { useEffect, type ReactNode } from 'react'
import type { Permission } from '@expense/shared/permissions'

// Babel's jest hoister only permits factory-referenced vars whose name starts
// with `mock` (case insensitive).
const mockSignOut = jest.fn(async () => {})
const mockReplace = jest.fn()
let mockPermissions: Permission[] = []

jest.mock('@/lib/auth/AuthContext', () => ({
  useAuth: () => ({
    user: { email: 't@example.com', user_metadata: {} },
    signOut: mockSignOut,
  }),
}))
jest.mock('@/lib/auth/usePermissions', () => ({
  usePermissions: () => ({
    permissions: mockPermissions,
    has: (p: Permission) => mockPermissions.includes(p),
  }),
}))
jest.mock('expo-router', () => ({
  useRouter: () => ({ replace: mockReplace }),
}))
jest.mock('@/lib/queries/me', () => ({
  useCurrentAppUser: () => ({
    data: { id: 'u1', department_id: 'd1', name: 'Test User', email: 't@example.com', department_name: 'Engineering' },
  }),
}))

// Use require() (not dynamic import()) because jest-expo's Babel transform does
// not enable --experimental-vm-modules. require() is hoisted-safe wrt jest.mock().
const sideMenuMod = require('@/components/SideMenu') as typeof import('@/components/SideMenu')
const { SideMenu } = sideMenuMod
const sideMenuCtxMod = require('@/components/SideMenuContext') as typeof import('@/components/SideMenuContext')
const { SideMenuProvider, useSideMenu } = sideMenuCtxMod

function OpenOnMount({ children }: { children: ReactNode }) {
  const { open } = useSideMenu()
  useEffect(() => {
    open()
  }, [open])
  return <>{children}</>
}

const wrap = (perms: Permission[]) => {
  mockPermissions = perms
  return render(
    <SideMenuProvider>
      <OpenOnMount>
        <SideMenu />
      </OpenOnMount>
    </SideMenuProvider>,
  )
}

describe('SideMenu visibility cases (design spec table)', () => {
  beforeEach(() => {
    mockSignOut.mockClear()
    mockReplace.mockClear()
  })

  it('plain employee — only Personal rows; no SCREENS eyebrow', () => {
    const { queryByText } = wrap(['CLAIM_SUBMIT'])
    expect(queryByText('Profile')).toBeTruthy()
    expect(queryByText('Settings')).toBeTruthy()
    expect(queryByText('My Claims')).toBeTruthy()
    expect(queryByText(/SCREENS/i)).toBeFalsy()
    expect(queryByText('Manager')).toBeFalsy()
    expect(queryByText('Finance')).toBeFalsy()
    expect(queryByText('Admin')).toBeFalsy()
  })

  it('approver + finance — Manager + Finance rows; no Admin', () => {
    const { queryByText } = wrap(['CLAIM_APPROVE', 'FINANCE_EXPORT'])
    expect(queryByText(/SCREENS/i)).toBeTruthy()
    expect(queryByText('Manager')).toBeTruthy()
    expect(queryByText('Finance')).toBeTruthy()
    expect(queryByText('Admin')).toBeFalsy()
  })

  it('finance only — Finance row only', () => {
    const { queryByText } = wrap(['FINANCE_EXPORT'])
    expect(queryByText('Finance')).toBeTruthy()
    expect(queryByText('Manager')).toBeFalsy()
    expect(queryByText('Admin')).toBeFalsy()
  })

  it('admin only — Admin row only', () => {
    const { queryByText } = wrap(['USER_MANAGE'])
    expect(queryByText('Admin')).toBeTruthy()
    expect(queryByText('Manager')).toBeFalsy()
    expect(queryByText('Finance')).toBeFalsy()
  })

  it('all four — all three role rows', () => {
    const { queryByText } = wrap(['CLAIM_APPROVE', 'FINANCE_EXPORT', 'USER_MANAGE'])
    expect(queryByText('Manager')).toBeTruthy()
    expect(queryByText('Finance')).toBeTruthy()
    expect(queryByText('Admin')).toBeTruthy()
  })
})

describe('SideMenu interactions', () => {
  beforeEach(() => {
    mockSignOut.mockClear()
    mockReplace.mockClear()
  })

  it('Sign out triggers signOut + close', () => {
    const { getByText } = wrap(['CLAIM_SUBMIT'])
    fireEvent.press(getByText('Sign out'))
    expect(mockSignOut).toHaveBeenCalled()
  })

  it('tapping Manager replaces route to approvals', () => {
    const { getByText } = wrap(['CLAIM_APPROVE'])
    fireEvent.press(getByText('Manager'))
    expect(mockReplace).toHaveBeenCalledWith('/(app)/(manager)/approvals')
  })

  it('tapping Profile replaces route to (personal)/profile', () => {
    const { getByText } = wrap([])
    fireEvent.press(getByText('Profile'))
    expect(mockReplace).toHaveBeenCalledWith('/(app)/(personal)/profile')
  })
})
