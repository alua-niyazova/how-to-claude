process.env.EXPO_PUBLIC_SUPABASE_URL = 'https://test.supabase.co'
process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY = 'test-anon-key'
process.env.EXPO_PUBLIC_API_BASE_URL = 'https://app.test'

import { fireEvent, render, screen, waitFor } from '@testing-library/react-native'
import React from 'react'

const mockBack = jest.fn()
const mockClaimId = 'claim-123'
const mockDataUri = 'data:image/jpeg;base64,/9j/fake'

jest.mock('expo-router', () => ({
  useLocalSearchParams: () => ({ id: mockClaimId }),
  useRouter: () => ({ back: mockBack }),
}))

jest.mock('@/lib/api/receipts', () => ({
  fetchReceiptDataUri: jest.fn().mockResolvedValue(mockDataUri),
}))

const ReceiptScreen =
  require('@/app/(app)/(push)/receipt/[id]').default as React.ComponentType

describe('ReceiptScreen', () => {
  beforeEach(() => {
    jest.clearAllMocks()
  })

  it('renders the receipt image after loading', async () => {
    render(<ReceiptScreen />)
    const image = await screen.findByLabelText('Receipt image')
    expect(image).toBeOnTheScreen()
    expect(image.props.source).toEqual({ uri: mockDataUri })
  })

  it('renders a Close button', () => {
    render(<ReceiptScreen />)
    expect(screen.getByLabelText('Close receipt')).toBeOnTheScreen()
  })

  it('Close button calls router.back()', () => {
    render(<ReceiptScreen />)
    fireEvent.press(screen.getByLabelText('Close receipt'))
    expect(mockBack).toHaveBeenCalledTimes(1)
  })

  it('uses contain resize mode for the image', async () => {
    render(<ReceiptScreen />)
    const image = await screen.findByLabelText('Receipt image')
    expect(image.props.resizeMode).toBe('contain')
  })
})
