import { describe, it, expect, vi, afterEach } from 'vitest'
import { serverErrorResponse } from '@/lib/utils/api-response'

afterEach(() => vi.restoreAllMocks())

describe('serverErrorResponse', () => {
  it('returns a generic message and does not leak the original error', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {})
    const res = serverErrorResponse('test-ctx', new Error('relation "users" violates constraint x'))
    expect(res.status).toBe(500)
    const body = await res.json()
    expect(body.error).toBe('Internal server error')
    expect(JSON.stringify(body)).not.toContain('constraint')
  })

  it('honors a custom status code', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {})
    const res = serverErrorResponse('test-ctx', new Error('nope'), 502)
    expect(res.status).toBe(502)
  })

  it('logs the real error server-side for debugging', () => {
    const spy = vi.spyOn(console, 'error').mockImplementation(() => {})
    const err = new Error('detailed internal failure')
    serverErrorResponse('upload', err)
    expect(spy).toHaveBeenCalledWith('[upload]', err)
  })
})
