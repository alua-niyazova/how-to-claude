/**
 * @jest-environment jsdom
 */

process.env.EXPO_PUBLIC_SUPABASE_URL = 'https://test.supabase.co'
process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY = 'test-anon-key'
process.env.EXPO_PUBLIC_API_BASE_URL = 'https://api.test'

import { render, fireEvent, waitFor, screen } from '@testing-library/react-native'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import React from 'react'

const mockRequestCamera = jest.fn()
const mockRequestLibrary = jest.fn()
const mockLaunchCamera = jest.fn()
const mockLaunchLibrary = jest.fn()
jest.mock('expo-image-picker', () => ({
  requestCameraPermissionsAsync: (...a: unknown[]) => mockRequestCamera(...a),
  requestMediaLibraryPermissionsAsync: (...a: unknown[]) => mockRequestLibrary(...a),
  launchCameraAsync: (...a: unknown[]) => mockLaunchCamera(...a),
  launchImageLibraryAsync: (...a: unknown[]) => mockLaunchLibrary(...a),
  MediaTypeOptions: { Images: 'Images' },
}))

jest.mock('expo-linear-gradient', () => {
  const { createElement } = require('react')
  return {
    LinearGradient: ({ children, ...props }: { children: unknown }) =>
      createElement('View', props, children),
  }
})

const mockMutateAsync = jest.fn()
const mockIsPending = jest.fn(() => false)
jest.mock('@/lib/queries/receipts', () => ({
  useUploadReceipt: () => ({
    mutateAsync: mockMutateAsync,
    isPending: mockIsPending(),
  }),
}))

const mod = require('@/components/ReceiptPicker') as typeof import('@/components/ReceiptPicker')
const { ReceiptPicker } = mod

function wrap(ui: React.ReactElement) {
  const qc = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  })
  return <QueryClientProvider client={qc}>{ui}</QueryClientProvider>
}

beforeEach(() => {
  mockRequestCamera.mockReset()
  mockRequestLibrary.mockReset()
  mockLaunchCamera.mockReset()
  mockLaunchLibrary.mockReset()
  mockMutateAsync.mockReset()
  mockIsPending.mockReturnValue(false)
})

