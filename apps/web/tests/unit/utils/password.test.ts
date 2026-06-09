import { describe, it, expect } from 'vitest'
import { generateTempPassword } from '@/lib/utils/password'

const ALLOWED_CHARS = 'ABCDEFGHJKMNPQRSTUVWXYZabcdefghjkmnpqrstuvwxyz23456789'
const EXCLUDED_CHARS = ['0', 'O', '1', 'l', 'I']

describe('generateTempPassword', () => {
  it('returns a 12-character string', () => {
    expect(generateTempPassword()).toHaveLength(12)
  })

  it('only contains allowed characters', () => {
    const password = generateTempPassword()
    for (const char of password) {
      expect(ALLOWED_CHARS).toContain(char)
    }
  })

  it('does not contain confusing characters (0, O, 1, l, I)', () => {
    // Run multiple times to increase confidence
    for (let i = 0; i < 100; i++) {
      const password = generateTempPassword()
      for (const excluded of EXCLUDED_CHARS) {
        expect(password).not.toContain(excluded)
      }
    }
  })

  it('generates 12-char strings consistently across 100 runs', () => {
    for (let i = 0; i < 100; i++) {
      const password = generateTempPassword()
      expect(password).toHaveLength(12)
      for (const char of password) {
        expect(ALLOWED_CHARS).toContain(char)
      }
    }
  })
})