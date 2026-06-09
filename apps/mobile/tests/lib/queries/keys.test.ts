import {
  meKeys,
  claimKeys,
  approvalKeys,
  categoryKeys,
  policyRuleKeys,
} from '@/lib/queries/keys'

describe('apps/mobile/src/lib/queries/keys', () => {
  it('meKeys.current is under meKeys.all', () => {
    expect(meKeys.current().slice(0, 1)).toEqual(meKeys.all)
  })

  it('claimKeys.mine and claimKeys.detail both start with claimKeys.all', () => {
    expect(claimKeys.mine('u1').slice(0, 1)).toEqual(claimKeys.all)
    expect(claimKeys.detail('c1').slice(0, 1)).toEqual(claimKeys.all)
  })

  it('claimKeys.mine differs by actor id', () => {
    expect(claimKeys.mine('u1')).not.toEqual(claimKeys.mine('u2'))
  })

  it('claimKeys.detail differs by id', () => {
    expect(claimKeys.detail('c1')).not.toEqual(claimKeys.detail('c2'))
  })

  it('claimKeys.mine and claimKeys.detail are distinct subtrees', () => {
    expect(claimKeys.mine('x')).not.toEqual(claimKeys.detail('x'))
  })

  it('approvalKeys.queue is under approvalKeys.all and differs by manager id', () => {
    expect(approvalKeys.queue('m1').slice(0, 1)).toEqual(approvalKeys.all)
    expect(approvalKeys.queue('m1')).not.toEqual(approvalKeys.queue('m2'))
  })

  it('categoryKeys.all and policyRuleKeys.all are stable arrays', () => {
    expect(categoryKeys.all).toEqual(['categories'])
    expect(policyRuleKeys.all).toEqual(['policy-rules'])
  })
})
