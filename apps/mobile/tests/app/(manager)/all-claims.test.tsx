process.env.EXPO_PUBLIC_SUPABASE_URL = 'https://test.supabase.co'
process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY = 'test-anon-key'

import { render, screen } from '@testing-library/react-native'
import React from 'react'

const mockClaims = [
  { id: 'c1', status: 'PENDING', amount: 200, description: 'Lunch', created_at: '2026-05-01', categories: { name: 'Meals' }, claimant: { name: 'Alice' } },
  { id: 'c2', status: 'APPROVED', amount: 500, description: 'Flight', created_at: '2026-04-20', categories: { name: 'Travel' }, claimant: { name: 'Bob' } },
  { id: 'c3', status: 'REJECTED', amount: 150, description: 'Coffee', created_at: '2026-05-10', categories: { name: 'Meals' }, claimant: { name: 'Alice' } },
]

jest.mock('expo-router', () => ({
  useRouter: () => ({ push: jest.fn(), navigate: jest.fn() }),
  useSegments: () => ['(app)', '(manager)', 'all-claims'],
}))

jest.mock('@/components/SideMenuContext', () => ({
  useSideMenu: () => ({ open: jest.fn(), close: jest.fn(), isOpen: false }),
}))

jest.mock('@/lib/auth/AuthContext', () => ({
  useAuth: () => ({
    session: { user: { email: 'mgr@example.com' } },
    permissions: ['CLAIM_APPROVE'],
    signOut: jest.fn(),
  }),
}))

jest.mock('@/lib/queries/me', () => ({
  useCurrentAppUser: () => ({
    data: { id: 'mgr1', department_id: 'd1', name: 'Manager User' },
  }),
}))

jest.mock('@/lib/queries/approvals', () => ({
  useTeamClaims: () => ({ data: mockClaims, isLoading: false }),
}))

jest.mock('expo-linear-gradient', () => {
  const { createElement } = require('react')
  return {
    LinearGradient: ({ children, ...props }: { children: unknown }) =>
      createElement('View', props, children),
  }
})

const AllClaimsScreen =
  require('@/app/(app)/(manager)/all-claims').default as React.ComponentType

describe('AllClaimsScreen', () => {
  it('renders banner and KPI strip', () => {
    render(<AllClaimsScreen />)
    expect(screen.getByText('All Claims')).toBeOnTheScreen()
    expect(screen.getByText('3')).toBeOnTheScreen()
  })

  it('renders filter chips and claim data', () => {
    render(<AllClaimsScreen />)
    expect(screen.getAllByText('Pending').length).toBeGreaterThanOrEqual(1)
    expect(screen.getAllByText('Approved').length).toBeGreaterThanOrEqual(1)
    expect(screen.getAllByText('Rejected').length).toBeGreaterThanOrEqual(1)
  })

  it('renders claim cards with claimant names', () => {
    render(<AllClaimsScreen />)
    expect(screen.getByText('HK$200.00')).toBeOnTheScreen()
    expect(screen.getByText('HK$500.00')).toBeOnTheScreen()
    expect(screen.getAllByText('Alice').length).toBeGreaterThanOrEqual(1)
  })
})
