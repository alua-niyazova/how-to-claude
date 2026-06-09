process.env.EXPO_PUBLIC_SUPABASE_URL = 'https://test.supabase.co'
process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY = 'test-anon-key'
process.env.EXPO_PUBLIC_API_BASE_URL = 'https://api.test'

const mockManipulate = jest.fn()
jest.mock('expo-image-manipulator', () => ({
  manipulateAsync: (...args: unknown[]) => mockManipulate(...args),
  SaveFormat: { JPEG: 'jpeg' },
}))

const mockGetSession = jest.fn()
jest.mock('@/lib/supabase', () => ({
  supabase: { auth: { getSession: mockGetSession } },
}))

const originalFetch = global.fetch
let fetchMock: jest.Mock

beforeEach(() => {
  mockManipulate.mockReset()
  mockGetSession.mockReset()
  fetchMock = jest.fn()
  global.fetch = fetchMock as unknown as typeof fetch
})
afterEach(() => { global.fetch = originalFetch })

const upload = require('@/lib/api/upload') as typeof import('@/lib/api/upload')
const { uploadReceipt } = upload

describe('uploadReceipt', () => {
  it('landscape source: resize by width 2000', async () => {
    mockManipulate.mockResolvedValueOnce({ uri: 'file://resized.jpg' })
    mockGetSession.mockResolvedValueOnce({ data: { session: { access_token: 'tok-1' } } })
    fetchMock.mockResolvedValueOnce({
      ok: true,
      json: async () => ({
        url: 'https://blob/b1.jpg',
        hash: 'h1',
        filename: 'b1.jpg',
        mimeType: 'image/jpeg',
      }),
    })

    await uploadReceipt('file://src.jpg', 4000, 3000)

    expect(mockManipulate).toHaveBeenCalledWith(
      'file://src.jpg',
      [{ resize: { width: 2000 } }],
      { compress: 0.85, format: 'jpeg' },
    )
  })

  it('portrait source: resize by height 2000', async () => {
    mockManipulate.mockResolvedValueOnce({ uri: 'file://r.jpg' })
    mockGetSession.mockResolvedValueOnce({ data: { session: { access_token: 't' } } })
    fetchMock.mockResolvedValueOnce({
      ok: true,
      json: async () => ({
        url: 'u',
        hash: 'h',
        filename: 'r.jpg',
        mimeType: 'image/jpeg',
      }),
    })

    await uploadReceipt('file://src.jpg', 3000, 4000)

    expect(mockManipulate).toHaveBeenCalledWith(
      'file://src.jpg',
      [{ resize: { height: 2000 } }],
      { compress: 0.85, format: 'jpeg' },
    )
  })

  it('throws when no session', async () => {
    mockManipulate.mockResolvedValueOnce({ uri: 'file://r.jpg' })
    mockGetSession.mockResolvedValueOnce({ data: { session: null } })

    await expect(uploadReceipt('f', 100, 100)).rejects.toThrow('Not authenticated')
    expect(fetchMock).not.toHaveBeenCalled()
  })

  it('POSTs to /api/upload with Authorization and FormData', async () => {
    mockManipulate.mockResolvedValueOnce({ uri: 'file://r.jpg' })
    mockGetSession.mockResolvedValueOnce({ data: { session: { access_token: 'tok-9' } } })
    fetchMock.mockResolvedValueOnce({
      ok: true,
      json: async () => ({
        url: 'u9',
        hash: 'h9',
        filename: 'r9.jpg',
        mimeType: 'image/jpeg',
      }),
    })

    const result = await uploadReceipt('file://src.jpg', 100, 100)

    expect(fetchMock).toHaveBeenCalledTimes(1)
    const [url, opts] = fetchMock.mock.calls[0]
    expect(url).toBe('https://api.test/api/upload')
    expect(opts.method).toBe('POST')
    expect(opts.headers).toEqual({ Authorization: 'Bearer tok-9' })
    expect(opts.body).toBeInstanceOf(FormData)
    expect(result).toEqual({
      url: 'u9',
      hash: 'h9',
      filename: 'r9.jpg',
      mimeType: 'image/jpeg',
    })
  })

  it('square source: resize by width 2000', async () => {
    mockManipulate.mockResolvedValueOnce({ uri: 'file://r.jpg' })
    mockGetSession.mockResolvedValueOnce({ data: { session: { access_token: 't' } } })
    fetchMock.mockResolvedValueOnce({
      ok: true,
      json: async () => ({
        url: 'u',
        hash: 'h',
        filename: 'r.jpg',
        mimeType: 'image/jpeg',
      }),
    })

    await uploadReceipt('file://src.jpg', 2000, 2000)

    expect(mockManipulate).toHaveBeenCalledWith(
      'file://src.jpg',
      [{ resize: { width: 2000 } }],
      { compress: 0.85, format: 'jpeg' },
    )
  })

  it('throws on non-ok response with status and body', async () => {
    mockManipulate.mockResolvedValueOnce({ uri: 'file://r.jpg' })
    mockGetSession.mockResolvedValueOnce({ data: { session: { access_token: 'x' } } })
    fetchMock.mockResolvedValueOnce({
      ok: false,
      status: 413,
      statusText: 'Payload Too Large',
      text: async () => 'file too big',
    })

    await expect(uploadReceipt('f', 1, 1)).rejects.toThrow('Upload failed (413): file too big')
  })
})
