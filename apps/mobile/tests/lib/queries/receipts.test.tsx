/**
 * @jest-environment jsdom
 */

process.env.EXPO_PUBLIC_SUPABASE_URL = 'https://test.supabase.co'
process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY = 'test-anon-key'
process.env.EXPO_PUBLIC_API_BASE_URL = 'https://api.test'

import { renderHook, act } from '@testing-library/react-native'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import type { ReactNode } from 'react'
import React from 'react'

const mockUploadReceipt = jest.fn()
jest.mock('@/lib/api/upload', () => ({
  uploadReceipt: (...args: unknown[]) => mockUploadReceipt(...args),
}))

const mod = require('@/lib/queries/receipts') as typeof import('@/lib/queries/receipts')
const { useUploadReceipt } = mod

function wrap() {
  const qc = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  })
  return function W({ children }: { children: ReactNode }) {
    return <QueryClientProvider client={qc}>{children}</QueryClientProvider>
  }
}

describe('useUploadReceipt', () => {
  beforeEach(() => mockUploadReceipt.mockReset())

  it('forwards uri/width/height and returns the result', async () => {
    const uploaded = {
      url: 'u',
      hash: 'h',
      filename: 'r.jpg',
      mimeType: 'image/jpeg',
    }
    mockUploadReceipt.mockResolvedValueOnce(uploaded)
    const { result } = renderHook(() => useUploadReceipt(), { wrapper: wrap() })
    let ret: unknown
    await act(async () => {
      ret = await result.current.mutateAsync({ uri: 'file://x', width: 100, height: 200 })
    })
    expect(mockUploadReceipt).toHaveBeenCalledWith('file://x', 100, 200)
    expect(ret).toEqual(uploaded)
  })

  it('surfaces error', async () => {
    mockUploadReceipt.mockRejectedValueOnce(new Error('upload boom'))
    const { result } = renderHook(() => useUploadReceipt(), { wrapper: wrap() })
    await act(async () => {
      try {
        await result.current.mutateAsync({ uri: 'f', width: 1, height: 1 })
      } catch { /* expected */ }
    })
    expect(result.current.isError).toBe(true)
    expect((result.current.error as Error).message).toBe('upload boom')
  })
})
