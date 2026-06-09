process.env.EXPO_PUBLIC_SUPABASE_URL = 'https://test.supabase.co'
process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY = 'test-anon-key'

import { fireEvent, render, screen, waitFor } from '@testing-library/react-native'
import React from 'react'

/* ------------------------------------------------------------------ */
/* Mock variables (must be prefixed `mock*` for the Babel hoister)    */
/* ------------------------------------------------------------------ */
const mockBack = jest.fn()
const mockPush = jest.fn()
const mockToastShow = jest.fn()
const mockCancelMutateAsync = jest.fn()
const mockApproveMutateAsync = jest.fn()
const mockRejectMutateAsync = jest.fn()

let mockCancelPending = false
let mockApprovePending = false
let mockRejectPending = false

let mockClaimData: Record<string, unknown> | null = {
  id: 'claim-1',
  status: 'PENDING',
  amount: 1500,
  expense_date: '2026-05-20',
  description: 'Taxi to client meeting',
  receipt_url: 'https://blob.test/receipt-1.jpg',
  receipt_filename: 'taxi_receipt.jpg',
  receipt_mime_type: 'image/jpeg',
  receipt_hash: 'abc123',
  rejection_reason: null,
  created_at: '2026-05-20T10:00:00Z',
  claimant_id: 'u1',
  approving_manager_id: 'mgr-1',
  categories: { name: 'Transport' },
  approving_manager: { name: 'Manager A' },
  claimant: { name: 'Test User', department_id: 'dept-1' },
}
let mockClaimLoading = false

let mockMeData: Record<string, unknown> | null = {
  id: 'u1',
  department_id: 'dept-1',
  name: 'Test User',
}

let mockPermissions: string[] = []

/* ------------------------------------------------------------------ */
/* Mocks                                                              */
/* ------------------------------------------------------------------ */
jest.mock('expo-router', () => ({
  useLocalSearchParams: () => ({ id: 'claim-1' }),
  useRouter: () => ({ back: mockBack, push: mockPush }),
}))

jest.mock('@/components/ui/Toast', () => ({
  useToast: () => ({ show: mockToastShow }),
}))

jest.mock('@/lib/auth/AuthContext', () => ({
  useAuth: () => ({ permissions: mockPermissions }),
}))

jest.mock('@/lib/queries/me', () => ({
  useCurrentAppUser: () => ({ data: mockMeData }),
}))

jest.mock('@/lib/queries/claims', () => ({
  useClaim: () => ({ data: mockClaimData, isLoading: mockClaimLoading }),
  useCancelClaim: () => ({
    mutateAsync: mockCancelMutateAsync,
    isPending: mockCancelPending,
  }),
}))

jest.mock('@/lib/queries/approvals', () => ({
  useApproveClaim: () => ({
    mutateAsync: mockApproveMutateAsync,
    isPending: mockApprovePending,
  }),
  useRejectClaim: () => ({
    mutateAsync: mockRejectMutateAsync,
    isPending: mockRejectPending,
  }),
}))

jest.mock('@/lib/queries/errors', () => ({
  mapRpcError: (err: unknown) =>
    err instanceof Error ? err.message : 'Something went wrong',
}))

jest.mock('@/components/SideMenuContext', () => ({
  useSideMenu: () => ({ open: jest.fn(), close: jest.fn(), isOpen: false }),
}))

jest.mock('expo-linear-gradient', () => {
  const { createElement } = require('react')
  return {
    LinearGradient: ({ children, ...props }: { children: unknown }) =>
      createElement('View', props, children),
  }
})

const ClaimDetailScreen =
  require('@/app/(app)/(push)/claim-detail/[id]').default as React.ComponentType

