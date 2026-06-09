/**
 * @jest-environment node
 */

process.env.EXPO_PUBLIC_SUPABASE_URL = 'https://test.supabase.co'
process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY = 'test-anon-key'

const _store: Record<string, string> = {}
jest.mock('expo-secure-store', () => ({
  __esModule: true,
  getItemAsync: jest.fn(async (key: string) => _store[key] ?? null),
  setItemAsync: jest.fn(async (key: string, value: string) => { _store[key] = value }),
  deleteItemAsync: jest.fn(async (key: string) => { delete _store[key] }),
}))

jest.mock('react-native-url-polyfill/auto', () => ({}))

// Use require() (not dynamic import()) because jest-expo's Babel transform does
// not enable --experimental-vm-modules, and dynamic import() in tests would
// trigger "A dynamic import callback was invoked without --experimental-vm-modules".
// require() is synchronous + CommonJS, which jest's module registry supports
// natively, and still honors the mocks above because jest.mock() is hoisted.
const supabaseModule = require('@/lib/supabase') as typeof import('@/lib/supabase')

describe('apps/mobile/src/lib/supabase', () => {
  beforeEach(() => {
    for (const k of Object.keys(_store)) delete _store[k]
    jest.clearAllMocks()
  })

  it('exports a supabase client with auth configured', () => {
    const { supabase } = supabaseModule
    expect(supabase).toBeDefined()
    expect(supabase.auth).toBeDefined()
  })

  it('SecureStoreAdapter.getItem returns null for a missing key (does not throw)', async () => {
    const { SecureStoreAdapter } = supabaseModule
    const result = await SecureStoreAdapter.getItem('not-a-key')
    expect(result).toBeNull()
  })

  it('SecureStoreAdapter round-trips a value', async () => {
    const { SecureStoreAdapter } = supabaseModule
    await SecureStoreAdapter.setItem('k', 'v')
    expect(await SecureStoreAdapter.getItem('k')).toBe('v')
    await SecureStoreAdapter.removeItem('k')
    expect(await SecureStoreAdapter.getItem('k')).toBeNull()
  })
})
