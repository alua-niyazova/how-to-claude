process.env.EXPO_PUBLIC_SUPABASE_URL = 'https://test.supabase.co'
process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY = 'test-key'

// Note: posthog-react-native is already mocked in jest.setup.ts

describe('posthog client', () => {
  beforeEach(() => {
    jest.resetModules()
  })

  it('returns null when API key is empty', () => {
    process.env.EXPO_PUBLIC_POSTHOG_API_KEY = ''
    const { getPostHogClient } = require('@/lib/observability/posthog')
    expect(getPostHogClient()).toBeNull()
  })

  it('returns a PostHog instance when API key is set', () => {
    process.env.EXPO_PUBLIC_POSTHOG_API_KEY = 'phc_test'
    const { getPostHogClient } = require('@/lib/observability/posthog')
    expect(getPostHogClient()).not.toBeNull()
  })
})
