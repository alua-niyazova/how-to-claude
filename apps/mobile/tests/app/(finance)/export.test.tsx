process.env.EXPO_PUBLIC_SUPABASE_URL = 'https://test.supabase.co'
process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY = 'test-anon-key'

import { fireEvent, render, screen } from '@testing-library/react-native'
import React from 'react'

jest.mock('expo-router', () => ({
  useRouter: () => ({ push: jest.fn(), navigate: jest.fn() }),
  useSegments: () => ['(app)', '(finance)', 'export'],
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

jest.mock('@/lib/queries/categories', () => ({
  useActiveCategories: () => ({
    data: [
      { id: 'c1', name: 'Meals', is_active: true },
      { id: 'c2', name: 'Travel', is_active: true },
    ],
  }),
}))

jest.mock('@/lib/queries/departments', () => ({
  useActiveDepartments: () => ({
    data: [
      { id: 'd1', name: 'Engineering', is_active: true },
      { id: 'd2', name: 'Marketing', is_active: true },
    ],
  }),
}))

jest.mock('@expense/shared/formatters', () => ({
  formatHKD: (v: number) =>
    `HK$${v.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`,
}))

const mockShow = jest.fn()
jest.mock('@/components/ui/Toast', () => ({
  useToast: () => ({ show: mockShow }),
}))

const mockDownload = jest.fn()
const mockPreview = jest.fn().mockResolvedValue({ totalClaims: 127, totalAmount: 48210.5 })
jest.mock('@/lib/api/export', () => ({
  downloadExport: (...args: unknown[]) => mockDownload(...args),
  fetchExportPreview: (...args: unknown[]) => mockPreview(...args),
}))

jest.mock('expo-linear-gradient', () => {
  const { createElement } = require('react')
  return {
    LinearGradient: ({ children, ...props }: { children: unknown }) =>
      createElement('View', props, children),
  }
})

const ExportScreen =
  require('@/app/(app)/(finance)/export').default as React.ComponentType

describe('Finance Export', () => {
  beforeEach(() => jest.clearAllMocks())

  it('renders export form with category/department selects and date fields', () => {
    render(<ExportScreen />)
    expect(screen.getByText('Export to CSV')).toBeOnTheScreen()
    expect(screen.getByText('Download a filtered list of approved claims.')).toBeOnTheScreen()
    expect(screen.getAllByText('All categories').length).toBeGreaterThanOrEqual(1)
    expect(screen.getAllByText('All departments').length).toBeGreaterThanOrEqual(1)
  })

  it('renders the preview section', () => {
    render(<ExportScreen />)
    expect(screen.getByText('Approved only')).toBeOnTheScreen()
  })

  it('calls downloadExport on button press', () => {
    mockDownload.mockResolvedValueOnce('/cache/exports/claims.csv')
    render(<ExportScreen />)
    fireEvent.press(screen.getByText(/Download CSV/))
    expect(mockDownload).toHaveBeenCalledWith(
      expect.objectContaining({ dateFrom: expect.any(String), dateTo: expect.any(String) }),
    )
  })

  it('shows rate limit notice', () => {
    render(<ExportScreen />)
    expect(screen.getByText(/Rate-limited to 10 exports/)).toBeOnTheScreen()
  })
})
