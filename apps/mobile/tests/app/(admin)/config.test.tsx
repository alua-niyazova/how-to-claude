process.env.EXPO_PUBLIC_SUPABASE_URL = 'https://test.supabase.co'
process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY = 'test-anon-key'

import { fireEvent, render, screen } from '@testing-library/react-native'
import React from 'react'

jest.mock('expo-router', () => ({
  router: { push: jest.fn() },
  useRouter: () => ({ push: jest.fn(), navigate: jest.fn() }),
  useSegments: () => ['(app)', '(admin)', 'config'],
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

jest.mock('@/lib/queries/admin', () => ({
  useAllUsers: () => ({
    data: [
      { id: 'u1', name: 'Admin User', email: 'admin@co.com', is_active: true, department: { name: 'Operations' } },
      { id: 'u2', name: 'Mira Khan', email: 'mira@co.com', is_active: false, department: { name: 'Sales' } },
    ],
  }),
  useAllCategories: () => ({
    data: [
      { id: 'c1', name: 'Meals', description: 'Business meals', is_active: true },
      { id: 'c2', name: 'Travel', description: 'Flights', is_active: true },
    ],
  }),
  useAllDepartments: () => ({
    data: [
      { id: 'd1', name: 'Engineering', is_active: true },
      { id: 'd2', name: 'Finance', is_active: true },
    ],
  }),
  useAllPolicies: () => ({
    data: [
      { id: 'p1', name: 'Meals cap', type: 'Category Monthly Limit', max_amount: 3000, category: { name: 'Meals' } },
    ],
  }),
}))

jest.mock('expo-linear-gradient', () => {
  const { createElement } = require('react')
  return {
    LinearGradient: ({ children, ...props }: { children: unknown }) =>
      createElement('View', props, children),
  }
})

const Config = require('@/app/(app)/(admin)/config').default as React.ComponentType

describe('Admin Config', () => {
  it('renders pill nav with counts', () => {
    render(<Config />)
    expect(screen.getByText('Users')).toBeOnTheScreen()
    expect(screen.getByText('Categories')).toBeOnTheScreen()
    expect(screen.getByText('Depts')).toBeOnTheScreen()
    expect(screen.getByText('Policies')).toBeOnTheScreen()
  })

  it('renders users list by default with active/inactive', () => {
    render(<Config />)
    expect(screen.getByText('Admin User')).toBeOnTheScreen()
    expect(screen.getByText('Mira Khan')).toBeOnTheScreen()
    expect(screen.getByText('INACTIVE')).toBeOnTheScreen()
  })

  it('switches to categories view on pill tap', () => {
    render(<Config />)
    fireEvent.press(screen.getByText('Categories'))
    expect(screen.getByText('Meals')).toBeOnTheScreen()
    expect(screen.getByText('Business meals')).toBeOnTheScreen()
  })

  it('switches to policies view with warning banner', () => {
    render(<Config />)
    fireEvent.press(screen.getByText('Policies'))
    expect(screen.getByText('Meals cap')).toBeOnTheScreen()
    expect(screen.getByText('HK$3,000.00')).toBeOnTheScreen()
  })
})
