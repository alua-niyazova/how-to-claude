'use client'

import { useActionState, useState } from 'react'
import { login, requestPasswordReset } from '@/app/actions/auth'
import {
  authFieldClass,
  AuthError,
  AuthGhostLink,
  AuthHeading,
  AuthSubmit,
  AuthSuccess,
  FieldLabel,
} from '@/components/auth/auth-form'

type ActionState = { error?: string; success?: boolean } | null

export default function LoginPage() {
  const [loginState, loginAction, loginPending] = useActionState<ActionState, FormData>(login, null)
  const [resetState, resetAction, resetPending] = useActionState<ActionState, FormData>(requestPasswordReset, null)
  const [showReset, setShowReset] = useState(false)

  if (showReset) {
    return (
      <>
        <AuthHeading title="Reset password" subtitle="Enter your email and we'll send a reset link." />

        <form action={resetAction} className="flex flex-col gap-3.5">
          <div>
            <FieldLabel htmlFor="email" required>Email address</FieldLabel>
            <input
              id="email"
              name="email"
              type="email"
              required
              autoComplete="email"
              className={authFieldClass}
              placeholder="you@company.hk"
            />
          </div>

          <AuthError message={resetState?.error} />
          {resetState?.success && (
            <AuthSuccess message="If an account exists for that email, a reset link is on its way." />
          )}

          <AuthSubmit pending={resetPending} pendingLabel="Sending…">
            Send reset link
          </AuthSubmit>

          <button
            type="button"
            onClick={() => setShowReset(false)}
            className="mt-1 text-[13px] font-medium text-text-2 transition-colors hover:text-text-1"
          >
            ← Back to sign in
          </button>
        </form>
      </>
    )
  }

  return (
    <>
      <AuthHeading title="Welcome back" subtitle="Sign in with your company credentials." />

      <form action={loginAction} className="flex flex-col gap-3.5">
        <div>
          <FieldLabel htmlFor="email" required>Email address</FieldLabel>
          <input
            id="email"
            name="email"
            type="email"
            required
            autoComplete="email"
            className={authFieldClass}
            placeholder="you@company.hk"
          />
        </div>

        <div>
          <FieldLabel
            htmlFor="password"
            required
            trailing={
              <AuthGhostLink onClick={() => setShowReset(true)}>Forgot?</AuthGhostLink>
            }
          >
            Password
          </FieldLabel>
          <input
            id="password"
            name="password"
            type="password"
            required
            autoComplete="current-password"
            className={authFieldClass}
            placeholder="••••••••"
          />
        </div>

        <AuthError message={loginState?.error} />

        <AuthSubmit pending={loginPending} pendingLabel="Signing in…">
          Sign in
        </AuthSubmit>
      </form>
    </>
  )
}
