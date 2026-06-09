/**
 * Pure route-decision helper. Extracted so it can be unit-tested without RN.
 * Used by (auth)/login.tsx after signIn succeeds.
 */
export function postLoginRoute(requiresPasswordChange: boolean): string {
  return requiresPasswordChange ? '/set-password' : '/(app)/(personal)/my-claims'
}
