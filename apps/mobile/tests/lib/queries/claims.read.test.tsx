// apps/mobile/tests/lib/queries/claims.read.test.tsx
/**
 * @jest-environment jsdom
 */

process.env.EXPO_PUBLIC_SUPABASE_URL = 'https://test.supabase.co'
process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY = 'test-anon-key'

import { renderHook, waitFor } from '@testing-library/react-native'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import type { ReactNode } from 'react'
import React from 'react'

const mockOrder = jest.fn()
const mockEqOrder = jest.fn(() => ({ order: mockOrder }))
const mockSelect = jest.fn(() => ({ eq: mockEqOrder }))
const mockSingle = jest.fn()
const mockEqSingle = jest.fn(() => ({ single: mockSingle }))
const mockSelectSingle = jest.fn(() => ({ eq: mockEqSingle }))
// useMyClaims uses .eq.order, useClaim uses .eq.single — useClaim's describe
// block overrides this with mockSelectSingle. Typed as a loose factory so the
// override is type-compatible.
const mockFrom = jest.fn<{ select: jest.Mock }, [string]>(() => ({ select: mockSelect }))

jest.mock('@/lib/supabase', () => ({ supabase: { from: mockFrom } }))

const mockUseCurrentAppUser = jest.fn()
jest.mock('@/lib/queries/me', () => ({
  useCurrentAppUser: () => mockUseCurrentAppUser(),
}))

const claimsMod = require('@/lib/queries/claims') as typeof import('@/lib/queries/claims')
const { useMyClaims, useClaim, CLAIM_DETAIL_SELECT } = claimsMod

function wrapper({ children }: { children: ReactNode }) {
  const qc = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  })
  return <QueryClientProvider client={qc}>{children}</QueryClientProvider>
}

describe('apps/mobile/src/lib/queries/claims read hooks', () => {
  beforeEach(() => {
    mockOrder.mockReset()
    mockEqOrder.mockClear()
    mockSelect.mockClear()
    mockFrom.mockClear()
    mockSingle.mockReset()
    mockEqSingle.mockClear()
    mockSelectSingle.mockClear()
    mockUseCurrentAppUser.mockReset()
  })

  describe('useMyClaims', () => {
    it('disabled until useCurrentAppUser resolves', async () => {
      mockUseCurrentAppUser.mockReturnValue({ data: undefined })
      const { result } = renderHook(() => useMyClaims(), { wrapper })
      await new Promise((r) => setTimeout(r, 0))
      expect(mockFrom).not.toHaveBeenCalled()
      expect(result.current.data).toBeUndefined()
    })

    it('filters by claimant_id and orders by created_at desc', async () => {
      mockUseCurrentAppUser.mockReturnValue({ data: { id: 'me-app-id', department_id: 'd1', name: 'A' } })
      mockOrder.mockResolvedValueOnce({ data: [{ id: 'cl1' }], error: null })

      const { result } = renderHook(() => useMyClaims(), { wrapper })
      await waitFor(() => expect(result.current.data).toBeDefined())

      expect(mockFrom).toHaveBeenCalledWith('expense_claims')
      expect(mockSelect).toHaveBeenCalledWith(CLAIM_DETAIL_SELECT)
      expect(mockEqOrder).toHaveBeenCalledWith('claimant_id', 'me-app-id')
      expect(mockOrder).toHaveBeenCalledWith('created_at', { ascending: false })
      expect(result.current.data).toEqual([{ id: 'cl1' }])
    })

    it('returns [] on null data', async () => {
      mockUseCurrentAppUser.mockReturnValue({ data: { id: 'm', department_id: 'd', name: 'A' } })
      mockOrder.mockResolvedValueOnce({ data: null, error: null })
      const { result } = renderHook(() => useMyClaims(), { wrapper })
      await waitFor(() => expect(result.current.isSuccess).toBe(true))
      expect(result.current.data).toEqual([])
    })

    it('throws on error', async () => {
      mockUseCurrentAppUser.mockReturnValue({ data: { id: 'm', department_id: 'd', name: 'A' } })
      mockOrder.mockResolvedValueOnce({ data: null, error: { message: 'boom' } })
      const { result } = renderHook(() => useMyClaims(), { wrapper })
      await waitFor(() => expect(result.current.isError).toBe(true))
    })
  })

  describe('useClaim', () => {
    beforeEach(() => {
      // useClaim has its own select() → eq() → single() chain; override mockFrom dynamically
      mockFrom.mockImplementation(() => ({ select: mockSelectSingle }))
    })

    it('disabled when id is empty', async () => {
      const { result } = renderHook(() => useClaim(''), { wrapper })
      await new Promise((r) => setTimeout(r, 0))
      expect(mockFrom).not.toHaveBeenCalled()
      expect(result.current.data).toBeUndefined()
    })

    it('fetches a single claim by id', async () => {
      mockSingle.mockResolvedValueOnce({ data: { id: 'cl-7' }, error: null })
      const { result } = renderHook(() => useClaim('cl-7'), { wrapper })
      await waitFor(() => expect(result.current.data).toBeDefined())

      expect(mockFrom).toHaveBeenCalledWith('expense_claims')
      expect(mockSelectSingle).toHaveBeenCalledWith(CLAIM_DETAIL_SELECT)
      expect(mockEqSingle).toHaveBeenCalledWith('id', 'cl-7')
      expect(mockSingle).toHaveBeenCalled()
      expect(result.current.data).toEqual({ id: 'cl-7' })
    })

    it('throws on error', async () => {
      mockSingle.mockResolvedValueOnce({ data: null, error: { message: 'nope' } })
      const { result } = renderHook(() => useClaim('cl-x'), { wrapper })
      await waitFor(() => expect(result.current.isError).toBe(true))
    })
  })
})
