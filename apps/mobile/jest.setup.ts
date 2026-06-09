// apps/mobile/jest.setup.ts
//
// TanStack Query batches subscriber notifications via setTimeout(0) by default
// (see @tanstack/query-core/notifyManager — `defaultScheduler` is
// `systemSetTimeoutZero`). Inside `act(async () => {...})` the inner promise
// resolves before that setTimeout fires, so observer state (`result.current.isError`,
// `result.current.error`, etc.) lags one macrotask behind the mutation outcome.
//
// Switching the scheduler to a synchronous one makes mutation/query state
// updates visible immediately after `act` returns. This is the recommended
// pattern for testing TanStack Query hooks and only affects the test runtime.
import { notifyManager } from '@tanstack/react-query'

// Register @testing-library/react-native's extended matchers
// (`toBeOnTheScreen`, `toHaveTextContent`, etc.) so component tests can use
// them without re-importing in every file.
import '@testing-library/react-native/extend-expect'

notifyManager.setScheduler((cb) => cb())

// Mock posthog-react-native globally. The native PostHog SDK requires native
// modules (AsyncStorage, device info) that aren't available in the jest-expo /
// jsdom environment. All tests that import files touching PostHog rely on
// these stubs so the module loads without errors.
jest.mock('posthog-react-native', () => {
  const React = require('react')
  class MockPostHog {
    identify = jest.fn()
    reset = jest.fn()
    capture = jest.fn()
    screen = jest.fn()
    flush = jest.fn()
    optIn = jest.fn()
    optOut = jest.fn()
  }
  const PostHogProvider = ({ children }: { children: React.ReactNode }) => children
  PostHogProvider.displayName = 'PostHogProvider'
  return {
    __esModule: true,
    default: MockPostHog,
    PostHogProvider,
  }
})