/* ------------------------------------------------------------------ */
/* Tests                                                              */
/* ------------------------------------------------------------------ */
describe('ClaimDetailScreen', () => {
  beforeEach(() => {
    jest.clearAllMocks()
    mockClaimData = {
      id: 'claim-1',
      status: 'PENDING',
      amount: 1500,
      expense_date: '2026-05-20',
      description: 'Taxi to client meeting',
      receipt_url: 'https://blob.test/receipt-1.jpg',
      receipt_filename: 'taxi_receipt.jpg',
      receipt_mime_type: 'image/jpeg',
      receipt_hash: 'abc123',
      rejection_reason: null,
      created_at: '2026-05-20T10:00:00Z',
      claimant_id: 'u1',
      approving_manager_id: 'mgr-1',
      categories: { name: 'Transport' },
      approving_manager: { name: 'Manager A' },
      claimant: { name: 'Test User', department_id: 'dept-1' },
    }
    mockClaimLoading = false
    mockMeData = { id: 'u1', department_id: 'dept-1', name: 'Test User' }
    mockPermissions = []
    mockCancelPending = false
    mockApprovePending = false
    mockRejectPending = false
  })

  it('shows loading indicator when data is loading', () => {
    mockClaimLoading = true
    mockClaimData = null
    render(<ClaimDetailScreen />)
    // ActivityIndicator renders, no claim text present
    expect(screen.queryByText('Transport')).toBeNull()
  })

  it('renders claim details with amount, category, status', () => {
    render(<ClaimDetailScreen />)
    // BrandBanner shows formatted amount in title; "Transport" appears twice
    // (banner subtitle + meta grid category row)
    expect(screen.getAllByText('Transport').length).toBeGreaterThanOrEqual(1)
    expect(screen.getByText('Manager A')).toBeOnTheScreen()
    expect(screen.getByText('Taxi to client meeting')).toBeOnTheScreen()
  })

  it('renders Close button that calls router.back()', () => {
    render(<ClaimDetailScreen />)
    const closeBtn = screen.getByLabelText('Go back')
    fireEvent.press(closeBtn)
    expect(mockBack).toHaveBeenCalledTimes(1)
  })

  it('shows receipt filename and view button when receipt exists', () => {
    render(<ClaimDetailScreen />)
    expect(screen.getByText('taxi_receipt.jpg')).toBeOnTheScreen()
    expect(screen.getByText('View')).toBeOnTheScreen()
  })

  it('shows no-receipt message when no receipt_url', () => {
    mockClaimData = { ...mockClaimData!, receipt_url: null, receipt_filename: null }
    render(<ClaimDetailScreen />)
    expect(screen.getByText('No receipt attached')).toBeOnTheScreen()
  })

  it('shows Cancel button for own pending claim', () => {
    render(<ClaimDetailScreen />)
    expect(screen.getByText('Cancel claim')).toBeOnTheScreen()
  })

  it('Cancel button opens ConfirmSheet, confirm calls cancelMutation and navigates back', async () => {
    mockCancelMutateAsync.mockResolvedValueOnce(undefined)
    render(<ClaimDetailScreen />)

    fireEvent.press(screen.getByText('Cancel claim'))
    // ConfirmSheet should be open
    expect(screen.getByText('Cancel this claim?')).toBeOnTheScreen()
    // Press the confirm button inside the sheet (second "Cancel claim" text)
    const cancelBtns = screen.getAllByText('Cancel claim')
    fireEvent.press(cancelBtns[cancelBtns.length - 1])
    await waitFor(() => {
      expect(mockCancelMutateAsync).toHaveBeenCalledWith({ claimId: 'claim-1' })
    })
    expect(mockToastShow).toHaveBeenCalledWith('success', 'Claim cancelled')
    expect(mockBack).toHaveBeenCalled()
  })

  it('shows error toast when cancel fails', async () => {
    mockCancelMutateAsync.mockRejectedValueOnce(new Error('Cannot cancel'))
    render(<ClaimDetailScreen />)

    fireEvent.press(screen.getByText('Cancel claim'))
    // Confirm in the sheet (second "Cancel claim" text)
    const cancelBtns = screen.getAllByText('Cancel claim')
    fireEvent.press(cancelBtns[cancelBtns.length - 1])
    await waitFor(() => {
      expect(mockToastShow).toHaveBeenCalledWith('error', 'Cannot cancel')
    })
  })

  it('does not show Cancel for non-own claim', () => {
    mockMeData = { id: 'other-user', department_id: 'dept-1', name: 'Other User' }
    render(<ClaimDetailScreen />)
    expect(screen.queryByText('Cancel claim')).toBeNull()
  })

  it('does not show Cancel for own non-pending claim', () => {
    mockClaimData = { ...mockClaimData!, status: 'APPROVED' }
    render(<ClaimDetailScreen />)
    expect(screen.queryByText('Cancel claim')).toBeNull()
  })

  it('shows Approve + Reject for manager with CLAIM_APPROVE on pending non-own claim', () => {
    mockMeData = { id: 'mgr-1', department_id: 'dept-1', name: 'Manager A' }
    mockPermissions = ['CLAIM_APPROVE']
    render(<ClaimDetailScreen />)
    expect(screen.getByText('Approve')).toBeOnTheScreen()
    expect(screen.getByText('Reject')).toBeOnTheScreen()
  })

  it('does not show Approve/Reject for own pending claim even with CLAIM_APPROVE', () => {
    mockPermissions = ['CLAIM_APPROVE']
    render(<ClaimDetailScreen />)
    // u1 is the claimant, so Approve/Reject should not show
    expect(screen.queryByText('Approve')).toBeNull()
  })

  it('Approve button opens ConfirmSheet, confirm calls approveMutation and navigates back', async () => {
    mockMeData = { id: 'mgr-1', department_id: 'dept-1', name: 'Manager A' }
    mockPermissions = ['CLAIM_APPROVE']
    mockApproveMutateAsync.mockResolvedValueOnce(undefined)
    render(<ClaimDetailScreen />)

    fireEvent.press(screen.getByText('Approve'))
    // ConfirmSheet should be open
    expect(screen.getByText('Approve this claim?')).toBeOnTheScreen()
    // Press the confirm button inside the sheet (the second "Approve" text)
    const approveBtns = screen.getAllByText('Approve')
    fireEvent.press(approveBtns[approveBtns.length - 1])
    await waitFor(() => {
      expect(mockApproveMutateAsync).toHaveBeenCalledWith({ claimId: 'claim-1' })
    })
    expect(mockToastShow).toHaveBeenCalledWith('success', 'Claim approved')
    expect(mockBack).toHaveBeenCalled()
  })

  it('Reject flow: shows input, requires reason, then calls rejectMutation', async () => {
    mockMeData = { id: 'mgr-1', department_id: 'dept-1', name: 'Manager A' }
    mockPermissions = ['CLAIM_APPROVE']
    mockRejectMutateAsync.mockResolvedValueOnce(undefined)
    render(<ClaimDetailScreen />)

    // Press Reject to show the input
    fireEvent.press(screen.getByText('Reject'))
    expect(screen.getByTestId('reject-reason-input')).toBeOnTheScreen()

    // Type a reason and confirm
    fireEvent.changeText(screen.getByTestId('reject-reason-input'), 'Missing receipt info')
    fireEvent.press(screen.getByText('Confirm Reject'))

    await waitFor(() => {
      expect(mockRejectMutateAsync).toHaveBeenCalledWith({
        claimId: 'claim-1',
        reason: 'Missing receipt info',
      })
    })
    expect(mockToastShow).toHaveBeenCalledWith('success', 'Claim rejected')
    expect(mockBack).toHaveBeenCalled()
  })

  it('shows rejection reason when claim is rejected', () => {
    mockClaimData = {
      ...mockClaimData!,
      status: 'REJECTED',
      rejection_reason: 'Exceeds policy limit',
    }
    render(<ClaimDetailScreen />)
    expect(screen.getByText('Exceeds policy limit')).toBeOnTheScreen()
  })
})
