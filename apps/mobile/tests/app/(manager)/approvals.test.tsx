process.env.EXPO_PUBLIC_SUPABASE_URL = 'https://test.supabase.co'
process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY = 'test-anon-key'

import { fireEvent, render, screen, waitFor } from '@testing-library/react-native'
import React from 'react'

const mockOpen = jest.fn()
const mockShow = jest.fn()
const mockApproveAsync = jest.fn().mockResolvedValue(undefined)
const mockRejectAsync = jest.fn().mockResolvedValue(undefined)

const mockQueue = [
  {
    id: 'c1',
    status: 'PENDING',
    amount: 250,
    description: 'Lunch meeting',
    created_at: '2026-05-20T10:00:00Z',
    categories: { name: 'Meals' },
    claimant: { name: 'Alice Wong', department_id: 'd1' },
    receipt_url: null,
    rejection_reason: null,
  },
  {
    id: 'c2',
    status: 'PENDING',
    amount: 1800,
    description: 'Taxi to airport',
    created_at: '2026-05-21T10:00:00Z',
    categories: { name: 'Transport' },
    claimant: { name: 'Bob Lee', department_id: 'd1' },
    receipt_url: null,
    rejection_reason: null,
  },
]

jest.mock('expo-router', () => ({
  useRouter: () => ({ push: jest.fn(), navigate: jest.fn() }),
  useSegments: () => ['(app)', '(manager)', 'approvals'],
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

jest.mock('@/lib/queries/approvals', () => ({
  useApprovalsQueue: () => ({ data: mockQueue, isLoading: false }),
  useApproveClaim: () => ({ mutateAsync: mockApproveAsync, isPending: false }),
  useRejectClaim: () => ({ mutateAsync: mockRejectAsync, isPending: false }),
}))

jest.mock('@/lib/queries/errors', () => ({
  mapRpcError: (err: unknown) => String(err),
}))

jest.mock('@/components/ui/Toast', () => ({
  useToast: () => ({ show: mockShow }),
}))

jest.mock('expo-linear-gradient', () => {
  const { createElement } = require('react')
  return {
    LinearGradient: ({ children, ...props }: { children: unknown }) =>
      createElement('View', props, children),
  }
})

const ApprovalsScreen =
  require('@/app/(app)/(manager)/approvals').default as React.ComponentType

describe('ApprovalsScreen', () => {
  beforeEach(() => {
    mockApproveAsync.mockClear()
    mockRejectAsync.mockClear()
    mockShow.mockClear()
  })

  it('renders the header and KPI strip', () => {
    render(<ApprovalsScreen />)
    expect(screen.getByText('Approvals')).toBeOnTheScreen()
    expect(screen.getByText('2')).toBeOnTheScreen() // 2 pending
  })

  it('renders claim cards with claimant names', () => {
    render(<ApprovalsScreen />)
    expect(screen.getByText('Alice Wong')).toBeOnTheScreen()
    expect(screen.getByText('Bob Lee')).toBeOnTheScreen()
  })

  it('calls approve and shows success toast', async () => {
    render(<ApprovalsScreen />)
    // Expand Alice's card to reveal actions
    const aliceAmount = screen.getByText('HK$250.00')
    fireEvent.press(aliceAmount)
    // Press Approve button — opens ConfirmSheet
    const approveBtn = screen.getAllByText('Approve')[0]
    fireEvent.press(approveBtn)
    // Confirm in the ConfirmSheet (title + confirm button both say "Approve")
    expect(screen.getByText('Approve this claim?')).toBeOnTheScreen()
    const confirmBtns = screen.getAllByText('Approve')
    // Press the last "Approve" (the sheet's confirm button, not the card's)
    fireEvent.press(confirmBtns[confirmBtns.length - 1])
    await waitFor(() => {
      expect(mockApproveAsync).toHaveBeenCalledWith({ claimId: 'c1' })
    })
    await waitFor(() => {
      expect(mockShow).toHaveBeenCalledWith('success', 'Claim approved')
    })
  })

  it('shows rejection reason input when Reject is pressed', () => {
    render(<ApprovalsScreen />)
    // Expand Alice's card
    const aliceAmount = screen.getByText('HK$250.00')
    fireEvent.press(aliceAmount)
    // Press Reject
    const rejectBtn = screen.getAllByText('Reject')[0]
    fireEvent.press(rejectBtn)
    expect(screen.getByTestId('reject-reason-input')).toBeOnTheScreen()
  })
})
