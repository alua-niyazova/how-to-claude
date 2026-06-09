/**
 * Validate a user-supplied redirect target (e.g. the `next` param in the auth
 * callback) and return a safe same-origin relative path, or a fallback.
 *
 * Open-redirect defense: an attacker who controls `next` could otherwise send a
 * freshly-authenticated user to an external phishing page. We accept only paths
 * that stay on our own origin — a single leading `/` followed by a non-slash —
 * and reject protocol-relative (`//evil`), backslash (`/\evil`, normalized to
 * `//` by some browsers), absolute, `javascript:`, and control-character
 * bypasses (`/\t//evil`, which browsers strip back into a protocol-relative URL).
 */
export function safeRelativePath(value: string | null, fallback = '/dashboard'): string {
  if (!value) return fallback
  // Must begin with exactly one slash, and not be protocol-relative ("//") or a
  // backslash variant ("/\").
  if (!/^\/(?![/\\])/.test(value)) return fallback
  // Reject backslashes and any control/whitespace characters anywhere — these
  // are the common normalization-bypass tricks (e.g. "/<tab>//evil.com").
  for (const ch of value) {
    if (ch === '\\' || ch <= ' ' || ch === '\x7f') return fallback
  }
  return value
}
