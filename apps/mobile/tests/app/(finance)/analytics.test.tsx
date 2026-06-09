process.env.EXPO_PUBLIC_SUPABASE_URL = 'https://test.supabase.co'
process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY = 'test-anon-key'

import { render, screen } from '@testing-library/react-native'
import React from 'react'

const mockStats = {
  sparkline: [
    { label: 'Jan 26', value: 3000 },
    { label: 'Feb 26', value: 5000 },
    { label: 'Mar 26', value: 2000 },
  ],
  byCategory: [
    { label: 'Meals', value: 5000, color: '#571A64' },
    { label: 'Travel', value: 3000, color: '#8B2BA0' },
  ],
  ranked: [
    { label: 'Meals', value: 5000 },
    { label: 'Travel', value: 3000 },
  ],
}

jest.mock('expo-router', () => ({
  useRouter: () => ({ push: jest.fn(), navigate: jest.fn() }),
  useSegments: () => ['(app)', '(finance)', 'analytics'],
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

jest.mock('@expense/shared/formatters', () => ({
  formatHKD: (v: number) =>
    `HK$${v.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`,
}))

jest.mock('@/lib/queries/stats', () => ({
  useOrgSpendStats: () => ({ data: mockStats, isLoading: false }),
}))

jest.mock('expo-linear-gradient', () => {
  const { createElement } = require('react')
  return {
    LinearGradient: ({ children, ...props }: { children: unknown }) =>
      createElement('View', props, children),
  }
})

jest.mock('react-native-svg', () => {
  const { createElement } = require('react')
  const MockSvg = ({ children, ...props }: { children: unknown }) =>
    createElement('View', { ...props, testID: 'svg' }, children)
  return {
    __esModule: true,
    default: MockSvg,
    Svg: MockSvg,
    Path: (props: unknown) => createElement('View', props),
    Circle: (props: unknown) => createElement('View', props),
    Rect: (props: unknown) => createElement('View', props),
  }
})

const Analytics =
  require('@/app/(app)/(finance)/analytics').default as React.ComponentType

describe('Finance Analytics', () => {
  it('renders the banner with month label and current spend', () => {
    render(<Analytics />)
    expect(screen.getByText('Approved this month')).toBeOnTheScreen()
    expect(screen.getByText('HK$2,000.00')).toBeOnTheScreen()
  })

  it('renders chart section eyebrows', () => {
    render(<Analytics />)
    expect(screen.getByText('Spend over time')).toBeOnTheScreen()
    expect(screen.getByText('By category')).toBeOnTheScreen()
    expect(screen.getByText('Top categories')).toBeOnTheScreen()
  })

  it('renders ranked category rows', () => {
    render(<Analytics />)
    expect(screen.getAllByText('Meals').length).toBeGreaterThanOrEqual(1)
    expect(screen.getByText('HK$5,000.00')).toBeOnTheScreen()
  })
})
