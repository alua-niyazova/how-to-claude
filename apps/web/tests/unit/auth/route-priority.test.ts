import { describe, it, expect } from 'vitest'
import { defaultRouteFor } from '@/lib/auth/route-priority'

describe('defaultRouteFor', () => {
  it('returns /approvals when user has CLAIM_APPROVE', () => {
    expect(defaultRouteFor(['CLAIM_APPROVE', 'CLAIM_SUBMIT'])).toBe('/approvals')
  })

  it('returns /finance/claims for finance operator', () => {
    expect(defaultRouteFor(['CLAIM_VIEW_APPROVED_ALL', 'FINANCE_EXPORT', 'CLAIM_SUBMIT'])).toBe('/finance/claims')
  })

  it('returns /admin/dashboard for admin without approve', () => {
    expect(
      defaultRouteFor(['USER_MANAGE', 'POLICY_MANAGE', 'CATEGORY_MANAGE', 'DEPT_MANAGE', 'AUDIT_VIEW', 'CLAIM_SUBMIT'])
    ).toBe('/admin/dashboard')
  })

  it('returns /claims for submitter only', () => {
    expect(defaultRouteFor(['CLAIM_SUBMIT'])).toBe('/claims')
  })

  it('returns /login for empty permissions', () => {
    expect(defaultRouteFor([])).toBe('/login')
  })

  it('prioritises approve over admin and finance', () => {
    expect(
      defaultRouteFor(['CLAIM_APPROVE', 'CLAIM_VIEW_APPROVED_ALL', 'USER_MANAGE', 'CLAIM_SUBMIT'])
    ).toBe('/approvals')
  })
})
