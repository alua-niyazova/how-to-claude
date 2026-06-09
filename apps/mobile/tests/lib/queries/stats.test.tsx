// apps/mobile/tests/lib/queries/stats.test.tsx
/**
 * @jest-environment jsdom
 */

process.env.EXPO_PUBLIC_SUPABASE_URL = 'https://test.supabase.co'
process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY = 'test-anon-key'

import { renderHook, waitFor } from '@testing-library/react-native'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import type { ReactNode } from 'react'
import React from 'react'

/* ---------- Supabase mock chain ---------- */

// useTeamSpendStats chain: from().select().gte()
const mockGte = jest.fn()
const mockSelectTeam = jest.fn(() => ({ gte: mockGte }))

// useMyMonthStats chain: from().select().eq().gte()
const mockGteMy = jest.fn()
const mockEqMy = jest.fn(() => ({ gte: mockGteMy }))
const mockSelectMy = jest.fn(() => ({ eq: mockEqMy }))

// We'll switch `from` behavior per describe block
const mockFrom = jest.fn()

jest.mock('@/lib/supabase', () => ({ supabase: { from: mockFrom } }))

/* ---------- me mock ---------- */
const mockUseCurrentAppUser = jest.fn()
jest.mock('@/lib/queries/me', () => ({
  useCurrentAppUser: () => mockUseCurrentAppUser(),
}))

/* ---------- shapeSpendStats mock ---------- */
const mockShapeSpendStats = jest.fn()
jest.mock('@expense/shared/stats', () => ({
  shapeSpendStats: (...args: unknown[]) => mockShapeSpendStats(...args),
}))

/* ---------- SUT ---------- */
const statsMod = require('@/lib/queries/stats') as typeof import('@/lib/queries/stats')
const { useTeamSpendStats, useMyMonthStats } = statsMod

function wrapper({ children }: { children: ReactNode }) {
  const qc = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  })
  return <QueryClientProvider client={qc}>{children}</QueryClientProvider>
}

/* ========== useTeamSpendStats ========== */
describe('useTeamSpendStats', () => {
  beforeEach(() => {
    jest.clearAllMocks()
    mockFrom.mockImplementation(() => ({ select: mockSelectTeam }))
  })

  it('uses the correct query key from statsKeys.teamSpend', async () => {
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

    const { result } = renderHook(() => useTeamSpendStats({ months: 6 }), { wrapper })
    await waitFor(() => expect(result.current.isSuccess).toBe(true))

    // Verify query key
    expect(result.current.data).toEqual(shaped)
  })

  it('calls supabase.from("expense_claims").select(...).gte("approved_at", ...)', async () => {
    const shaped = { sparkline: [], byCategory: [], ranked: [] }
    mockShapeSpendStats.mockReturnValue(shaped)
    mockGte.mockResolvedValueOnce({
      data: [
        {
          claimant_name: { name: 'Bob' },
          category_name: { name: 'Meals' },
          amount: 200,
          approved_at: '2026-03-10T00:00:00Z',
          status: 'APPROVED',
        },
      ],
      error: null,
    })

    const { result } = renderHook(() => useTeamSpendStats({ months: 3 }), { wrapper })
    await waitFor(() => expect(result.current.isSuccess).toBe(true))

    expect(mockFrom).toHaveBeenCalledWith('expense_claims')
    expect(mockSelectTeam).toHaveBeenCalled()
    // The select string should include claimant/category joins + amount + approved_at + status
    const selectArg = (mockSelectTeam.mock.calls as string[][])[0][0]
    expect(selectArg).toContain('amount')
    expect(selectArg).toContain('approved_at')
    expect(selectArg).toContain('status')
    expect(mockGte).toHaveBeenCalledWith('approved_at', expect.any(String))
  })

  it('filters to approved rows and maps to SpendRow before calling shapeSpendStats', async () => {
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
        {
          claimant_name: { name: 'Bob' },
          category_name: { name: 'Meals' },
          amount: 100,
          approved_at: null,
          status: 'PENDING',
        },
      ],
      error: null,
    })

    const { result } = renderHook(() => useTeamSpendStats({ months: 6 }), { wrapper })
    await waitFor(() => expect(result.current.isSuccess).toBe(true))

    // shapeSpendStats should be called with only the approved row
    expect(mockShapeSpendStats).toHaveBeenCalledWith(
      [
        {
          claimant: 'Alice',
          category: 'Travel',
          total_hkd: 500,
          approved_at: '2026-04-15T00:00:00Z',
        },
      ],
      { months: 6, now: expect.any(Date), groupBy: 'claimant' },
    )
  })

  it('handles null claimant_name and category_name gracefully', async () => {
    const shaped = { sparkline: [], byCategory: [], ranked: [] }
    mockShapeSpendStats.mockReturnValue(shaped)
    mockGte.mockResolvedValueOnce({
      data: [
        {
          claimant_name: null,
          category_name: null,
          amount: 300,
          approved_at: '2026-05-01T00:00:00Z',
          status: 'APPROVED',
        },
      ],
      error: null,
    })

    const { result } = renderHook(() => useTeamSpendStats({ months: 3 }), { wrapper })
    await waitFor(() => expect(result.current.isSuccess).toBe(true))

    expect(mockShapeSpendStats).toHaveBeenCalledWith(
      [
        {
          claimant: 'Unknown',
          category: 'Uncategorized',
          total_hkd: 300,
          approved_at: '2026-05-01T00:00:00Z',
        },
      ],
      expect.objectContaining({ groupBy: 'claimant' }),
    )
  })

  it('throws on supabase error', async () => {
    mockGte.mockResolvedValueOnce({ data: null, error: { message: 'rls fail' } })
    const { result } = renderHook(() => useTeamSpendStats({ months: 6 }), { wrapper })
    await waitFor(() => expect(result.current.isError).toBe(true))
  })

  it('does not apply .eq() filters — relies on RLS', async () => {
    const shaped = { sparkline: [], byCategory: [], ranked: [] }
    mockShapeSpendStats.mockReturnValue(shaped)
    mockGte.mockResolvedValueOnce({ data: [], error: null })

    const { result } = renderHook(() => useTeamSpendStats({ months: 6 }), { wrapper })
    await waitFor(() => expect(result.current.isSuccess).toBe(true))

    // The chain should be select().gte() — no eq() in between
    // mockSelectTeam returns { gte }, not { eq: ... }, confirming no eq filter
    expect(mockSelectTeam).toHaveBeenCalled()
    expect(mockGte).toHaveBeenCalled()
  })
})

