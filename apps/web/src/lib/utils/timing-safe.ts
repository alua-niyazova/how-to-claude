import { createHash, timingSafeEqual } from 'node:crypto'

/**
 * Constant-time string comparison for secrets (tokens, API keys, the
 * health-check secret). A naive `a === b` / `a !== b` short-circuits on the
 * first differing byte, so the time it takes to reject a guess leaks how many
 * leading characters were correct — enough, in principle, to brute-force a
 * secret one character at a time.
 *
 * We hash both inputs to fixed-length SHA-256 digests first, then compare the
 * digests with `crypto.timingSafeEqual`. This is constant time AND avoids
 * leaking the secret's length: `timingSafeEqual` throws on length-mismatched
 * buffers, but the digests are always 32 bytes, so there is no early
 * length-based return for an attacker to time.
 */
export function timingSafeStrEqual(a: string, b: string): boolean {
  const digestA = createHash('sha256').update(a, 'utf8').digest()
  const digestB = createHash('sha256').update(b, 'utf8').digest()
  return timingSafeEqual(digestA, digestB)
}
