/**
 * @jest-environment jsdom
 */

process.env.EXPO_PUBLIC_SUPABASE_URL = 'https://test.supabase.co'
process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY = 'test-anon-key'

import { render, waitFor } from '@testing-library/react-native'
import { Text } from 'react-native'
import React from 'react'

// Babel's jest hoister only permits factory-referenced vars whose name starts
// with `mock` (case insensitive).
const mockReplace = jest.fn()
jest.mock('expo-router', () => ({
  useRouter: () => ({ replace: mockReplace }),
}))

const mockHas = jest.fn()
jest.mock('@/lib/auth/usePermissions', () => ({
  usePermissions: () => ({ permissions: [], has: mockHas }),
}))

// Use require() (not dynamic import()) because jest-expo's Babel transform does
// not enable --experimental-vm-modules. require() is hoisted-safe wrt jest.mock().
const gateMod = require('@/lib/auth/PermissionGate') as typeof import('@/lib/auth/PermissionGate')
const { PermissionGate } = gateMod

describe('PermissionGate', () => {
  beforeEach(() => {
    mockReplace.mockClear()
    mockHas.mockReset()
  })

  it('renders children when permission is present', () => {
    mockHas.mockReturnValue(true)
    const { getByText } = render(
      <PermissionGate permission="CLAIM_APPROVE">
        <Text>protected content</Text>
      </PermissionGate>,
    )
    expect(getByText('protected content')).toBeTruthy()
    expect(mockReplace).not.toHaveBeenCalled()
  })

  it('redirects when permission is missing', async () => {
    mockHas.mockReturnValue(false)
    render(
      <PermissionGate permission="CLAIM_APPROVE">
        <Text>protected content</Text>
      </PermissionGate>,
    )
    await waitFor(() => expect(mockReplace).toHaveBeenCalledWith('/(app)/(personal)/my-claims'))
  })
})
