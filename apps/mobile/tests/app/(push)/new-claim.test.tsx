process.env.EXPO_PUBLIC_SUPABASE_URL = 'https://test.supabase.co'
process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY = 'test-anon-key'

import { fireEvent, render, screen, waitFor } from '@testing-library/react-native'
import React from 'react'

/* ------------------------------------------------------------------ */
/* Mock variables (must be prefixed `mock*` for the Babel hoister)    */
/* ------------------------------------------------------------------ */
const mockBack = jest.fn()
const mockToastShow = jest.fn()
const mockMutateAsync = jest.fn()

let mockCategories = [
  { id: 'cat-1', name: 'Transport', is_active: true },
  { id: 'cat-2', name: 'Meals', is_active: true },
]
let mockCatsLoading = false

let mockApprovers = [
  { id: 'mgr-1', name: 'Manager A' },
  { id: 'mgr-2', name: 'Manager B' },
]
let mockApproversLoading = false

let mockSubmitPending = false

/* ------------------------------------------------------------------ */
/* Mocks                                                              */
/* ------------------------------------------------------------------ */
jest.mock('expo-router', () => ({
  useRouter: () => ({ back: mockBack, push: jest.fn() }),
  useLocalSearchParams: () => ({}),
}))

jest.mock('@/components/ui/Toast', () => ({
  useToast: () => ({ show: mockToastShow }),
}))

jest.mock('@/lib/queries/categories', () => ({
  useActiveCategories: () => ({
    data: mockCategories,
    isLoading: mockCatsLoading,
  }),
}))

jest.mock('@/lib/queries/approvers', () => ({
  useApprovers: () => ({
    data: mockApprovers,
    isLoading: mockApproversLoading,
  }),
}))

jest.mock('@/lib/queries/claims', () => ({
  useSubmitClaim: () => ({
    mutateAsync: mockMutateAsync,
    isPending: mockSubmitPending,
  }),
  useResubmitClaim: () => ({
    mutateAsync: jest.fn(),
    isPending: false,
  }),
}))

jest.mock('@/lib/queries/me', () => ({
  useCurrentAppUser: () => ({
    data: { id: 'u1', department_id: 'd1', name: 'Test User' },
  }),
}))

jest.mock('@/lib/queries/errors', () => ({
  mapRpcError: (err: unknown) =>
    err instanceof Error ? err.message : 'Something went wrong',
}))

jest.mock('@/components/ReceiptPicker', () => {
  const { Text } = require('react-native')
  return {
    ReceiptPicker: ({ onUploaded }: { onUploaded: (r: unknown) => void }) => (
      <Text
        testID="mock-receipt-picker"
        onPress={() =>
          onUploaded({
            url: 'https://blob.test/r1',
            hash: 'abc',
            filename: 'receipt.jpg',
            mimeType: 'image/jpeg',
          })
        }
      >
        Add receipt
      </Text>
    ),
  }
})

jest.mock('@/components/DateWheel', () => {
  const { Text } = require('react-native')
  return {
    DateWheel: ({ value }: { value: string; onChange: (v: string) => void }) => (
      <Text testID="mock-date-wheel">{value}</Text>
    ),
  }
})

jest.mock('@/components/ui/Select', () => {
  const { Pressable, Text } = require('react-native')
  return {
    Select: ({ onChange, options, placeholder }: { onChange: (v: string) => void; options: { value: string; label: string }[]; placeholder?: string }) => (
      <Pressable testID={`select-${placeholder ?? 'select'}`} onPress={() => { if (options[0]) onChange(options[0].value) }}>
        <Text>{placeholder ?? 'Select…'}</Text>
      </Pressable>
    ),
  }
})

jest.mock('expo-linear-gradient', () => {
  const { createElement } = require('react')
  return {
    LinearGradient: ({ children, ...props }: { children: unknown }) =>
      createElement('View', props, children),
  }
})

const NewClaimScreen =
  require('@/app/(app)/(push)/new-claim').default as React.ComponentType

