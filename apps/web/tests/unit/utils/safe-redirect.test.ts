import { describe, it, expect } from 'vitest'
import { safeRelativePath } from '@/lib/utils/safe-redirect'

describe('safeRelativePath', () => {
  it('allows a normal relative path', () => {
    expect(safeRelativePath('/dashboard')).toBe('/dashboard')
    expect(safeRelativePath('/reset-password')).toBe('/reset-password')
  })

  it('allows a relative path with query and fragment', () => {
    expect(safeRelativePath('/team?dept=eng#top')).toBe('/team?dept=eng#top')
  })

  it('falls back when value is null or empty', () => {
    expect(safeRelativePath(null)).toBe('/dashboard')
    expect(safeRelativePath('')).toBe('/dashboard')
  })

  it('rejects protocol-relative URLs (//evil.com)', () => {
    expect(safeRelativePath('//evil.com')).toBe('/dashboard')
  })

  it('rejects backslash bypasses (/\\evil.com)', () => {
    expect(safeRelativePath('/\\evil.com')).toBe('/dashboard')
    expect(safeRelativePath('/foo\\bar')).toBe('/dashboard')
  })

  it('rejects absolute URLs', () => {
    expect(safeRelativePath('https://evil.com')).toBe('/dashboard')
    expect(safeRelativePath('javascript:alert(1)')).toBe('/dashboard')
  })

  it('rejects values not starting with a slash', () => {
    expect(safeRelativePath('dashboard')).toBe('/dashboard')
  })

  it('rejects control-character bypasses (tab/newline)', () => {
    expect(safeRelativePath('/\t//evil.com')).toBe('/dashboard')
    expect(safeRelativePath('/\n/evil')).toBe('/dashboard')
  })

  it('honors a custom fallback', () => {
    expect(safeRelativePath('//evil.com', '/login')).toBe('/login')
  })
})
