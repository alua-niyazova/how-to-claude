process.env.EXPO_PUBLIC_SUPABASE_URL = 'https://test.supabase.co'
process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY = 'test-anon-key'
process.env.EXPO_PUBLIC_WEB_BASE_URL = 'https://expense.example.com'

import { fireEvent, render, screen } from '@testing-library/react-native'
import { Linking } from 'react-native'
import React from 'react'

const mockBack = jest.fn()
let mockEntity = 'categories'

jest.mock('expo-router', () => ({
  router: { back: () => mockBack() },
  useLocalSearchParams: () => ({ entity: mockEntity }),
  useRouter: () => ({ push: jest.fn(), back: mockBack }),
}))

jest.mock('@/lib/queries/categories', () => ({
  useActiveCategories: () => ({
    data: [
      { id: 'c1', name: 'Meals', is_active: true },
      { id: 'c2', name: 'Travel', is_active: false },
    ],
  }),
}))

jest.mock('@/lib/queries/policy-rules', () => ({
  useActivePolicyRules: () => ({
    data: [{ id: 'r1', name: 'Receipt required', rule_type: 'RECEIPT' }],
  }),
}))

jest.mock('@/lib/queries/audit-log', () => ({
  useAuditLog: () => ({
    data: [
      { id: 'a1', action: 'claim.approved', created_at: '2026-05-26T10:00:00Z' },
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

const EntityList =
  require('@/app/(app)/(admin)/config/[entity]').default as React.ComponentType

describe('config/[entity] detail screen', () => {
  beforeEach(() => jest.clearAllMocks())

  it('renders categories with active/inactive status', () => {
    mockEntity = 'categories'
    render(<EntityList />)
    expect(screen.getByText('Meals')).toBeOnTheScreen()
    expect(screen.getByText('Active')).toBeOnTheScreen()
    expect(screen.getByText('Travel')).toBeOnTheScreen()
    expect(screen.getByText('Inactive')).toBeOnTheScreen()
    expect(screen.getByText('2 records')).toBeOnTheScreen()
  })

  it('renders policy rules with rule_type', () => {
    mockEntity = 'policy-rules'
    render(<EntityList />)
    expect(screen.getByText('Receipt required')).toBeOnTheScreen()
    expect(screen.getByText('RECEIPT')).toBeOnTheScreen()
  })

  it('renders audit log rows', () => {
    mockEntity = 'audit-log'
    render(<EntityList />)
    expect(screen.getByText('claim.approved')).toBeOnTheScreen()
  })

  it('shows "Manage on web" CTA for categories (not for audit-log)', () => {
    mockEntity = 'categories'
    render(<EntityList />)
    expect(screen.getByText('Manage on web →')).toBeOnTheScreen()
  })

  it('hides "Manage on web" CTA for audit-log entity', () => {
    mockEntity = 'audit-log'
    render(<EntityList />)
    expect(screen.queryByText('Manage on web →')).not.toBeOnTheScreen()
  })

  it('"Manage on web" opens correct URL via Linking', () => {
    mockEntity = 'categories'
    const spy = jest.spyOn(Linking, 'openURL').mockResolvedValue(true)
    render(<EntityList />)
    fireEvent.press(screen.getByText('Manage on web →'))
    expect(spy).toHaveBeenCalledWith('https://expense.example.com/admin/categories')
    spy.mockRestore()
  })
})
