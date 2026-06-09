'use client'

import { useActionState } from 'react'
import { resetPassword } from '@/app/actions/auth'
import {
  authFieldClass,
  AuthError,
  AuthHeading,
  AuthSubmit,
  FieldLabel,
} from '@/components/auth/auth-form'

type ActionState = { error?: string } | null

export default function ResetPasswordPage() {
  const [state, action, pending] = useActionState<ActionState, FormData>(resetPassword, null)

  return (
    <>
      <AuthHeading
        title="Choose a new password"
        subtitle="Enter your new password below."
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
          Reset password
        </AuthSubmit>
      </form>
    </>
  )
}
