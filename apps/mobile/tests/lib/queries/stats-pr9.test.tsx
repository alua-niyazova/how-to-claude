/**
 * @jest-environment jsdom
 */

process.env.EXPO_PUBLIC_SUPABASE_URL = 'https://test.supabase.co'
process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY = 'test-anon-key'

import { renderHook, waitFor } from '@testing-library/react-native'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import type { ReactNode } from 'react'
import React from 'react'

/* ---------- Supabase mock ---------- */
const mockFrom = jest.fn()
jest.mock('@/lib/supabase', () => ({ supabase: { from: mockFrom } }))

/* ---------- me mock (for useMyMonthStats dependency) ---------- */
jest.mock('@/lib/queries/me', () => ({
  useCurrentAppUser: () => ({ data: { id: 'usr-1', department_id: 'd1', name: 'A' } }),
}))

/* ---------- shapeSpendStats mock ---------- */
const mockShapeSpendStats = jest.fn()
jest.mock('@expense/shared/stats', () => ({
  shapeSpendStats: (...args: unknown[]) => mockShapeSpendStats(...args),
}))

/* ---------- SUT ---------- */
const statsMod = require('@/lib/queries/stats') as typeof import('@/lib/queries/stats')
const { useOrgSpendStats, useAdminStats } = statsMod

function wrapper({ children }: { children: ReactNode }) {
  const qc = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  })
  return <QueryClientProvider client={qc}>{children}</QueryClientProvider>
}

/* ========== useOrgSpendStats ========== */
describe('useOrgSpendStats', () => {
  const mockGte = jest.fn()
  const mockSelect = jest.fn(() => ({ gte: mockGte }))

  beforeEach(() => {
    jest.clearAllMocks()
    mockFrom.mockImplementation(() => ({ select: mockSelect }))
  })

  it('calls shapeSpendStats with groupBy=category', async () => {
    const shaped = { sparkline: [], byCategory: [], ranked: [] }
    mockShapeSpendStats.mockReturnValue(shaped)
    mockGte.mockResolvedValueOnce({
      data: [
        {
          claimant_name: { name: 'Alice' },
          category_name: { name: 'Travel' },
          amount: 500,
          approved_at: '2026-04-15T00:00:00Z',
          status: 'APPROVED',
        },
      ],
      error: null,
    })

    const { result } = renderHook(() => useOrgSpendStats({ months: 6 }), { wrapper })
    await waitFor(() => expect(result.current.isSuccess).toBe(true))

    expect(mockShapeSpendStats).toHaveBeenCalledWith(
      expect.any(Array),
      expect.objectContaining({ groupBy: 'category' }),
    )
    expect(result.current.data).toEqual(shaped)
  })

  it('throws on supabase error', async () => {
    mockGte.mockResolvedValueOnce({ data: null, error: { message: 'rls fail' } })
    const { result } = renderHook(() => useOrgSpendStats({ months: 6 }), { wrapper })
    await waitFor(() => expect(result.current.isError).toBe(true))
  })
})

/* ========== useAdminStats ========== */
describe('useAdminStats', () => {
  beforeEach(() => {
    jest.clearAllMocks()
  })

  it('returns four KPI numbers', async () => {
    mockFrom.mockImplementation((table: string) => {
      if (table === 'users') {
        return {
          select: () => ({
            eq: () => Promise.resolve({ count: 42, data: null, error: null }),
          }),
        }
      }
      if (table === 'expense_claims') {
        return {
          select: (_sel: string, opts?: { count?: string; head?: boolean }) => {
            if (opts?.head) {
              return {
                eq: (_col: string, _val: string) => {
                  return {
                    gte: () =>
                      Promise.resolve({ count: 2, data: null, error: null }),
                    then: (r: (v: unknown) => unknown) =>
                      r({ count: 5, data: null, error: null }),
                  }
                },
              }
            }
            return {
              gte: () => ({
                eq: () =>
                  Promise.resolve({
                    data: [{ amount: 100 }, { amount: 250 }],
                    error: null,
                  }),
              }),
            }
          },
        }
      }
      return { select: () => ({ eq: () => Promise.resolve({ count: 0, data: null, error: null }) }) }
    })

    const { result } = renderHook(() => useAdminStats(), { wrapper })
    await waitFor(() => expect(result.current.isSuccess).toBe(true))

    expect(typeof result.current.data!.activeUsers).toBe('number')
    expect(typeof result.current.data!.activeClaims).toBe('number')
    expect(typeof result.current.data!.monthlySpend).toBe('number')
    expect(typeof result.current.data!.policyViolations).toBe('number')
  })
})
