process.env.EXPO_PUBLIC_SUPABASE_URL = 'https://test.supabase.co'
process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY = 'test-anon-key'

import { fireEvent, render, screen } from '@testing-library/react-native'
import { Linking } from 'react-native'
import React from 'react'

const mockOpen = jest.fn()
const mockPermissions = ['CLAIM_SUBMIT', 'CLAIM_APPROVE']

jest.mock('expo-router', () => ({
  useRouter: () => ({ push: jest.fn() }),
}))

jest.mock('@/components/SideMenuContext', () => ({
  useSideMenu: () => ({ open: mockOpen, close: jest.fn(), isOpen: false }),
}))

jest.mock('@/lib/auth/AuthContext', () => ({
  useAuth: () => ({
    session: { user: { email: 'test@example.com' } },
    permissions: mockPermissions,
    signOut: jest.fn(),
  }),
}))

jest.mock('@/lib/queries/me', () => ({
  useCurrentAppUser: () => ({
    data: { id: 'u1', department_id: 'd1', name: 'Test User' },
  }),
}))

jest.mock('@/lib/queries/stats', () => ({
  useMyMonthStats: () => ({
    data: {
      submittedTotal: 3500,
      submittedCount: 4,
      rejectedCount: 1,
      monthlyCap: 8000,
      pctOfCap: 0.4375,
    },
  }),
}))

jest.mock('expo-linear-gradient', () => {
  const { createElement } = require('react')
  return {
    LinearGradient: ({ children, ...props }: { children: unknown }) =>
      createElement('View', props, children),
  }
})

const ProfileScreen =
  require('@/app/(app)/(personal)/profile').default as React.ComponentType

describe('ProfileScreen', () => {
  it('renders user name and email on identity card', () => {
    render(<ProfileScreen />)
    expect(screen.getByText('Test User')).toBeOnTheScreen()
    expect(screen.getByText('test@example.com')).toBeOnTheScreen()
  })

  it('renders YOUR ROLES section with active pills', () => {
    render(<ProfileScreen />)
    expect(screen.getByText('YOUR ROLES')).toBeOnTheScreen()
    // CLAIM_SUBMIT => Submitter active, CLAIM_APPROVE => Approver active
    expect(screen.getByText('Submitter')).toBeOnTheScreen()
    expect(screen.getByText('Approver')).toBeOnTheScreen()
  })

  it('renders THIS MONTH stats section', () => {
    render(<ProfileScreen />)
    expect(screen.getByText('THIS MONTH')).toBeOnTheScreen()
    expect(screen.getByText('4')).toBeOnTheScreen() // submittedCount
  })

  it('ABOUT row opens URL when pressed', () => {
    const spy = jest.spyOn(Linking, 'openURL').mockResolvedValue(undefined as never)
    render(<ProfileScreen />)
    fireEvent.press(screen.getByText('Help & support'))
    expect(spy).toHaveBeenCalledWith('https://example.com/support')
    spy.mockRestore()
  })
})
