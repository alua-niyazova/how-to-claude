process.env.EXPO_PUBLIC_SUPABASE_URL = 'https://test.supabase.co'
process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY = 'test-anon-key'

import { render, screen } from '@testing-library/react-native'
import React from 'react'

jest.mock('expo-router', () => ({
  useRouter: () => ({ push: jest.fn(), navigate: jest.fn() }),
  useSegments: () => ['(app)', '(admin)', 'dashboard'],
}))

jest.mock('@/components/SideMenuContext', () => ({
  useSideMenu: () => ({ open: jest.fn(), close: jest.fn(), isOpen: false }),
}))

jest.mock('@/lib/auth/AuthContext', () => ({
  useAuth: () => ({
    session: { user: { email: 'admin@example.com' } },
    permissions: ['USER_MANAGE'],
    signOut: jest.fn(),
  }),
}))

jest.mock('@/lib/queries/me', () => ({
  useCurrentAppUser: () => ({
    data: { id: 'adm1', department_id: 'd1', name: 'Admin User' },
  }),
}))

jest.mock('@expense/shared/formatters', () => ({
  formatHKD: (v: number) =>
    `HK$${v.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`,
}))

jest.mock('@/lib/queries/stats', () => ({
  useAdminStats: () => ({
    data: {
      activeUsers: 12,
      activeClaims: 1,
      monthlySpend: 25000,
      policyViolations: 0,
    },
    isLoading: false,
  }),
}))

jest.mock('@/lib/queries/admin', () => ({
  useAllUsers: () => ({
    data: [
      { id: 'u1', name: 'Admin', is_active: true },
      { id: 'u2', name: 'Inactive', is_active: false },
    ],
  }),
}))

jest.mock('@/lib/queries/audit-log', () => ({
  useAuditLog: () => ({
    data: [
      {
        id: 'a1',
        action: 'USER_IMPORTED',
        entity_type: 'User',
        actor: { name: 'Admin User' },
        created_at: '2026-05-26T17:40:00Z',
      },
    ],
    isLoading: false,
  }),
}))

jest.mock('expo-linear-gradient', () => {
  const { createElement } = require('react')
  return {
    LinearGradient: ({ children, ...props }: { children: unknown }) =>
      createElement('View', props, children),
  }
})

const Dashboard =
  require('@/app/(app)/(admin)/dashboard').default as React.ComponentType

describe('Admin Dashboard', () => {
  it('renders the KPI strip with stats', () => {
    render(<Dashboard />)
    expect(screen.getByText('Dashboard')).toBeOnTheScreen()
    expect(screen.getAllByText('12').length).toBeGreaterThanOrEqual(1)
    expect(screen.getByText('All roles')).toBeOnTheScreen()
    expect(screen.getByText('Awaiting review')).toBeOnTheScreen()
  })

  it('renders system health section', () => {
    render(<Dashboard />)
    expect(screen.getByText('System health')).toBeOnTheScreen()
    expect(screen.getByText('Policy violations')).toBeOnTheScreen()
    expect(screen.getByText('Duplicate receipts')).toBeOnTheScreen()
  })

  it('renders users by role section', () => {
    render(<Dashboard />)
    expect(screen.getByText('Users by role')).toBeOnTheScreen()
    expect(screen.getByText('Claim Submitter')).toBeOnTheScreen()
  })

  it('renders audit log with events', () => {
    render(<Dashboard />)
    expect(screen.getByText('Audit log')).toBeOnTheScreen()
    expect(screen.getByText('USER_IMPORTED')).toBeOnTheScreen()
  })
})