describe('ReceiptPicker', () => {
  it('renders drop zone with Camera and Library buttons', () => {
    const onUploaded = jest.fn()
    render(wrap(<ReceiptPicker onUploaded={onUploaded} />))

    expect(screen.getByText('Add receipt')).toBeTruthy()
    expect(screen.getByText('Camera')).toBeTruthy()
    expect(screen.getByText('Library')).toBeTruthy()
  })

  it('camera flow: permission granted → launchCameraAsync → upload → onUploaded', async () => {
    const uploaded = {
      url: 'u1',
      hash: 'h1',
      filename: 'r1.jpg',
      mimeType: 'image/jpeg',
    }
    mockRequestCamera.mockResolvedValueOnce({ granted: true })
    mockLaunchCamera.mockResolvedValueOnce({
      canceled: false,
      assets: [{ uri: 'file://snap.jpg', width: 4000, height: 3000 }],
    })
    mockMutateAsync.mockResolvedValueOnce(uploaded)

    const onUploaded = jest.fn()
    render(wrap(<ReceiptPicker onUploaded={onUploaded} />))
    fireEvent.press(screen.getByText('Camera'))

    await waitFor(() => expect(onUploaded).toHaveBeenCalledWith(uploaded))
    expect(mockLaunchCamera).toHaveBeenCalledWith({ quality: 1, allowsEditing: false })
    expect(mockMutateAsync).toHaveBeenCalledWith({ uri: 'file://snap.jpg', width: 4000, height: 3000 })
  })

  it('library flow: granted → launchImageLibraryAsync → upload', async () => {
    const uploaded = {
      url: 'u2',
      hash: 'h2',
      filename: 'r2.jpg',
      mimeType: 'image/jpeg',
    }
    mockRequestLibrary.mockResolvedValueOnce({ granted: true })
    mockLaunchLibrary.mockResolvedValueOnce({
      canceled: false,
      assets: [{ uri: 'file://lib.jpg', width: 1000, height: 2000 }],
    })
    mockMutateAsync.mockResolvedValueOnce(uploaded)

    const onUploaded = jest.fn()
    render(wrap(<ReceiptPicker onUploaded={onUploaded} />))
    fireEvent.press(screen.getByText('Library'))

    await waitFor(() => expect(onUploaded).toHaveBeenCalled())
    expect(mockLaunchLibrary).toHaveBeenCalledWith({
      quality: 1, mediaTypes: 'Images',
    })
  })

  it('permission denied shows inline hint', async () => {
    mockRequestCamera.mockResolvedValueOnce({ granted: false })

    render(wrap(<ReceiptPicker onUploaded={jest.fn()} />))
    fireEvent.press(screen.getByText('Camera'))

    await waitFor(() =>
      expect(screen.getByText(/Camera access needed/i)).toBeTruthy()
    )
    expect(mockLaunchCamera).not.toHaveBeenCalled()
  })

  it('canceled picker is a no-op', async () => {
    mockRequestLibrary.mockResolvedValueOnce({ granted: true })
    mockLaunchLibrary.mockResolvedValueOnce({ canceled: true })

    const onUploaded = jest.fn()
    render(wrap(<ReceiptPicker onUploaded={onUploaded} />))
    fireEvent.press(screen.getByText('Library'))

    await waitFor(() => expect(mockLaunchLibrary).toHaveBeenCalled())
    expect(mockMutateAsync).not.toHaveBeenCalled()
    expect(onUploaded).not.toHaveBeenCalled()
  })

  it('shows spinner while upload is pending', () => {
    mockIsPending.mockReturnValue(true)
    render(wrap(<ReceiptPicker onUploaded={jest.fn()} />))
    // When pending, the drop zone shows an ActivityIndicator instead of buttons
    expect(screen.queryByText('Camera')).toBeNull()
    expect(screen.queryByText('Library')).toBeNull()
    expect(screen.queryByText('Add receipt')).toBeNull()
  })

  it('shows filename and Remove button after successful upload', async () => {
    const uploaded = {
      url: 'u3',
      hash: 'h3',
      filename: 'receipt.jpg',
      mimeType: 'image/jpeg',
    }
    mockRequestCamera.mockResolvedValueOnce({ granted: true })
    mockLaunchCamera.mockResolvedValueOnce({
      canceled: false,
      assets: [{ uri: 'file://photos/my-receipt.jpg', width: 800, height: 600 }],
    })
    mockMutateAsync.mockResolvedValueOnce(uploaded)

    const onUploaded = jest.fn()
    render(wrap(<ReceiptPicker onUploaded={onUploaded} />))
    fireEvent.press(screen.getByText('Camera'))

    await waitFor(() => expect(onUploaded).toHaveBeenCalled())
    // After upload, the component shows the filename extracted from the URI
    expect(screen.getByText('my-receipt.jpg')).toBeTruthy()
    expect(screen.getByText('Remove')).toBeTruthy()
    // Drop zone is replaced by the uploaded file view
    expect(screen.queryByText('Add receipt')).toBeNull()
  })

  it('Remove resets to drop zone', async () => {
    const uploaded = {
      url: 'u4',
      hash: 'h4',
      filename: 'receipt.jpg',
      mimeType: 'image/jpeg',
    }
    mockRequestCamera.mockResolvedValueOnce({ granted: true })
    mockLaunchCamera.mockResolvedValueOnce({
      canceled: false,
      assets: [{ uri: 'file://photos/snap.jpg', width: 800, height: 600 }],
    })
    mockMutateAsync.mockResolvedValueOnce(uploaded)

    render(wrap(<ReceiptPicker onUploaded={jest.fn()} />))
    fireEvent.press(screen.getByText('Camera'))

    await waitFor(() => expect(screen.getByText('Remove')).toBeTruthy())
    fireEvent.press(screen.getByText('Remove'))

    // After removing, the drop zone is back
    expect(screen.getByText('Add receipt')).toBeTruthy()
    expect(screen.getByText('Camera')).toBeTruthy()
    expect(screen.getByText('Library')).toBeTruthy()
  })
})
