process.env.EXPO_PUBLIC_SUPABASE_URL = 'https://test.supabase.co'
process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY = 'test-anon-key'

import { fireEvent, render, screen } from '@testing-library/react-native'
import React from 'react'

const mockPush = jest.fn()
const mockOpen = jest.fn()

const mockClaims = [
  {
    id: 'c1',
    status: 'PENDING',
    amount: 500,
    description: 'Taxi to office',
    created_at: '2026-05-01T00:00:00Z',
    categories: { name: 'Transport' },
    claimant: { name: 'Test User', department_id: 'dept-1' },
    approving_manager: { name: 'Manager A' },
    receipt_url: null,
    receipt_filename: null,
    receipt_mime_type: null,
    receipt_hash: null,
    rejection_reason: null,
  },
  {
    id: 'c2',
    status: 'APPROVED',
    amount: 1200,
    description: 'Team lunch',
    created_at: '2026-05-02T00:00:00Z',
    categories: { name: 'Meals' },
    claimant: { name: 'Test User', department_id: 'dept-1' },
    approving_manager: { name: 'Manager A' },
    receipt_url: null,
    receipt_filename: null,
    receipt_mime_type: null,
    receipt_hash: null,
    rejection_reason: null,
  },
  {
    id: 'c3',
    status: 'DRAFT',
    amount: 300,
    description: 'Office supplies',
    created_at: '2026-05-03T00:00:00Z',
    categories: { name: 'Supplies' },
    claimant: { name: 'Test User', department_id: 'dept-1' },
    approving_manager: null,
    receipt_url: null,
    receipt_filename: null,
    receipt_mime_type: null,
    receipt_hash: null,
    rejection_reason: null,
  },
]

let mockClaimsData = mockClaims
let mockClaimsLoading = false

jest.mock('expo-router', () => ({
  useRouter: () => ({ push: mockPush }),
}))

jest.mock('@/components/SideMenuContext', () => ({
  useSideMenu: () => ({ open: mockOpen, close: jest.fn(), isOpen: false }),
}))

jest.mock('@/lib/queries/claims', () => ({
  useMyClaims: () => ({ data: mockClaimsData, isLoading: mockClaimsLoading }),
}))

jest.mock('@/lib/queries/me', () => ({
  useCurrentAppUser: () => ({ data: { id: 'u1', department_id: 'd1', name: 'Test User' } }),
}))

jest.mock('expo-linear-gradient', () => {
  const { createElement } = require('react')
  return {
    LinearGradient: ({ children, ...props }: { children: unknown }) =>
      createElement('View', props, children),
  }
})

const MyClaimsScreen =
  require('@/app/(app)/(personal)/my-claims').default as React.ComponentType

describe('MyClaimsScreen', () => {
  beforeEach(() => {
    mockPush.mockClear()
    mockClaimsData = mockClaims
    mockClaimsLoading = false
  })

  it('renders PageHeader with title and + button', () => {
    render(<MyClaimsScreen />)
    expect(screen.getByText('My Claims')).toBeOnTheScreen()
    expect(screen.getByLabelText('New claim')).toBeOnTheScreen()
  })

  it('renders KPI strip and filter tabs', () => {
    render(<MyClaimsScreen />)
    // KPI strip shows the labels; tabs also show Pending/Approved/Drafts
    // so we use getAllByText to verify they're present at least once
    expect(screen.getAllByText('Pending').length).toBeGreaterThanOrEqual(1)
    expect(screen.getAllByText('Approved').length).toBeGreaterThanOrEqual(1)
    expect(screen.getAllByText(/Drafts/i).length).toBeGreaterThanOrEqual(1)
  })

  it('pressing + button navigates to new claim', () => {
    render(<MyClaimsScreen />)
    fireEvent.press(screen.getByLabelText('New claim'))
    expect(mockPush).toHaveBeenCalledWith('/(app)/(push)/new-claim')
  })
})
