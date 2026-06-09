import { mapRpcError } from '@/lib/queries/errors'

describe('apps/mobile/src/lib/queries/errors mapRpcError', () => {
  let warnSpy: jest.SpyInstance

  beforeEach(() => {
    warnSpy = jest.spyOn(console, 'warn').mockImplementation(() => {})
  })
  afterEach(() => warnSpy.mockRestore())

  it('preserves message for P0001 (RAISE EXCEPTION)', () => {
    const err = { code: 'P0001', message: 'Receipt is required for amounts over $100' }
    expect(mapRpcError(err)).toBe('Receipt is required for amounts over $100')
    expect(warnSpy).not.toHaveBeenCalled()
  })

  it('returns friendly message for 42501 permission denied', () => {
    const err = { code: '42501', message: 'permission denied for table expense_claims' }
    expect(mapRpcError(err)).toBe('You do not have permission to perform this action')
    expect(warnSpy).not.toHaveBeenCalled()
  })

  it('returns generic and warns for unknown codes', () => {
    const err = { code: '08000', message: 'connection exception' }
    expect(mapRpcError(err)).toBe('Something went wrong. Try again.')
    expect(warnSpy).toHaveBeenCalledWith('Unexpected RPC error:', err)
  })

  it('returns generic and warns for non-Postgres errors (no code)', () => {
    const err = new Error('Network failed')
    expect(mapRpcError(err)).toBe('Something went wrong. Try again.')
    expect(warnSpy).toHaveBeenCalledWith('Unexpected RPC error:', err)
  })
})
