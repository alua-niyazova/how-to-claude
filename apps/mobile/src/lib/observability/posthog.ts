import PostHog from 'posthog-react-native'

const API_KEY = process.env.EXPO_PUBLIC_POSTHOG_API_KEY ?? ''
const HOST = process.env.EXPO_PUBLIC_POSTHOG_HOST ?? 'https://us.i.posthog.com'

let posthogClient: PostHog | null = null

export function getPostHogClient(): PostHog | null {
  if (!API_KEY) return null
  if (!posthogClient) {
    posthogClient = new PostHog(API_KEY, { host: HOST })
  }
  return posthogClient
}

export function identifyPostHogUser(
  userId: string,
  properties?: { primary_role?: string; department?: string },
) {
  getPostHogClient()?.identify(userId, properties)
}

export function resetPostHogUser() {
  getPostHogClient()?.reset()
}

type CaptureProperties = NonNullable<Parameters<PostHog['capture']>[1]>

export function captureEvent(event: string, properties?: CaptureProperties) {
  getPostHogClient()?.capture(event, properties)
}
