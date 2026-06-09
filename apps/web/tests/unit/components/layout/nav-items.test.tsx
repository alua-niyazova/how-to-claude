import { describe, it, expect } from 'vitest'
import { filterNavItems, NAV_ITEMS } from '@/components/layout/nav-items'

describe('sidebar navigation', () => {
  it('claim submitter sees My Claims', () => {
    const items = filterNavItems(NAV_ITEMS, ['CLAIM_SUBMIT']).map((i) => i.label)
    expect(items).toEqual(['My Claims'])
  })

  it('manager (submit + approve) sees My Claims, Approvals, and My Team', () => {
    const items = filterNavItems(NAV_ITEMS, ['CLAIM_SUBMIT', 'CLAIM_APPROVE']).map((i) => i.label)
    expect(items).toEqual(expect.arrayContaining(['My Claims', 'Approvals', 'My Team']))
  })

  it('finance sees My Claims and Finance', () => {
    const items = filterNavItems(
      NAV_ITEMS,
      ['CLAIM_SUBMIT', 'CLAIM_VIEW_APPROVED_ALL', 'FINANCE_EXPORT'],
    ).map((i) => i.label)
    expect(items).toEqual(expect.arrayContaining(['My Claims', 'Finance']))
  })

  it('admin sees admin sections plus My Claims', () => {
    const perms = [
      'CLAIM_SUBMIT',
      'USER_MANAGE',
      'POLICY_MANAGE',
      'CATEGORY_MANAGE',
      'DEPT_MANAGE',
      'AUDIT_VIEW',
    ]
    const items = filterNavItems(NAV_ITEMS, perms).map((i) => i.label)
    expect(items).toEqual(expect.arrayContaining(['My Claims', 'Admin']))
  })
})
