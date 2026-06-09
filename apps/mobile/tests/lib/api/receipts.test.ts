process.env.EXPO_PUBLIC_SUPABASE_URL = 'https://test.supabase.co'
process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY = 'test-anon-key'
process.env.EXPO_PUBLIC_API_BASE_URL = 'https://api.test'

jest.mock('@/lib/supabase', () => ({
  supabase: {
    auth: {
      getSession: jest.fn().mockResolvedValue({ data: { session: { access_token: 'tok' } } }),
    },
  },
}))

jest.mock('expo-file-system', () => ({
  cacheDirectory: '/tmp/cache/',
  downloadAsync: jest.fn(),
}))

const r = require('@/lib/api/receipts') as typeof import('@/lib/api/receipts')
const { getReceiptUrl } = r

describe('getReceiptUrl', () => {
  it('constructs the receipts proxy URL', () => {
    expect(getReceiptUrl('claim-uuid-123')).toBe('https://api.test/api/receipts/claim-uuid-123')
  })
})