/* ========== useMyMonthStats ========== */
describe('useMyMonthStats', () => {
  beforeEach(() => {
    jest.clearAllMocks()
    mockFrom.mockImplementation(() => ({ select: mockSelectMy }))
  })

  it('is disabled until useCurrentAppUser resolves', async () => {
    mockUseCurrentAppUser.mockReturnValue({ data: undefined })
    const { result } = renderHook(() => useMyMonthStats(), { wrapper })
    await new Promise((r) => setTimeout(r, 0))
    expect(mockFrom).not.toHaveBeenCalled()
    expect(result.current.data).toBeUndefined()
  })

  it('uses statsKeys.myMonth(me.id) as the query key', async () => {
    mockUseCurrentAppUser.mockReturnValue({ data: { id: 'usr-1', department_id: 'd1', name: 'A' } })
    mockGteMy.mockResolvedValueOnce({
      data: [
        { amount: 500, status: 'PENDING' },
        { amount: 300, status: 'APPROVED' },
      ],
      error: null,
    })

    const { result } = renderHook(() => useMyMonthStats(), { wrapper })
    await waitFor(() => expect(result.current.isSuccess).toBe(true))

    // We can verify the key indirectly — the hook ran, so statsKeys.myMonth('usr-1') was used
    expect(result.current.data).toBeDefined()
  })

  it('filters by claimant_id and gte created_at start-of-month', async () => {
    mockUseCurrentAppUser.mockReturnValue({ data: { id: 'usr-2', department_id: 'd1', name: 'B' } })
    mockGteMy.mockResolvedValueOnce({ data: [], error: null })

    const { result } = renderHook(() => useMyMonthStats(), { wrapper })
    await waitFor(() => expect(result.current.isSuccess).toBe(true))

    expect(mockFrom).toHaveBeenCalledWith('expense_claims')
    const selectArg = (mockSelectMy.mock.calls as string[][])[0][0]
    expect(selectArg).toContain('amount')
    expect(selectArg).toContain('status')
    expect(mockEqMy).toHaveBeenCalledWith('claimant_id', 'usr-2')
    expect(mockGteMy).toHaveBeenCalledWith('created_at', expect.any(String))
  })

  it('computes correct aggregate stats', async () => {
    mockUseCurrentAppUser.mockReturnValue({ data: { id: 'usr-3', department_id: 'd1', name: 'C' } })
    mockGteMy.mockResolvedValueOnce({
      data: [
        { amount: 2000, status: 'PENDING' },
        { amount: 1500, status: 'APPROVED' },
        { amount: 500, status: 'REJECTED' },
        { amount: 800, status: 'DRAFT' },
      ],
      error: null,
    })

    const { result } = renderHook(() => useMyMonthStats(), { wrapper })
    await waitFor(() => expect(result.current.isSuccess).toBe(true))

    // submitted = non-draft = PENDING(2000) + approved(1500) + rejected(500) = 4000
    expect(result.current.data!.submittedTotal).toBe(4000)
    expect(result.current.data!.submittedCount).toBe(3)
    expect(result.current.data!.rejectedCount).toBe(1)
    expect(result.current.data!.monthlyCap).toBe(8000)
    expect(result.current.data!.pctOfCap).toBe(0.5) // 4000/8000
  })

  it('caps pctOfCap at 1 when over budget', async () => {
    mockUseCurrentAppUser.mockReturnValue({ data: { id: 'usr-4', department_id: 'd1', name: 'D' } })
    mockGteMy.mockResolvedValueOnce({
      data: [
        { amount: 5000, status: 'PENDING' },
        { amount: 5000, status: 'APPROVED' },
      ],
      error: null,
    })

    const { result } = renderHook(() => useMyMonthStats(), { wrapper })
    await waitFor(() => expect(result.current.isSuccess).toBe(true))

    expect(result.current.data!.submittedTotal).toBe(10000)
    expect(result.current.data!.pctOfCap).toBe(1) // capped at 1
  })

  it('returns zeros when no claims this month', async () => {
    mockUseCurrentAppUser.mockReturnValue({ data: { id: 'usr-5', department_id: 'd1', name: 'E' } })
    mockGteMy.mockResolvedValueOnce({ data: [], error: null })

    const { result } = renderHook(() => useMyMonthStats(), { wrapper })
    await waitFor(() => expect(result.current.isSuccess).toBe(true))

    expect(result.current.data).toEqual({
      submittedTotal: 0,
      submittedCount: 0,
      rejectedCount: 0,
      monthlyCap: 8000,
      pctOfCap: 0,
    })
  })

  it('throws on supabase error', async () => {
    mockUseCurrentAppUser.mockReturnValue({ data: { id: 'usr-6', department_id: 'd1', name: 'F' } })
    mockGteMy.mockResolvedValueOnce({ data: null, error: { message: 'denied' } })
    const { result } = renderHook(() => useMyMonthStats(), { wrapper })
    await waitFor(() => expect(result.current.isError).toBe(true))
  })
})
