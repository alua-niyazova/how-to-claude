import { colors, fontSize, space, radius, shadowCard } from '@/styles/tokens'

describe('tokens', () => {
  it('brand purple is #571A64', () => {
    expect(colors.brand).toBe('#571A64')
  })

  it('status colors come as bg/fg pairs', () => {
    expect(colors.approvedBg).toBe('#DCFCE7')
    expect(colors.approvedFg).toBe('#15803D')
    expect(colors.pendingBg).toBe('#EFF6FF')
    expect(colors.pendingFg).toBe('#1D4ED8')
    expect(colors.rejectedBg).toBe('#FEF2F2')
    expect(colors.rejectedFg).toBe('#B91C1C')
    expect(colors.draftBg).toBe('#F3F4F6')
    expect(colors.draftFg).toBe('#6B7280')
  })

  it('font sizes are numeric', () => {
    expect(typeof fontSize.body).toBe('number')
    expect(fontSize.body).toBe(13)
    expect(fontSize.pageTitle).toBe(26)
  })

  it('spacing tokens have expected values', () => {
    expect(space.xs).toBe(4)
    expect(space.sm).toBe(8)
    expect(space.md).toBe(14)
    expect(space.lg).toBe(18)
  })

  it('radius.card = 14, radius.button = 9', () => {
    expect(radius.card).toBe(14)
    expect(radius.button).toBe(9)
  })

  it('shadowCard has elevation + iOS shadow props', () => {
    expect(shadowCard.elevation).toBeGreaterThan(0)
    expect(shadowCard.shadowOpacity).toBeGreaterThan(0)
  })
})
