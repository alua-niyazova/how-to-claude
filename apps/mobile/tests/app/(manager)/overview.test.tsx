process.env.EXPO_PUBLIC_SUPABASE_URL = 'https://test.supabase.co'
process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY = 'test-anon-key'

import { render, screen } from '@testing-library/react-native'
import React from 'react'

const mockOpen = jest.fn()

const mockStats = {
  sparkline: [
    { label: 'Jan 26', value: 5000 },
    { label: 'Feb 26', value: 7200 },
    { label: 'Mar 26', value: 3800 },
  ],
  byCategory: [
    { label: 'Meals', value: 6000, color: '#571A64' },
    { label: 'Transport', value: 4000, color: '#8B2BA0' },
  ],
  ranked: [
    { label: 'Alice Wong', value: 8500 },
    { label: 'Bob Lee', value: 7500 },
  ],
}

jest.mock('expo-router', () => ({
  useRouter: () => ({ push: jest.fn(), navigate: jest.fn() }),
  useSegments: () => ['(app)', '(manager)', 'overview'],
}))

jest.mock('@/components/SideMenuContext', () => ({
  useSideMenu: () => ({ open: mockOpen, close: jest.fn(), isOpen: false }),
}))

jest.mock('@/lib/auth/AuthContext', () => ({
  useAuth: () => ({
    session: { user: { email: 'manager@example.com' } },
    permissions: ['CLAIM_APPROVE'],
    signOut: jest.fn(),
  }),
}))

jest.mock('@/lib/queries/me', () => ({
  useCurrentAppUser: () => ({
    data: { id: 'mgr1', department_id: 'd1', name: 'Manager User' },
  }),
}))

jest.mock('@/lib/queries/stats', () => ({
  useTeamSpendStats: () => ({ data: mockStats, isLoading: false }),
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

const OverviewScreen =
  require('@/app/(app)/(manager)/overview').default as React.ComponentType

describe('OverviewScreen', () => {
  it('renders the banner and KPI strip', () => {
    render(<OverviewScreen />)
    expect(screen.getByText('Overview')).toBeOnTheScreen()
    expect(screen.getByText('Last 6 months')).toBeOnTheScreen()
  })

  it('renders KPI values from stats', () => {
    render(<OverviewScreen />)
    // Total approved = 5000 + 7200 + 3800 = 16000
    expect(screen.getByText('HK$16,000.00')).toBeOnTheScreen()
    // 2 categories
    expect(screen.getByText('2')).toBeOnTheScreen()
    // Top spender appears in KPI and ranked bars
    expect(screen.getAllByText('Alice Wong').length).toBeGreaterThanOrEqual(1)
  })

  it('renders section eyebrows', () => {
    render(<OverviewScreen />)
    expect(screen.getByText('MONTHLY TREND')).toBeOnTheScreen()
    expect(screen.getByText('BY CATEGORY')).toBeOnTheScreen()
    expect(screen.getByText('TOP SPENDERS')).toBeOnTheScreen()
  })
})
