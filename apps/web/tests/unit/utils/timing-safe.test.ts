import { describe, it, expect } from 'vitest'
import { timingSafeStrEqual } from '@/lib/utils/timing-safe'

describe('timingSafeStrEqual', () => {
  it('returns true for identical strings', () => {
    expect(timingSafeStrEqual('s3cr3t-token', 's3cr3t-token')).toBe(true)
  })

  it('returns false for different strings of equal length', () => {
    expect(timingSafeStrEqual('aaaaaa', 'bbbbbb')).toBe(false)
  })

  it('returns false for strings of different length (no length leak via early return)', () => {
    expect(timingSafeStrEqual('short', 'a-much-longer-secret')).toBe(false)
  })

  it('returns false when exactly one side is empty', () => {
    expect(timingSafeStrEqual('', 'secret')).toBe(false)
    expect(timingSafeStrEqual('secret', '')).toBe(false)
  })

  it('returns true for two empty strings', () => {
    expect(timingSafeStrEqual('', '')).toBe(true)
  })

  it('handles unicode / multibyte input correctly', () => {
    expect(timingSafeStrEqual('café✓', 'café✓')).toBe(true)
    expect(timingSafeStrEqual('café✓', 'cafe✓')).toBe(false)
  })
})
