process.env.EXPO_PUBLIC_SUPABASE_URL = 'https://test.supabase.co'
process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY = 'test-anon-key'

import { fireEvent, render, screen } from '@testing-library/react-native'
import React from 'react'

const mockPush = jest.fn()

jest.mock('expo-router', () => ({
  useRouter: () => ({ push: mockPush, navigate: jest.fn() }),
  useSegments: () => ['(app)', '(finance)', 'all-claims'],
}))

jest.mock('@/components/SideMenuContext', () => ({
  useSideMenu: () => ({ open: jest.fn(), close: jest.fn(), isOpen: false }),
}))

jest.mock('@/lib/auth/AuthContext', () => ({
  useAuth: () => ({
    session: { user: { email: 'finance@example.com' } },
    permissions: ['FINANCE_EXPORT'],
    signOut: jest.fn(),
  }),
}))

jest.mock('@/lib/queries/me', () => ({
  useCurrentAppUser: () => ({
    data: { id: 'fin1', department_id: 'd1', name: 'Finance User' },
  }),
}))

jest.mock('@/lib/queries/claims', () => ({
  useFinanceFeed: () => ({
    data: [
      {
        id: 'c1',
        status: 'APPROVED',
        amount: 500,
        description: 'Team lunch',
        created_at: '2026-05-01T00:00:00Z',
        approved_at: '2026-05-02T00:00:00Z',
        categories: { name: 'Meals' },
        claimant: { name: 'Alice', department_id: 'd1' },
        category_id: 'cat-meals',
        receipt_url: null,
        rejection_reason: null,
      },
      {
        id: 'c2',
        status: 'APPROVED',
        amount: 1200,
        description: 'Flight',
        created_at: '2026-05-10T00:00:00Z',
        approved_at: '2026-05-11T00:00:00Z',
        categories: { name: 'Travel' },
        claimant: { name: 'Bob', department_id: 'd1' },
        category_id: 'cat-travel',
        receipt_url: null,
        rejection_reason: null,
      },
    ],
    isLoading: false,
  }),
}))

jest.mock('@/lib/queries/categories', () => ({
  useActiveCategories: () => ({
    data: [
      { id: 'cat-meals', name: 'Meals', is_active: true },
      { id: 'cat-travel', name: 'Travel', is_active: true },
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

jest.mock('@expense/shared/formatters', () => ({
  formatHKD: (v: number) =>
    `HK$${v.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`,
}))

const AllClaims =
  require('@/app/(app)/(finance)/all-claims').default as React.ComponentType

describe('Finance All Claims', () => {
  beforeEach(() => jest.clearAllMocks())

  it('renders BrandBanner, KPI strip, and category chips', () => {
    render(<AllClaims />)
    expect(screen.getByText('All Claims')).toBeOnTheScreen()
    expect(screen.getByText('All')).toBeOnTheScreen()
    expect(screen.getAllByText('Meals').length).toBeGreaterThanOrEqual(1)
    expect(screen.getAllByText('Travel').length).toBeGreaterThanOrEqual(1)
  })

  it('renders claim cards with claimant names', () => {
    render(<AllClaims />)
    expect(screen.getByText('Alice')).toBeOnTheScreen()
    expect(screen.getByText('Bob')).toBeOnTheScreen()
  })

  it('filters by category when a chip is pressed', () => {
    render(<AllClaims />)
    const mealChips = screen.getAllByText('Meals')
    fireEvent.press(mealChips[0])
    expect(screen.getByText('Alice')).toBeOnTheScreen()
    expect(screen.queryByText('Bob')).not.toBeOnTheScreen()
  })
})
