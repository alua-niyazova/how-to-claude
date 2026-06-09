'use client'

import { useActionState } from 'react'
import { setPassword } from '@/app/actions/auth'
import {
  authFieldClass,
  AuthError,
  AuthHeading,
  AuthSubmit,
  FieldLabel,
} from '@/components/auth/auth-form'

type ActionState = { error?: string } | null

export default function SetPasswordPage() {
  const [state, action, pending] = useActionState<ActionState, FormData>(setPassword, null)

  return (
    <>
      <AuthHeading
        title="Set your password"
        subtitle="Choose a password to complete your account setup."
      />

      <form action={action} className="flex flex-col gap-3.5">
        <div>
          <FieldLabel htmlFor="password" required>New password</FieldLabel>
          <input
            id="password"
            name="password"
            type="password"
            required
            minLength={8}
            autoComplete="new-password"
            className={authFieldClass}
            placeholder="At least 8 characters"
          />
        </div>

        <div>
          <FieldLabel htmlFor="confirm" required>Confirm password</FieldLabel>
          <input
            id="confirm"
            name="confirm"
            type="password"
            required
            minLength={8}
            autoComplete="new-password"
            className={authFieldClass}
            placeholder="Re-enter password"
          />
        </div>

        <AuthError message={state?.error} />

        <AuthSubmit pending={pending} pendingLabel="Saving…" withArrow={false}>
          Set password
        </AuthSubmit>
      </form>
    </>
  )
}