/* ------------------------------------------------------------------ */
/* Tests                                                              */
/* ------------------------------------------------------------------ */
describe('NewClaimScreen', () => {
  beforeEach(() => {
    jest.clearAllMocks()
    mockCategories = [
      { id: 'cat-1', name: 'Transport', is_active: true },
      { id: 'cat-2', name: 'Meals', is_active: true },
    ]
    mockCatsLoading = false
    mockApprovers = [
      { id: 'mgr-1', name: 'Manager A' },
      { id: 'mgr-2', name: 'Manager B' },
    ]
    mockApproversLoading = false
    mockSubmitPending = false
  })

  it('renders form header with Cancel and title', () => {
    render(<NewClaimScreen />)
    expect(screen.getByText('Cancel')).toBeOnTheScreen()
    expect(screen.getByText('New Claim')).toBeOnTheScreen()
  })

  it('renders required field labels', () => {
    render(<NewClaimScreen />)
    expect(screen.getByText('Amount (HKD)')).toBeOnTheScreen()
    expect(screen.getByText('Category')).toBeOnTheScreen()
    expect(screen.getByText('Approving Manager')).toBeOnTheScreen()
    expect(screen.getByText('Expense Date')).toBeOnTheScreen()
  })

  it('shows validation errors when submitting empty form', () => {
    render(<NewClaimScreen />)
    fireEvent.press(screen.getByText('Submit Claim'))

    expect(screen.getByText('Amount must be greater than 0')).toBeOnTheScreen()
    expect(screen.getByText('Category is required')).toBeOnTheScreen()
    expect(screen.getByText('Approving manager is required')).toBeOnTheScreen()
  })

  it('pressing Cancel calls router.back()', () => {
    render(<NewClaimScreen />)
    fireEvent.press(screen.getByText('Cancel'))
    expect(mockBack).toHaveBeenCalledTimes(1)
  })

  it('shows loading spinner when categories are loading', () => {
    mockCatsLoading = true
    render(<NewClaimScreen />)
    // Should NOT render the form (no "Submit Claim" button visible)
    expect(screen.queryByText('Submit Claim')).toBeNull()
  })

  it('calls mutateAsync with correct payload on valid submit', async () => {
    mockMutateAsync.mockResolvedValueOnce({ claimId: 'c1', status: 'PENDING' })
    render(<NewClaimScreen />)

    fireEvent.changeText(screen.getByTestId('amount-input'), '250.50')
    fireEvent.press(screen.getByTestId('select-Select category…'))
    fireEvent.press(screen.getByTestId('select-Select manager…'))
    fireEvent.press(screen.getByText('Submit Claim'))

    // ConfirmSheet opens — press the confirm button
    expect(screen.getByText('Submit for approval?')).toBeOnTheScreen()
    fireEvent.press(screen.getByText('Submit'))

    await waitFor(() => {
      expect(mockMutateAsync).toHaveBeenCalledTimes(1)
    })
    const payload = mockMutateAsync.mock.calls[0][0]
    expect(payload.amount).toBe(250.5)
    expect(payload.categoryId).toBe('cat-1')
    expect(payload.approvingManagerId).toBe('mgr-1')
  })

  it('shows toast and navigates back on successful submit', async () => {
    mockMutateAsync.mockResolvedValueOnce({ claimId: 'c1', status: 'PENDING' })
    render(<NewClaimScreen />)

    fireEvent.changeText(screen.getByTestId('amount-input'), '100')
    fireEvent.press(screen.getByTestId('select-Select category…'))
    fireEvent.press(screen.getByTestId('select-Select manager…'))
    fireEvent.press(screen.getByText('Submit Claim'))

    // Confirm in the sheet
    fireEvent.press(screen.getByText('Submit'))

    await waitFor(() => {
      expect(mockToastShow).toHaveBeenCalledWith('success', expect.any(String))
    })
    expect(mockBack).toHaveBeenCalled()
  })

  it('shows error toast when mutation fails', async () => {
    mockMutateAsync.mockRejectedValueOnce(new Error('Network error'))
    render(<NewClaimScreen />)

    fireEvent.changeText(screen.getByTestId('amount-input'), '100')
    fireEvent.press(screen.getByTestId('select-Select category…'))
    fireEvent.press(screen.getByTestId('select-Select manager…'))
    fireEvent.press(screen.getByText('Submit Claim'))

    // Confirm in the sheet
    fireEvent.press(screen.getByText('Submit'))

    await waitFor(() => {
      expect(mockToastShow).toHaveBeenCalledWith('error', 'Network error')
    })
  })
})
